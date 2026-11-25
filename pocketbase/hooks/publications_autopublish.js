/// <reference path="../pb_data/types.d.ts" />

// Publicação automática de publicações agendadas nas redes sociais do usuário
// (Instagram, Facebook, LinkedIn), usando app connectors — a conta que CADA
// usuário conectou dentro do app, nunca o dono do projeto.
//
// Como funciona:
// - Cron a cada 2 minutos busca publications com status 'agendada' cujo
//   scheduled_date já venceu e publica em cada rede escolhida.
// - TikTok, YouTube e X NÃO têm conector nesta plataforma: são MANUAIS. Uma
//   publicação só com redes manuais NUNCA toca $connectors — vira 'pronta'
//   (igual ao comportamento pré-0.0.2) e notifica o usuário para publicar
//   manualmente na rede.
// - Todo resultado por rede (ok/erro/post_id) fica em publish_results (JSON).
// - Status final: 'publicada' (todas as redes), 'parcial' (algumas falharam,
//   com notificação explicando o que faltou) ou 'pronta' (nenhuma rede
//   conectada ou só redes manuais).
// - ids externos resolvidos (ig_user_id, page_id, author URN) são persistidos
//   em social_profiles (connector_toolkit / external_id / connected).
// - O endpoint manual POST /backend/v1/publications/sync-status (growth_api.js)
//   continua existindo como fallback.
//
// IMPORTANTE (plataforma): o callback do cron roda num pool de VM separado,
// então TODA a lógica vive dentro do próprio callback — nada de funções ou
// constantes no topo do arquivo chamadas de dentro do callback.

