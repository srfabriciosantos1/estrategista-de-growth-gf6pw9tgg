/// <reference path="../pb_data/types.d.ts" />

// Publicação automática de publicações agendadas nas redes sociais do usuário
// (Instagram, Facebook, LinkedIn), usando app connectors — a conta que CADA
// usuário conectou dentro do app, nunca o dono do projeto.
//
// TAREFA: o hook atual não está sendo chamado pelo cron (nenhum log desde
// 01:12, publicações continuam 'agendada' sem publicar). Reescrito para uma
// versão autocontida, sem dependência de helpers de fora do callback, para
// eliminar qualquer referência a 'app' naked dentro do callback (a v0.0.21
// quebrou com "app is not defined" e o cron passou a falhar silenciosamente).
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

  // URL pública do backend (os conectores precisam baixar a mídia por HTTPS).
  // Sobrescrevível por variável de ambiente (set_env no painel).
  const PUBLIC_BASE =
    ($os.getenv('PUBLICATION_MEDIA_BASE_URL') || '').replace(/\/+$/, '') ||
    'https://estrategista-de-growth-b4ee1.shrd01.internal.goskip.dev'

  const isVideoName = (name) => typeof name === 'string' && /\.mp4$/i.test(name)

  // Avisos guardados no registro (ex.: 'carrossel não suportado...').
  const parseWarnings = (warn) => {
    try {
      const list = typeof warn === 'string' ? (warn ? JSON.parse(warn) : []) : warn
      return Array.isArray(list) ? list.map(String) : []
    } catch (_) {
      return []
    }
  }

  // Nomes de arquivo do campo file 'media' da publicação.
  const mediaFiles = (pub) => {
    const raw = pub.get('media')
    if (!Array.isArray(raw)) return []
    return raw.filter((m) => typeof m === 'string' && m.length > 0)
  }

  // URL pública de um arquivo salvo (API de files do PocketBase).
  const mediaUrl = (pub, name) =>
    PUBLIC_BASE + '/api/files/publications/' + pub.id + '/' + encodeURIComponent(name)

  // Limite e regra por rede: carrossel de fotos OU 1 vídeo (mutuamente
  // exclusivos, como no Instagram). Retorna metadados para cada rede decidir.
  const mediaPlan = (pub, maxImages) => {
    const files = mediaFiles(pub)
    if (files.length === 0) return { mode: 'none', files: [], warnings: [] }
    const warnings = []
    if (isVideoName(files[0])) {
      const videos = files.filter(isVideoName)
      if (videos.length > 1) {
        warnings.push('vários vídeos anexados — publicado apenas o primeiro')
      }
      return { mode: 'video', files: [files[0]], warnings }
    }
    let images = files.filter((f) => !isVideoName(f))
    if (files.some(isVideoName)) {
      warnings.push('vídeo e fotos juntos não são suportados — publicadas apenas as fotos')
    }
    if (images.length > maxImages) {
      warnings.push(
        'carrossel limitado a ' +
          maxImages +
          ' fotos nesta rede — publicadas as ' +
          maxImages +
          ' primeiras',
      )
      images = images.slice(0, maxImages)
    }
    return { mode: images.length > 1 ? 'carousel' : 'single', files: images, warnings }
  }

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
  // Erros de rede não conectada são normalizados em 'REDE_NAO_CONECTADA'.
  const NOT_CONNECTED_RE =
    /not connected|não conectad|nao conectad|unauthor|forbidden|no .*connection|connect(ed)?_account|missing.*token|invalid.*token/i
  const runConnector = (user, tool, args) => {
    try {
      const r = $connectors.execute(user, tool, args || {})
      if (r && r.successful) return { ok: true, data: r.data }
      const rawErr = (r && r.error) || 'falha desconhecida no conector'
      return { ok: false, error: NOT_CONNECTED_RE.test(rawErr) ? 'REDE_NAO_CONECTADA' : rawErr }
    } catch (err) {
      const rawErr = (err && err.message) || String(err)
      return { ok: false, error: NOT_CONNECTED_RE.test(rawErr) ? 'REDE_NAO_CONECTADA' : rawErr }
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

  // NOTA: não existe pré-checa barata de "está conectado" em pb_hooks
  // ($connectors.list não está disponível nesta plataforma). A fonte da verdade
  // é o próprio $connectors.execute: runConnector normaliza o erro de rede
  // não conectada em 'REDE_NAO_CONECTADA' e o fluxo trata abaixo.
  // (isToolkitConnected foi removido: era um stub sempre-true que ninguém
  // consultava — mantê-lo confundia a leitura de quem depura o cron.)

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
    if (!r.ok)
      return {
        error:
          r.error === 'REDE_NAO_CONECTADA'
            ? 'Instagram não conectado neste app. Conecte sua conta em Relatórios → Conexões de Redes.'
            : 'Conexão com Instagram indisponível: ' + r.error,
      }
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
    const caption = pub.getString('caption')
    const plan = mediaPlan(pub, 10)

    // Carrossel de fotos (2..10 imagens) usa o endpoint de carousel.
    if (plan.mode === 'carousel') {
      const created = runConnector(user, 'INSTAGRAM_CREATE_CAROUSEL_CONTAINER', {
        ig_user_id: igUserId,
        caption: caption,
        child_image_urls: plan.files.map((f) => mediaUrl(pub, f)),
        share_to_feed: true,
      })
      if (!created.ok) {
        return { ok: false, error: 'Falha ao criar o carrossel do Instagram: ' + created.error }
      }
      const inner = unwrap(created.data)
      const creationId = inner.creation_id || inner.id || ''
      if (!creationId) {
        return { ok: false, error: 'Instagram não devolveu o ID do container do carrossel.' }
      }
      const published = runConnector(user, 'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH', {
        ig_user_id: igUserId,
        creation_id: String(creationId),
      })
      if (!published.ok) {
        return {
          ok: false,
          error: 'Falha ao publicar o carrossel no Instagram: ' + published.error,
        }
      }
      const pubInner = unwrap(published.data)
      return {
        ok: true,
        post_id: String(pubInner.media_id || pubInner.id || ''),
        external_id: igUserId,
        warn: plan.warnings,
      }
    }

    const args = { ig_user_id: igUserId, caption: caption }
    if (plan.mode === 'video') {
      // Vídeo no Instagram exige formato de Reel — se a API recusar, a pílula
      // de erro por rede mostra o motivo.
      args.video_url = mediaUrl(pub, plan.files[0])
      args.media_type = 'REELS'
    } else {
      const imageUrl = pub.getString('image_url')
      if (plan.mode === 'single') {
        args.image_url = mediaUrl(pub, plan.files[0])
      } else if (imageUrl) {
        args.image_url = imageUrl
      }
    }
    const allWarnings = plan.warnings.slice()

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
    return { ok: true, post_id: String(postId || ''), external_id: igUserId, warn: allWarnings }
  }

  // Facebook: publica na Página (não no perfil pessoal). Pega a primeira Página
  // gerenciada pela conta conectada.
  const resolveFacebookPage = (user) => {
    const r = runConnector(user, 'FACEBOOK_LIST_MANAGED_PAGES', {})
    if (!r.ok)
      return {
        error:
          r.error === 'REDE_NAO_CONECTADA'
            ? 'Facebook não conectado neste app. Conecte sua conta em Relatórios → Conexões de Redes.'
            : 'Conexão com Facebook indisponível: ' + r.error,
      }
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
    const plan = mediaPlan(pub, 10)

    // Carrossel de fotos: ação dedicada de múltiplas fotos (2..10).
    if (plan.mode === 'carousel') {
      const result = runConnector(user, 'FACEBOOK_CREATE_MULTI_PHOTO_POST', {
        page_id: pageId,
        photo_urls: plan.files.map((f) => mediaUrl(pub, f)),
        message: caption,
      })
      if (!result.ok) {
        return { ok: false, error: 'Falha ao publicar o carrossel no Facebook: ' + result.error }
      }
      const data = unwrap(result.data)
      return {
        ok: true,
        post_id: String(data.post_id || data.id || ''),
        external_id: pageId,
        warn: plan.warnings,
      }
    }

    // Vídeo: ação dedicada de vídeo com file_url público.
    if (plan.mode === 'video') {
      const result = runConnector(user, 'FACEBOOK_CREATE_VIDEO_POST', {
        page_id: pageId,
        file_url: mediaUrl(pub, plan.files[0]),
        description: caption,
      })
      if (!result.ok)
        return { ok: false, error: 'Falha ao publicar o vídeo no Facebook: ' + result.error }
      const data = unwrap(result.data)
      return {
        ok: true,
        post_id: String(data.post_id || data.id || ''),
        external_id: pageId,
        warn: plan.warnings,
      }
    }

    const imageUrl =
      plan.mode === 'single' ? mediaUrl(pub, plan.files[0]) : pub.getString('image_url')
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
    if (!r.ok)
      return {
        error:
          r.error === 'REDE_NAO_CONECTADA'
            ? 'LinkedIn não conectado neste app. Conecte sua conta em Relatórios → Conexões de Redes.'
            : 'Conexão com LinkedIn indisponível: ' + r.error,
      }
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

  // LinkedIn: a API só aceita UM upload de imagem por post — carrossel não é
  // suportado pela integração. Degrada com aviso honesto (publica a 1ª foto).
  const linkedinUploadImage = (user, authorUrn, sourceUrl) => {
    const init = runConnector(user, 'LINKEDIN_INITIALIZE_IMAGE_UPLOAD', { owner: authorUrn })
    if (!init.ok) {
      return { error: 'Falha ao iniciar upload de imagem no LinkedIn: ' + init.error }
    }
    const initInner = unwrap(init.data)
    const uploadUrl = initInner.upload_url || initInner.uploadUrl || ''
    const assetUrn = initInner.urn || initInner.asset_urn || initInner.image || ''
    if (!uploadUrl || !assetUrn) {
      return {
        error:
          'LinkedIn não devolveu URL de upload/URN da imagem (recebido: ' +
          Object.keys(initInner).join(', ') +
          ').',
      }
    }
    try {
      const image = $http.send({ url: sourceUrl, method: 'GET' })
      $http.send({
        url: uploadUrl,
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: image.body,
      })
    } catch (upErr) {
      return { error: 'Falha ao enviar a imagem para o LinkedIn: ' + upErr.message }
    }
    return { assetUrn: String(assetUrn) }
  }

  const publishLinkedin = (user, pub, authorUrn) => {
    const caption = pub.getString('caption')
    const plan = mediaPlan(pub, 1)

    // Vídeo: upload via LINKEDIN_UPLOAD_VIDEO (url) + post com o video_urn.
    if (plan.mode === 'video') {
      const up = runConnector(user, 'LINKEDIN_UPLOAD_VIDEO', {
        video_url: mediaUrl(pub, plan.files[0]),
      })
      if (!up.ok)
        return { ok: false, error: 'Falha ao enviar o vídeo para o LinkedIn: ' + up.error }
      const upInner = unwrap(up.data)
      const videoUrn = upInner.video_urn || upInner.urn || upInner.id || ''
      if (!videoUrn) {
        return {
          ok: false,
          error:
            'LinkedIn não devolveu o URN do vídeo (recebido: ' +
            Object.keys(upInner).join(', ') +
            ').',
        }
      }
      const r = runConnector(user, 'LINKEDIN_CREATE_VIDEO_POST', {
        video_urn: String(videoUrn),
        commentary: caption,
        visibility: 'PUBLIC',
      })
      if (!r.ok) return { ok: false, error: 'Falha ao publicar o vídeo no LinkedIn: ' + r.error }
      const data = unwrap(r.data)
      return {
        ok: true,
        post_id: String(data.post_id || data.id || data.urn || ''),
        external_id: authorUrn,
        warn: plan.warnings,
      }
    }

    if (plan.mode === 'single' || plan.mode === 'carousel') {
      const warnings =
        plan.mode === 'carousel'
          ? [
              'carrossel não suportado pela integração do LinkedIn — publicada a primeira imagem',
            ].concat(plan.warnings)
          : plan.warnings
      const first = plan.files[0]
      const uploaded = linkedinUploadImage(user, authorUrn, mediaUrl(pub, first))
      if (uploaded.error) return { ok: false, error: uploaded.error }
      const r = runConnector(user, 'LINKEDIN_CREATE_LINKED_IN_POST', {
        author: authorUrn,
        commentary: caption,
        images: [uploaded.assetUrn],
        visibility: 'PUBLIC',
      })
      if (!r.ok) return { ok: false, error: 'Falha ao publicar no LinkedIn: ' + r.error }
      const data = unwrap(r.data)
      return {
        ok: true,
        post_id: String(data.post_id || data.id || data.urn || ''),
        external_id: authorUrn,
        warn: warnings,
      }
    }

    const imageUrl = pub.getString('image_url')
    if (imageUrl) {
      const uploaded = linkedinUploadImage(user, authorUrn, imageUrl)
      if (uploaded.error) return { ok: false, error: uploaded.error }
      const r = runConnector(user, 'LINKEDIN_CREATE_LINKED_IN_POST', {
        author: authorUrn,
        commentary: caption,
        images: [uploaded.assetUrn],
        visibility: 'PUBLIC',
      })
      if (!r.ok) return { ok: false, error: 'Falha ao publicar no LinkedIn: ' + r.error }
      const data = unwrap(r.data)
      return {
        ok: true,
        post_id: String(data.post_id || data.id || data.urn || ''),
        external_id: authorUrn,
      }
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
      const outcome = publishToNetwork(user, pub, network)
      if (outcome.ok) {
        const w = Array.isArray(outcome.warn)
          ? outcome.warn
          : parseWarnings(pub.getString('media_warnings'))
        results[network] =
          w.length > 0
            ? { status: 'publicada', post_id: outcome.post_id || '', warning: w[0] }
            : { status: 'publicada', post_id: outcome.post_id || '' }
        publishedCount++
      } else {
        const erro =
          outcome.error === 'REDE_NAO_CONECTADA'
            ? 'Rede não conectada neste app. Conecte sua conta de ' +
              network +
              ' em Relatórios → Conexões de Redes para publicar automaticamente.'
            : outcome.error
        results[network] = { status: 'falha', error: erro }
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
      // Nenhuma rede publicou: só é "nenhuma conectada" quando TODAS as falhas
      // foram de rede não conectada (erro normalizado pelo runConnector).
      const noneConnected =
        failures.length > 0 &&
        failures.every(
          (n) =>
            results[n] &&
            results[n].error &&
            (results[n].error.indexOf('não conectada') !== -1 ||
              results[n].error.indexOf('REDE_NAO_CONECTADA') !== -1),
        )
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
  // REGRA INEGOCIÁVEL: nunca roda antes do scheduled_date (nem 1 segundo antes).
  // A marca de autocura (SELFHEAL_MARK) entra em publish_results para que o
  // próximo ciclo do cron consiga reprocessar um post roubado por um fallback
  // antigo — a marca é sempre removida aqui ANTES do save (nunca um post
  // 'pronta' recém-criado aqui é confundido com um roubado).
  const SELFHEAL_MARK = 'O agendador automático não conseguiu processar este post a tempo.'
  const promoteToReady = (app, pub, reason) => {
    const userId = pub.getString('user_id')
    const caption = pub.getString('caption').slice(0, 45)
    // Nunca um post antes do horário: se scheduled_date ainda não venceu, o
    // post continua 'agendada' — nada aqui o promove.
    const schedMs = new Date(pub.getString('scheduled_date')).getTime()
    if (isNaN(schedMs) || Date.now() < schedMs) return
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

  // O callback do cron NÃO recebe 'app': dentro dele o banco é o global $app
  // (os helpers acima recebem o objeto por parâmetro — esses estão corretos).
  try {
    const due = $app.findRecordsByFilter(
      'publications',
      'status = "agendada" && scheduled_date <= @now',
      'scheduled_date',
      25,
      0,
    )
    if (due && due.length > 0) {
      console.log('autopublish: ' + due.length + ' publicação(ões) vencida(s)')
    }

    for (const pub of due) {
      try {
        processPublication($app, pub)
      } catch (err) {
        console.error('autopublish: erro ao processar ' + pub.id, err && err.message)
      }
    }
  } catch (err) {
    console.error('autopublish: erro no cron', err && err.message)
  }

  // AUTOCURA: posts roubados por um fallback antigo/fora do ar (promovidos a
  // 'pronta' com o erro "não conseguiu processar a tempo" e sem tentativa real
  // de publicação) voltam ao fluxo normal: o cron tenta publicá-los como se
  // fossem um agendado vencido. Janela: scheduled_date dentro das últimas 12h —
  // posts antigos não são reprocessados para sempre.
  try {
    const searchBefore = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
    const stolen = $app.findRecordsByFilter(
      'publications',
      'status = "pronta" && scheduled_date >= "' + searchBefore + '"',
      'scheduled_date',
      10,
      0,
    )
    for (const pub of stolen) {
      try {
        let raw = ''
        try {
          raw = pub.getString('publish_results') || ''
        } catch (_) {
          raw = ''
        }
        if (!raw || raw.indexOf(SELFHEAL_MARK) === -1) continue
        const schedMs = new Date(pub.getString('scheduled_date')).getTime()
        if (isNaN(schedMs) || Date.now() < schedMs) continue // nunca antes do horário
        console.log('autopublish: autocurando post roubado ' + pub.id)
        pub.set('status', 'agendada') // volta ao fluxo normal do cron
        pub.set('publish_results', '') // limpa a marca ANTES de salvar
        $app.save(pub)
        processPublication($app, pub)
      } catch (err) {
        console.error('autopublish: erro na autocura de ' + pub.id, err && err.message)
      }
    }
  } catch (err) {
    console.error('autopublish: erro na autocura', err && err.message)
  }
})
