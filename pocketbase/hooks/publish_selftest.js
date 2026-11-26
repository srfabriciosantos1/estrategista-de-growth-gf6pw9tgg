/// <reference path="../pb_data/types.d.ts" />

// Relatório de execução diária do fluxo agendar → publicar automaticamente
// (validação automática, sem depender de teste manual).
//
// Como funciona:
// 1. Cron diário ('23 09 * * *') cria uma publicação de TESTE ("[AUTO-TESTE]")
//    agendada para ~3 minutos no futuro, para a rede conectada do usuário com
//    mais publicações recentes (Instagram/Facebook/LinkedIn) — TikTok/YouTube/X
//    são manuais e ficam de fora.
// 2. O cron autopublish_publications (a cada 2 min) processa a publicação
//    normalmente quando ela vence.
// 3. Um cron de verificação ('43 09 * * *', ~40 min depois) confere o resultado
//    por rede (publish_results), registra no LOG e cria uma notificação no app
//    ("Validação automática da publicação — ok/falha").
// 4. Não deixa lixo visível: a publicação de teste fica com legenda prefixada
//    "[AUTO-TESTE]" e flag test=true; a verificação EXCLUI a publicação de teste
//    do dia anterior após registrar o resultado.
//
// IMPORTANTE (plataforma): callbacks de cron rodam em pool separado — toda a
// lógica vive dentro do próprio callback.

// ===================== CRON 1: cria a publicação de teste =====================
cronAdd('publish_selftest_create', '23 09 * * *', () => {
  const app = $app

  try {
    // Idempotente: se já existe teste do dia, não cria outro.
    const today = new Date().toISOString().slice(0, 10)
    const existing = app.findRecordsByFilter(
      'publications',
      'caption ~ "[AUTO-TESTE]" && created >= "' + today + ' 00:00:00.000Z"',
      '',
      1,
      0,
    )
    if (existing.length > 0) return

    // Rede alvo: a conectada (IG/FB/LinkedIn) do usuário com mais publicações
    // recentes; se ninguém publicou ainda, cai para Instagram.
    const recent = app.findRecordsByFilter(
      'publications',
      'status != "agendada"',
      '-created',
      20,
      0,
    )
    let targetUser = null
    let targetNetwork = 'instagram'
    // Não existe pré-checa barata de conexão em pb_hooks ($connectors.list não
    // está disponível). A fonte da verdade é o próprio $connectors.execute:
    // tenta INSTAGRAM_GET_USER_INFO('me') e aceita a primeira conta que expõe
    // ID profissional (erro 'REDE_NAO_CONECTADA' = sem conexão, segue adiante).
    const probeNetwork = (user, network) => {
      let probe = null
      try {
        if (network === 'instagram') {
          probe = $connectors.execute(user, 'INSTAGRAM_GET_USER_INFO', {
            ig_user_id: 'me',
            fields: 'id',
          })
        } else if (network === 'facebook') {
          probe = $connectors.execute(user, 'FACEBOOK_LIST_MANAGED_PAGES', {
            fields: 'id',
            limit: 1,
          })
        } else {
          probe = $connectors.execute(user, 'LINKEDIN_GET_MY_INFO', {})
        }
      } catch (_) {
        probe = null
      }
      if (!probe || !probe.successful) return null
      const inner = unwrap(probe.data) || {}
      if (network === 'instagram') {
        return inner.id && /^\d+$/.test(String(inner.id)) ? String(inner.id) : null
      }
      if (network === 'facebook') {
        const pages = Array.isArray(inner) ? inner : inner.data || inner.pages || []
        const page = Array.isArray(pages) ? pages[0] : null
        return page && (page.id || page.page_id) ? String(page.id || page.page_id) : null
      }
      // linkedin
      const urn = inner.author_urn || inner.urn || inner.sub_id || inner.member_urn || ''
      if (typeof urn === 'string' && urn.indexOf('urn:li:person:') === 0) return urn
      const plainId = inner.id || inner.member_id || ''
      return plainId && String(plainId).indexOf('urn:') === -1 ? 'urn:li:person:' + plainId : null
    }
    const userTried = {}
    for (const pub of recent) {
      const uid = pub.getString('user_id')
      if (!uid || targetUser || userTried[uid]) continue
      userTried[uid] = true
      try {
        const user = app.findRecordById('users', uid)
        for (const network of ['instagram', 'facebook', 'linkedin']) {
          const externalId = probeNetwork(user, network)
          if (externalId) {
            targetUser = user
            targetNetwork = network
            break
          }
        }
        if (targetUser) break
      } catch (_) {}
    }
    if (!targetUser) {
      console.log(
        'publish_selftest: nenhum usuário com rede integrada conectada — teste não criado',
      )
      return
    }

    const when = new Date(Date.now() + 3 * 60 * 1000) // ~3 min no futuro
    const col = app.findCollectionByNameOrId('publications')
    const pub = new Record(col)
    pub.set('user_id', targetUser.id)
    pub.set('caption', '[AUTO-TESTE] Validação diária da publicação automática')
    pub.set('networks', [targetNetwork])
    pub.set('status', 'agendada')
    pub.set('scheduled_date', when.toISOString().replace('T', ' ').slice(0, 19) + '.000Z')
    pub.set('notified', false)
    pub.set('test', true)
    app.save(pub)
    console.log(
      'publish_selftest: publicação de teste ' +
        pub.id +
        ' criada p/ ' +
        targetUser.id +
        ' em ' +
        targetNetwork,
    )
  } catch (err) {
    console.error('publish_selftest: erro ao criar teste', err && err.message)
  }
})