cronAdd('autopublish_publications', '*/2 * * * *', () => {
  const TOOLKITS = { instagram: 'instagram', facebook: 'facebook', linkedin: 'linkedin' }

  // Redes manuais (sem conector na plataforma): nunca publicam via API.
  const MANUAL_NETWORKS = { tiktok: 'TikTok', youtube: 'YouTube', x: 'X' }
  const LABELS = {
    instagram: 'Instagram',
    facebook: 'Facebook',
    linkedin: 'LinkedIn',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    x: 'X',
  }

  // Executa uma tool do connector como o usuário. Retorna { ok, data, error }.
  const runConnector = (user, tool, args) => {
    try {
      const r = $connectors.execute(user, tool, args || {})
      if (r && r.successful) return { ok: true, data: r.data }
      return { ok: false, error: (r && r.error) || 'falha desconhecida no conector' }
    } catch (err) {
      return { ok: false, error: (err && err.message) || String(err) }
    }
  }

  // Respostas de connector costumam vir embrulhadas em { data: {...} }.
  const unwrap = (data) => {
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const inner = data.data
      if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner
    }
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  }

  const createNotification = (app, userId, title, message, link) => {
    try {
      const col = app.findCollectionByNameOrId('notifications')
      const notif = new Record(col)
      notif.set('user_id', userId)
      notif.set('title', title)
      notif.set('message', message)
      notif.set('type', 'publication')
      notif.set('read', false)
      notif.set('link', link || '/agenda')
      app.save(notif)
    } catch (err) {
      console.warn('autopublish: falha ao criar notificação', err && err.message)
    }
  }

  // Verifica se o toolkit está conectado PARA O USUÁRIO (não o dono do app).
  const isToolkitConnected = (user, toolkit) => {
    try {
      const list = $connectors.list(user)
      if (list && Array.isArray(list.connectors)) {
        const found = list.connectors.find((c) => c && c.toolkit === toolkit)
        return !!(found && found.status === 'connected')
      }
      return false
    } catch (_) {
      return false
    }
  }

  // Perfil do usuário na rede: cria/atualiza social_profiles com o id externo
  // resolvido na conexão (ig_user_id, page_id, author URN).
  const upsertSocialProfile = (app, userId, network, externalId) => {
    if (!externalId) return
    try {
      const found = app.findRecordsByFilter(
        'social_profiles',
        'user_id = "' + userId + '" && network = "' + network + '"',
        '',
        1,
        0,
      )
      let profile
      if (found.length > 0) {
        profile = found[0]
      } else {
        profile = new Record(app.findCollectionByNameOrId('social_profiles'))
        profile.set('user_id', userId)
        profile.set('network', network)
      }
      profile.set('username', profile.getString('username') || '')
      profile.set('profile_url', profile.getString('profile_url') || '')
      profile.set('connector_toolkit', TOOLKITS[network] || network)
      profile.set('external_id', externalId)
      profile.set('connected', true)
      app.save(profile)
    } catch (err) {
      console.warn('autopublish: falha ao salvar social_profile de ' + network, err && err.message)
    }
  }

  // Instagram: exige conta Business/Creator. INSTAGRAM_GET_USER_INFO('me')
  // devolve o id da conta profissional; sem esse id a conta não é business e
  // o hook registra falha explicativa — nunca finge sucesso.
  const resolveInstagramUser = (user) => {
    const r = runConnector(user, 'INSTAGRAM_GET_USER_INFO', { ig_user_id: 'me' })
    if (!r.ok) return { error: 'Conexão com Instagram indisponível: ' + r.error }
    const inner = unwrap(r.data)
    const id = inner.id || inner.ig_user_id || inner.business_account_id || inner.user_id
    if (id && typeof id === 'string' && /^\d+$/.test(id)) return { id: id }
    return {
      error:
        'Instagram: a conta conectada não é Business/Creator (a API não expôs o ID da conta profissional). Converta a conta em profissional no Instagram e reconecte-a em Relatórios → Conexões de Redes.',
    }
  }

  // Instagram: 2 passos — cria o container de mídia e publica (a tool de
  // publish já faz o polling até FINISHED).
  const publishInstagram = (user, pub, igUserId) => {
    const args = { ig_user_id: igUserId, caption: pub.getString('caption') }
    const imageUrl = pub.getString('image_url')
    if (imageUrl) args.image_url = imageUrl

    const created = runConnector(user, 'INSTAGRAM_POST_IG_USER_MEDIA', args)
    if (!created.ok) {
      return { ok: false, error: 'Falha ao criar o container do Instagram: ' + created.error }
    }
    const inner = unwrap(created.data)
    const creationId = inner.creation_id || inner.id || ''
    if (!creationId) {
      return { ok: false, error: 'Instagram não devolveu o ID do container de mídia.' }
    }
    const published = runConnector(user, 'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH', {
      ig_user_id: igUserId,
      creation_id: String(creationId),
    })
    if (!published.ok) {
      return { ok: false, error: 'Falha ao publicar no Instagram: ' + published.error }
    }
    const pubInner = unwrap(published.data)
    const postId = pubInner.media_id || pubInner.id || ''
    return { ok: true, post_id: String(postId || ''), external_id: igUserId }
  }

  // Facebook: publica na Página (não no perfil pessoal). Pega a primeira Página
  // gerenciada pela conta conectada.
  const resolveFacebookPage = (user) => {
    const r = runConnector(user, 'FACEBOOK_LIST_MANAGED_PAGES', {})
    if (!r.ok) return { error: 'Conexão com Facebook indisponível: ' + r.error }
    let pages = []
    const data = r.data
    if (Array.isArray(data)) {
      pages = data
    } else if (data && typeof data === 'object') {
      const inner = unwrap(data)
      pages = Array.isArray(inner) ? inner : inner.data || inner.pages || []
    }
    if (!Array.isArray(pages) || pages.length === 0) {
      return {
        error:
          'Facebook: nenhuma Página gerenciada pela conta conectada. O app publica em Páginas do Facebook, não no perfil pessoal — crie/vincule uma Página e reconecte.',
      }
    }
    const page = pages[0] || {}
    const pageId = page.id || page.page_id
    if (!pageId) return { error: 'Facebook não devolveu o ID da Página gerenciada.' }
    return { id: String(pageId), name: String(page.name || 'Página') }
  }

  const publishFacebook = (user, pub, pageId) => {
    const caption = pub.getString('caption')
    const imageUrl = pub.getString('image_url')
    const result = imageUrl
      ? runConnector(user, 'FACEBOOK_CREATE_PHOTO_POST', {
          page_id: pageId,
          url: imageUrl,
          message: caption,
        })
      : runConnector(user, 'FACEBOOK_CREATE_POST', { page_id: pageId, message: caption })
    if (!result.ok) return { ok: false, error: 'Falha ao publicar no Facebook: ' + result.error }
    const data = unwrap(result.data)
    const postId = data.post_id || data.id || ''
    return { ok: true, post_id: String(postId || ''), external_id: pageId }
  }

  // LinkedIn: publica no perfil pessoal com o URN do autor.
  const resolveLinkedinAuthor = (user) => {
    const r = runConnector(user, 'LINKEDIN_GET_MY_INFO', {})
    if (!r.ok) return { error: 'Conexão com LinkedIn indisponível: ' + r.error }
    const inner = unwrap(r.data)
    const direct = inner.author_urn || inner.urn || inner.sub_id || inner.member_urn || ''
    if (direct && typeof direct === 'string' && direct.indexOf('urn:li:person:') === 0) {
      return { urn: direct }
    }
    const plainId = inner.id || inner.member_id || ''
    if (plainId && typeof plainId === 'string' && plainId.indexOf('urn:') === -1) {
      return { urn: 'urn:li:person:' + plainId }
    }
    return { error: 'LinkedIn não devolveu o identificador do perfil conectado.' }
  }

  const publishLinkedin = (user, pub, authorUrn) => {
    const caption = pub.getString('caption')
    const imageUrl = pub.getString('image_url')

    if (imageUrl) {
      // 3 passos: inicia o upload, envia a imagem na URL pré-assinada e cria o
      // post com o asset (upload binário via $http.send).
      const init = runConnector(user, 'LINKEDIN_INITIALIZE_IMAGE_UPLOAD', { owner: authorUrn })
      if (!init.ok) {
        return { ok: false, error: 'Falha ao iniciar upload de imagem no LinkedIn: ' + init.error }
      }
      const initInner = unwrap(init.data)
      const uploadUrl = initInner.upload_url || initInner.uploadUrl || ''
      const assetUrn = initInner.urn || initInner.asset_urn || initInner.image || ''
      if (!uploadUrl || !assetUrn) {
        return {
          ok: false,
          error:
            'LinkedIn não devolveu URL de upload/URN da imagem (recebido: ' +
            Object.keys(initInner).join(', ') +
            ').',
        }
      }
      try {
        const image = $http.send({ url: imageUrl, method: 'GET' })
        $http.send({
          url: uploadUrl,
          method: 'PUT',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: image.body,
        })
      } catch (upErr) {
        return { ok: false, error: 'Falha ao enviar a imagem para o LinkedIn: ' + upErr.message }
      }
      const r = runConnector(user, 'LINKEDIN_CREATE_LINKED_IN_POST', {
        author: authorUrn,
        commentary: caption,
        images: [String(assetUrn)],
        visibility: 'PUBLIC',
      })
      if (!r.ok) return { ok: false, error: 'Falha ao publicar no LinkedIn: ' + r.error }
      const data = unwrap(r.data)
      const postId = data.post_id || data.id || data.urn || ''
      return { ok: true, post_id: String(postId || ''), external_id: authorUrn }
    }

    const r = runConnector(user, 'LINKEDIN_CREATE_LINKED_IN_POST', {
      author: authorUrn,
      commentary: caption,
      visibility: 'PUBLIC',
    })
    if (!r.ok) return { ok: false, error: 'Falha ao publicar no LinkedIn: ' + r.error }
    const data = unwrap(r.data)
    const postId = data.post_id || data.id || data.urn || ''
    return { ok: true, post_id: String(postId || ''), external_id: authorUrn }
  }

  // Publica em uma rede. Retorna { ok, post_id?, external_id?, error? }.
  const publishToNetwork = (user, pub, network) => {
    if (network === 'instagram') {
      const who = resolveInstagramUser(user)
      if (who.error) return { ok: false, error: who.error }
      return publishInstagram(user, pub, who.id)
    }
    if (network === 'facebook') {
      const page = resolveFacebookPage(user)
      if (page.error) return { ok: false, error: page.error }
      return publishFacebook(user, pub, page.id)
    }
    if (network === 'linkedin') {
      const author = resolveLinkedinAuthor(user)
      if (author.error) return { ok: false, error: author.error }
      return publishLinkedin(user, pub, author.urn)
    }
    return { ok: false, error: 'Rede desconhecida: ' + network }
  }

  // Processa UMA publicação vencida: publica em cada rede escolhida, grava o
  // resultado por rede, define o status final e notifica o usuário.
  const processPublication = (app, pub) => {
    const userId = pub.getString('user_id')
    let user = null
    try {
      user = app.findRecordById('users', userId)
    } catch (_) {
      console.warn('autopublish: usuário ' + userId + ' não encontrado (publicação ' + pub.id + ')')
      return
    }

    // networks é multi-select (array); tolera string/JSON legado.
    let networks = pub.get('networks')
    if (typeof networks === 'string') {
      try {
        const parsed = JSON.parse(networks)
        networks = Array.isArray(parsed) ? parsed : networks ? [networks] : []
      } catch (_) {
        networks = networks ? [networks] : []
      }
    }
    if (!Array.isArray(networks)) networks = []
    networks = networks.filter((n) => n && typeof n === 'string')
    if (networks.length === 0) {
      // Sem rede escolhida: fallback antigo (pronta + notificação).
      promoteToReady(app, pub, 'A publicação não tem rede social escolhida.')
      return
    }

    // Redes manuais (TikTok, YouTube, X) NUNCA publicam via API: quando a
    // publicação tem alguma rede automática, as manuais ficam de fora do
    // fluxo do conector (o usuário publica na mão depois). Se SÓ há redes
    // manuais, a publicação vai direto para 'pronta' + notificação — mesmo
    // comportamento de antes da integração (pré-0.0.2).
    const manual = networks.filter((n) => MANUAL_NETWORKS[n])
    const automatic = networks.filter((n) => !MANUAL_NETWORKS[n])
    if (automatic.length === 0) {
      const nomes = manual.map((n) => MANUAL_NETWORKS[n]).join(', ')
      promoteToReady(
        app,
        pub,
        'Publicação manual (' +
          nomes +
          '): ' +
          (manual.length > 1
            ? 'abra as redes e publique a postagem no horário escolhido'
            : 'abra a rede e publique a postagem no horário escolhido') +
          ' — esta plataforma não publica nelas automaticamente.',
      )
      return
    }
    networks = automatic

    const results = {}
    let publishedCount = 0
    const failures = []

    for (const network of networks) {
      const toolkit = TOOLKITS[network]
      if (!toolkit) {
        results[network] = { status: 'falha', error: 'Rede não suportada: ' + network }
        failures.push(network)
        continue
      }
      if (!isToolkitConnected(user, toolkit)) {
        results[network] = {
          status: 'falha',
          error:
            'Rede não conectada neste app. Conecte sua conta de ' +
            network +
            ' em Relatórios → Conexões de Redes para publicar automaticamente.',
        }
        failures.push(network)
        continue
      }
      const outcome = publishToNetwork(user, pub, network)
      if (outcome.ok) {
        results[network] = { status: 'publicada', post_id: outcome.post_id || '' }
        publishedCount++
      } else {
        results[network] = { status: 'falha', error: outcome.error }
        failures.push(network)
      }
      // Guarda o id externo resolvido (ig_user_id / page_id / author URN).
      upsertSocialProfile(app, userId, network, outcome.external_id || '')
    }

    const allOk = publishedCount === networks.length
    const anyOk = publishedCount > 0
    const caption = pub.getString('caption').slice(0, 45)

    if (allOk) {
      pub.set('status', 'publicada')
      pub.set('publish_results', JSON.stringify(results))
      pub.set('notified', true)
      app.save(pub)
      createNotification(
        app,
        userId,
        'Publicação publicada automaticamente',
        'O post "' + caption + '" foi publicado automaticamente em ' + networks.join(', ') + '.',
        '/agenda',
      )
    } else if (anyOk) {
      pub.set('status', 'parcial')
      pub.set('publish_results', JSON.stringify(results))
      pub.set('notified', true)
      app.save(pub)
      createNotification(
        app,
        userId,
        'Publicação parcial: algumas redes falharam',
        'O post "' +
          caption +
          '" publicou em ' +
          publishedCount +
          ' rede(s), mas falhou em: ' +
          failures.join(', ') +
          '. Motivos por rede em Agenda.',
        '/agenda',
      )
    } else {
      // Nenhuma rede publicou.
      let noneConnected = true
      for (const n of networks) {
        const toolkit = TOOLKITS[n]
        if (toolkit && isToolkitConnected(user, toolkit)) noneConnected = false
      }
      if (noneConnected) {
        // Fallback: igual ao comportamento manual de antes — vira 'pronta'.
        promoteToReady(app, pub, 'Nenhuma das redes escolhidas está conectada ao app.')
      } else {
        pub.set('status', 'pronta')
        pub.set('publish_results', JSON.stringify(results))
        pub.set('notified', true)
        app.save(pub)
        const motivos = failures.map((n) => n + ': ' + (results[n] ? results[n].error : ''))
        if (manual.length > 0) {
          const nomes = manual.map((n) => MANUAL_NETWORKS[n]).join(', ')
          createNotification(
            app,
            userId,
            'Publicação com redes manuais — publique na mão nelas',
            'O post "' +
              caption +
              '" tentou publicar só nas redes integradas (' +
              networks.map((n) => LABELS[n] || n).join(', ') +
              '). Em ' +
              nomes +
              ', publique manualmente no horário escolhido — elas não publicam via API.',
            '/agenda',
          )
        } else {
          createNotification(
            app,
            userId,
            'Publicação não foi automática — veja o que faltou',
            'O post "' +
              caption +
              '" não publicou automaticamente. ' +
              motivos.join(' | ') +
              ' O post ficou pronto para publicar manualmente.',
            '/agenda',
          )
        }
      }
    }
  }

  // Fallback antigo: publica nada, marca 'pronta' e notifica (com a razão).
  const promoteToReady = (app, pub, reason) => {
    const userId = pub.getString('user_id')
    const caption = pub.getString('caption').slice(0, 45)
    pub.set('status', 'pronta')
    pub.set('notified', true)
    app.save(pub)
    createNotification(
      app,
      userId,
      'Publicação pronta para publicar',
      'O post "' + caption + '" está pronto para publicar manualmente. ' + reason,
      '/agenda',
    )
  }

  try {
    const due = app.findRecordsByFilter(
      'publications',
      'status = "agendada" && scheduled_date <= @now',
      'scheduled_date',
      25,
      0,
    )
    if (!due || due.length === 0) return

    console.log('autopublish: ' + due.length + ' publicação(ões) vencida(s)')

    for (const pub of due) {
      try {
        processPublication(app, pub)
      } catch (err) {
        console.error('autopublish: erro ao processar ' + pub.id, err && err.message)
      }
    }
  } catch (err) {
    console.error('autopublish: erro no cron', err && err.message)
  }
})
