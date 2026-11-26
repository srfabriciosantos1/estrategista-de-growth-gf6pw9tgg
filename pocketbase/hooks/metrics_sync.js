/// <reference path="../pb_data/types.d.ts" />

// Sincronização de MÉTRICAS REAIS das redes conectadas por usuário.
//
// - Cron a cada 6 horas ('17 */6 * * *') percorre os usuários e, para cada um, lê as
//   métricas das redes que ELE conectou (app connectors — nunca a conta do
//   dono do projeto): Instagram (INSTAGRAM_GET_USER_INFO + INSTAGRAM_GET_USER_
//   INSIGHTS) e Facebook (FACEBOOK_LIST_MANAGED_PAGES + FACEBOOK_GET_PAGE_
//   INSIGHTS). Grava na coleção 'metrics' (um registro por rede por dia).
// - POST /backend/v1/metrics/sync (auth): dispara a MESMA sincronização sob
//   demanda para o usuário logado — botão "sincronizar agora" do Dashboard/
//   Relatórios. LinkedIn, TikTok, YouTube e X NÃO têm métricas por API aqui:
//   continuam com lançamento manual, como já existe.
// - Nunca inventa número: se a API não devolveu nada, o resultado vem com
//   ok:false e a mensagem de erro real (exibida na UI).
//
// IMPORTANTE (plataforma): callbacks de cron/roda rodam em pool separado —
// TODA a lógica vive dentro do próprio callback, duplicada entre cron e rota.