// ============ CRON 2: verifica o resultado e limpa o dia anterior ============
cronAdd('publish_selftest_verify', '43 09 * * *', () => {
  const app = $app

  try {
    const tests = app.findRecordsByFilter('publications', 'test = true', '-created', 5, 0)

    for (const pub of tests) {
      const created = new Date(pub.getDateTime('created').string())
      const ageMs = Date.now() - created.getTime()
      const ageH = ageMs / 3600000

      // Registra o resultado UMA vez (quando a publicação já saiu de agendada,
      // ou após 6h de espera — publicada, parcial, pronta ou falha do fluxo).
      const status = pub.getString('status')
      if (status === 'agendada' && ageH < 6) continue

      if (!pub.getBool('test_verified')) {
        let outcome = 'FALHA DO FLUXO: continua agendada após 6h'
        if (status !== 'agendada') {
          const raw = pub.getString('publish_results')
          let per = {}
          try {
            per = raw ? JSON.parse(raw) : {}
          } catch (_) {
            per = {}
          }
          const parts = Object.keys(per).map((n) => n + '=' + (per[n] ? per[n].status : '?'))
          outcome = 'status=' + status + (parts.length ? ' (' + parts.join(', ') + ')' : '')
        }
        console.log('publish_selftest: resultado ' + pub.id + ' — ' + outcome)

        // Notificação para o dono do app acompanhar sem abrir logs.
        try {
          const ncol = app.findCollectionByNameOrId('notifications')
          const notif = new Record(ncol)
          notif.set('user_id', pub.getString('user_id'))
          notif.set('title', 'Validação automática da publicação')
          notif.set(
            'message',
            'Teste diário do fluxo agendar → publicar automaticamente: ' + outcome + '.',
          )
          notif.set('type', 'system')
          notif.set('read', false)
          notif.set('link', '/agenda')
          app.save(notif)
        } catch (nerr) {
          console.warn('publish_selftest: falha na notificação', nerr && nerr.message)
        }
        pub.set('test_verified', true)
        app.save(pub)
      }

      // Limpeza: remove testes com mais de 48h (não polui a Agenda).
      if (ageH > 48) {
        app.delete(pub)
        console.log('publish_selftest: teste antigo removido (' + pub.id + ')')
      }
    }
  } catch (err) {
    console.error('publish_selftest: erro na verificação', err && err.message)
  }
})