// ============================ CRON A CADA HORA ============================
// Frequência elevada (era 6h): os Relatórios/Dashboard mostram dados do dia
// sem o usuário clicar em "Sincronizar agora". O custo é proporcional ao
// número de usuários com IG/FB conectados (chamadas de conector por hora).
cronAdd('metrics_sync', '23 * * * *', () => {
  const app = $app

  const num = (v) => {
    const n = Number(v)
    return Number.isFinite(n) ? Math.round(n) : null
  }
  const unwrap = (data) => {
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const inner = data.data
      if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner
    }
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  }
  // NÃO se pré-checa conexão com $connectors.list: essa chamada falhou
  // silenciosamente (resposta em ~1ms, sempre "não conectada") mesmo com a
  // conta conectada na UI. A FONTE DA VERDADE é o próprio $connectors.execute:
  // se a rede não está conectada, ele devolve o erro real, traduzido abaixo.
  const NOT_CONNECTED_RE =
    /not connected|não conectad|nao conectad|unauthor|forbidden|no .*connection|connect(ed)?_account|missing.*token|invalid.*token/i
  const runConnector = (user, tool, args) => {
    try {
      const r = $connectors.execute(user, tool, args || {})
      if (r && r.successful) return { ok: true, data: r.data }
      const rawErr = (r && r.error) || 'falha desconhecida no conector'
      return {
        ok: false,
        error: NOT_CONNECTED_RE.test(rawErr) ? 'REDE_NAO_CONECTADA' : rawErr,
      }
    } catch (err) {
      const rawErr = (err && err.message) || String(err)
      return {
        ok: false,
        error: NOT_CONNECTED_RE.test(rawErr) ? 'REDE_NAO_CONECTADA' : rawErr,
      }
    }
  }
  // Valor numérico de uma métrica nomeada dentro de uma resposta de insights
  // (formato Graph API: { data: [ { name, values: [ { value } ] } ] }).
  const insightsValue = (inner, names) => {
    const wanted = Array.isArray(names) ? names : [names]
    const rows = inner && Array.isArray(inner.data) ? inner.data : Array.isArray(inner) ? inner : []
    for (const name of wanted) {
      for (const row of rows) {
        if (row && (row.name === name || row.metric === name)) {
          const vals = row.values || (row.total_value ? [row.total_value] : [])
          if (Array.isArray(vals) && vals.length > 0) {
            const v = vals[vals.length - 1]
            const raw =
              v && typeof v === 'object' ? (v.value !== undefined ? v.value : v.total_value) : v
            const n = num(raw)
            if (n !== null) return n
          }
        }
      }
    }
    return null
  }
  // Grava/atualiza o registro do dia (um por usuário + rede + período).
  const saveMetric = (userId, network, period, followers, reach, engagement, note) => {
    const col = app.findCollectionByNameOrId('metrics')
    let rec = null
    try {
      const found = app.findRecordsByFilter(
        'metrics',
        'user_id = "' + userId + '" && network = "' + network + '" && period = "' + period + '"',
        '',
        1,
        0,
      )
      if (found.length > 0) rec = found[0]
    } catch (_) {}
    if (!rec) rec = new Record(col)
    rec.set('user_id', userId)
    rec.set('network', network)
    rec.set('period', period)
    if (followers !== null) rec.set('followers', followers)
    if (reach !== null) rec.set('reach', reach)
    if (engagement !== null) rec.set('engagement', engagement)
    rec.set('notes', note)
    app.save(rec)
  }
  const today = new Date().toISOString().slice(0, 10)

  let users = []
  try {
    users = app.findRecordsByFilter('users', '', '', 500, 0)
  } catch (err) {
    console.error('metrics_sync: falha ao listar usuários', err && err.message)
    return
  }

  for (const user of users) {
    // ---- Instagram (exige conta Business/Creator) ----
    try {
      {
        const info = runConnector(user, 'INSTAGRAM_GET_USER_INFO', {
          ig_user_id: 'me',
          fields: 'id,username,followers_count',
        })
        if (info.error === 'REDE_NAO_CONECTADA') {
          // sem conexão IG: segue para a próxima rede sem barulho no log
        } else if (!info.ok) {
          console.warn('metrics_sync: instagram falhou p/ ' + user.id + ': ' + info.error)
        } else {
          const u = unwrap(info.data)
          const followers = num(u.followers_count)
          const igId = u.id && /^\d+$/.test(String(u.id)) ? String(u.id) : null
          let reach = null
          let engagement = null
          let warn = ''
          if (igId) {
            const ins = runConnector(user, 'INSTAGRAM_GET_USER_INSIGHTS', {
              ig_user_id: igId,
              metric: ['reach', 'accounts_engaged'],
              period: 'day',
            })
            if (ins.ok) {
              const inner = unwrap(ins.data)
              reach = insightsValue(inner, ['reach', 'impressions'])
              engagement = insightsValue(inner, ['accounts_engaged'])
            } else {
              warn = ins.error
            }
          } else {
            warn = 'conta não expôs o ID Business/Creator'
          }
          if (followers !== null || reach !== null || engagement !== null) {
            saveMetric(
              user.id,
              'instagram',
              today,
              followers,
              reach,
              engagement,
              'Automático — sincronização da conta conectada' +
                (engagement !== null ? ' (engajamento = contas engajadas no dia)' : ''),
            )
          } else {
            console.warn('metrics_sync: instagram sem dados p/ ' + user.id + ': ' + warn)
          }
        }
      }
    } catch (err) {
      console.warn('metrics_sync: instagram erro p/ ' + user.id, err && err.message)
    }

    // ---- Facebook (Página gerenciada pela conta conectada) ----
    try {
      {
        const pages = runConnector(user, 'FACEBOOK_LIST_MANAGED_PAGES', {
          fields: 'id,name,followers_count,fan_count',
          limit: 5,
        })
        if (pages.error === 'REDE_NAO_CONECTADA') {
          // sem conexão FB: segue para a próxima rede sem barulho no log
        } else if (!pages.ok) {
          console.warn('metrics_sync: facebook falhou p/ ' + user.id + ': ' + pages.error)
        } else {
          const inner = unwrap(pages.data)
          let list = inner.data || inner.pages || []
          if (!Array.isArray(list)) list = []
          if (list.length === 0) {
            console.warn('metrics_sync: facebook sem Páginas p/ ' + user.id)
          } else {
            const page = list[0]
            const pageId = String(page.id || page.page_id || '')
            const followers = num(
              page.followers_count !== undefined ? page.followers_count : page.fan_count,
            )
            let reach = null
            let engagement = null
            let warn = ''
            if (pageId) {
              const ins = runConnector(user, 'FACEBOOK_GET_PAGE_INSIGHTS', {
                page_id: pageId,
                period: 'day',
                metrics: 'page_total_media_view_unique,page_post_engagements',
              })
              if (ins.ok) {
                const i2 = unwrap(ins.data)
                reach = insightsValue(i2, ['page_total_media_view_unique', 'page_impressions'])
                engagement = insightsValue(i2, ['page_post_engagements'])
              } else {
                warn = ins.error
              }
            }
            if (followers !== null || reach !== null || engagement !== null) {
              saveMetric(
                user.id,
                'facebook',
                today,
                followers,
                reach,
                engagement,
                'Automático — Página ' + (page.name || pageId || ''),
              )
            } else {
              console.warn('metrics_sync: facebook sem dados p/ ' + user.id + ': ' + warn)
            }
          }
        }
      }
    } catch (err) {
      console.warn('metrics_sync: facebook erro p/ ' + user.id, err && err.message)
    }
  }
})

// ==================== ROTA "SINCRONIZAR AGORA" ====================
routerAdd(
  'POST',
  '/backend/v1/metrics/sync',
  (e) => {
    const app = e.app
    const user = e.auth
    if (!user || !user.id) return e.json(401, { error: 'Autenticação necessária' })

    const num = (v) => {
      const n = Number(v)
      return Number.isFinite(n) ? Math.round(n) : null
    }
    const unwrap = (data) => {
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        const inner = data.data
        if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner
      }
      return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
    }
    // NÃO se pré-checa conexão com $connectors.list: essa chamada falha
    // silenciosamente (sempre devolve "não conectada") mesmo com a conta
    // conectada na UI. A FONTE DA VERDADE é o próprio $connectors.execute: se
    // a rede não está conectada, ele devolve o erro real, traduzido abaixo
    // (a UI mostra "conecte em Relatórios", igual ao comportamento esperado).
    const NOT_CONNECTED_RE =
      /not connected|não conectad|nao conectad|unauthor|forbidden|no .*connection|connect(ed)?_account|missing.*token|invalid.*token/i
    const runConnector = (u, tool, args) => {
      try {
        const r = $connectors.execute(u, tool, args || {})
        if (r && r.successful) return { ok: true, data: r.data }
        const rawErr = (r && r.error) || 'falha desconhecida no conector'
        return {
          ok: false,
          error: NOT_CONNECTED_RE.test(rawErr) ? 'REDE_NAO_CONECTADA' : rawErr,
        }
      } catch (err) {
        const rawErr = (err && err.message) || String(err)
        return { ok: false, error: NOT_CONNECTED_RE.test(rawErr) ? 'REDE_NAO_CONECTADA' : rawErr }
      }
    }
    const notConnected = (networkId) => ({
      network: networkId,
      ok: false,
      error:
        'não está conectado(a) neste app. Conecte sua conta em Relatórios → Conexões de Redes.',
    })
    const insightsValue = (inner, names) => {
      const wanted = Array.isArray(names) ? names : [names]
      const rows =
        inner && Array.isArray(inner.data) ? inner.data : Array.isArray(inner) ? inner : []
      for (const name of wanted) {
        for (const row of rows) {
          if (row && (row.name === name || row.metric === name)) {
            const vals = row.values || (row.total_value ? [row.total_value] : [])
            if (Array.isArray(vals) && vals.length > 0) {
              const v = vals[vals.length - 1]
              const raw =
                v && typeof v === 'object' ? (v.value !== undefined ? v.value : v.total_value) : v
              const n = num(raw)
              if (n !== null) return n
            }
          }
        }
      }
      return null
    }
    const saveMetric = (userId, network, period, followers, reach, engagement, note) => {
      const col = app.findCollectionByNameOrId('metrics')
      let rec = null
      try {
        const found = app.findRecordsByFilter(
          'metrics',
          'user_id = "' + userId + '" && network = "' + network + '" && period = "' + period + '"',
          '',
          1,
          0,
        )
        if (found.length > 0) rec = found[0]
      } catch (_) {}
      if (!rec) rec = new Record(col)
      rec.set('user_id', userId)
      rec.set('network', network)
      rec.set('period', period)
      if (followers !== null) rec.set('followers', followers)
      if (reach !== null) rec.set('reach', reach)
      if (engagement !== null) rec.set('engagement', engagement)
      rec.set('notes', note)
      app.save(rec)
    }

    const results = []
    const today = new Date().toISOString().slice(0, 10)

    // ---- Instagram ----
    try {
      {
        const info = runConnector(user, 'INSTAGRAM_GET_USER_INFO', {
          ig_user_id: 'me',
          fields: 'id,username,followers_count',
        })
        if (info.error === 'REDE_NAO_CONECTADA') {
          results.push(notConnected('instagram'))
        } else if (!info.ok) {
          results.push({ network: 'instagram', ok: false, error: 'Instagram: ' + info.error })
        } else {
          const u = unwrap(info.data)
          const followers = num(u.followers_count)
          const igId = u.id && /^\d+$/.test(String(u.id)) ? String(u.id) : null
          let reach = null
          let engagement = null
          let warn = ''
          if (igId) {
            const ins = runConnector(user, 'INSTAGRAM_GET_USER_INSIGHTS', {
              ig_user_id: igId,
              metric: ['reach', 'accounts_engaged'],
              period: 'day',
            })
            if (ins.ok) {
              const inner = unwrap(ins.data)
              reach = insightsValue(inner, ['reach', 'impressions'])
              engagement = insightsValue(inner, ['accounts_engaged'])
            } else {
              warn = ins.error
            }
          } else {
            warn =
              'a conta conectada não é Business/Creator (a API não expôs o ID da conta profissional). Converta a conta em profissional no Instagram e reconecte-a em Relatórios → Conexões de Redes.'
          }
          if (followers !== null || reach !== null || engagement !== null) {
            saveMetric(
              user.id,
              'instagram',
              today,
              followers,
              reach,
              engagement,
              'Automático — sincronização da conta conectada' +
                (engagement !== null ? ' (engajamento = contas engajadas no dia)' : ''),
            )
            results.push({
              network: 'instagram',
              ok: true,
              followers: followers !== null ? followers : undefined,
              reach: reach !== null ? reach : undefined,
              engagement: engagement !== null ? engagement : undefined,
              warning: warn || undefined,
              username: (u.username || '').toString(),
            })
          } else {
            results.push({ network: 'instagram', ok: false, error: 'Instagram: ' + warn })
          }
        }
      }
    } catch (err) {
      results.push({
        network: 'instagram',
        ok: false,
        error: 'Instagram: ' + ((err && err.message) || String(err)),
      })
    }

    // ---- Facebook ----
    try {
      {
        const pages = runConnector(user, 'FACEBOOK_LIST_MANAGED_PAGES', {
          fields: 'id,name,followers_count,fan_count',
          limit: 5,
        })
        if (pages.error === 'REDE_NAO_CONECTADA') {
          results.push(notConnected('facebook'))
        } else if (!pages.ok) {
          results.push({ network: 'facebook', ok: false, error: 'Facebook: ' + pages.error })
        } else {
          const inner = unwrap(pages.data)
          let list = inner.data || inner.pages || []
          if (!Array.isArray(list)) list = []
          if (list.length === 0) {
            results.push({
              network: 'facebook',
              ok: false,
              error:
                'Nenhuma Página do Facebook foi encontrada na conta conectada — a sincronização usa métricas de Página (não de perfil pessoal).',
            })
          } else {
            const page = list[0]
            const pageId = String(page.id || page.page_id || '')
            const followers = num(
              page.followers_count !== undefined ? page.followers_count : page.fan_count,
            )
            let reach = null
            let engagement = null
            let warn = ''
            if (pageId) {
              const ins = runConnector(user, 'FACEBOOK_GET_PAGE_INSIGHTS', {
                page_id: pageId,
                period: 'day',
                metrics: 'page_total_media_view_unique,page_post_engagements',
              })
              if (ins.ok) {
                const i2 = unwrap(ins.data)
                reach = insightsValue(i2, ['page_total_media_view_unique', 'page_impressions'])
                engagement = insightsValue(i2, ['page_post_engagements'])
              } else {
                warn = ins.error
              }
            }
            if (followers !== null || reach !== null || engagement !== null) {
              saveMetric(
                user.id,
                'facebook',
                today,
                followers,
                reach,
                engagement,
                'Automático — Página ' + (page.name || pageId || ''),
              )
              results.push({
                network: 'facebook',
                ok: true,
                followers: followers !== null ? followers : undefined,
                reach: reach !== null ? reach : undefined,
                engagement: engagement !== null ? engagement : undefined,
                warning: warn || undefined,
                page: (page.name || '').toString(),
              })
            } else {
              results.push({ network: 'facebook', ok: false, error: 'Facebook: ' + warn })
            }
          }
        }
      }
    } catch (err) {
      results.push({
        network: 'facebook',
        ok: false,
        error: 'Facebook: ' + ((err && err.message) || String(err)),
      })
    }

    // LinkedIn/TikTok/YouTube/X: sem métricas por API aqui — lançamento manual.
    return e.json(200, { synced_at: new Date().toISOString(), results })
  },
  $apis.requireAuth(),
)
