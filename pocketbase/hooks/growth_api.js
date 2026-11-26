/// <reference path="../pb_data/types.d.ts" />

// 1. Chat with Native AI Agent
routerAdd(
  'POST',
  '/backend/v1/agent/chat',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) {
        return e.json(401, { error: 'Autenticação necessária' })
      }

      const body = e.requestInfo().body || {}
      const message = (body.message || '').toString().trim()
      if (!message) {
        return e.json(400, { error: 'Mensagem é obrigatória' })
      }

      const conversationId = body.conversation_id || null
      const stream = body.stream === true

      if (stream) {
        const conv = $ai.agent('estrategista-growth').getOrCreateConversation({
          user_id: userId,
          id: conversationId,
          title: message.slice(0, 50),
        })

        const iter = $ai.agent('estrategista-growth').chat({
          user_id: userId,
          conversation_id: conv.id,
          message: message,
          stream: true,
        })

        e.response.header().set('Content-Type', 'text/event-stream')
        e.response.header().set('Cache-Control', 'no-cache')
        e.response.header().set('X-Conversation-Id', conv.id)
        return $response.stream(e, iter)
      } else {
        const result = $ai.agent('estrategista-growth').chat({
          user_id: userId,
          conversation_id: conversationId,
          message: message,
        })

        return e.json(200, {
          conversation_id: result.conversation_id,
          content: result.content,
          citations: result.citations,
          message_id: result.message_id,
        })
      }
    } catch (err) {
      if (err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'IA temporariamente indisponível' })
      }
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, {
          error: status >= 500 ? 'Falha ao processar solicitação da Estrategista IA' : err.message,
        })
      }
      if (err instanceof SkipAiError) {
        const status = err.status || 502
        return e.json(status, {
          error: status >= 500 ? 'IA temporariamente indisponível' : err.message,
        })
      }
      return e.json(500, { error: err.message || 'Erro interno do servidor' })
    }
  },
  $apis.requireAuth(),
)

// 2. List user conversations with agent
routerAdd(
  'GET',
  '/backend/v1/agent/conversations',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) return e.json(401, { error: 'Autenticação necessária' })

      const limit = parseInt(e.requestInfo().query?.limit || '20', 10) || 20
      let convs = $ai.agent('estrategista-growth').listConversations({ user_id: userId, limit })
      // listConversations pode devolver a lista envelopada num objeto
      // (ex.: { conversations: [...] } ou { items: [...] }) — normaliza para array.
      if (convs && !Array.isArray(convs)) {
        convs = convs.conversations || convs.items || []
      }
      return e.json(200, Array.isArray(convs) ? convs : [])
    } catch (err) {
      return e.json(500, { error: err.message || 'Falha ao listar conversas' })
    }
  },
  $apis.requireAuth(),
)

// 3. List messages for a conversation
routerAdd(
  'GET',
  '/backend/v1/agent/conversations/{conversationId}/messages',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) return e.json(401, { error: 'Autenticação necessária' })

      const conversationId = e.request.pathValue('conversationId')
      const result = $ai.agent('estrategista-growth').listMessages({
        conversation_id: conversationId,
        user_id: userId,
      })
      // listMessages pode devolver a lista envelopada — normaliza para { messages: [...] }.
      let msgs = result && result.messages !== undefined ? result.messages : result
      if (msgs && !Array.isArray(msgs)) {
        msgs = msgs.messages || msgs.items || []
      }
      return e.json(200, { messages: Array.isArray(msgs) ? msgs : [] })
    } catch (err) {
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, { error: status >= 500 ? 'Conversa não encontrada' : err.message })
      }
      return e.json(500, { error: err.message || 'Falha ao carregar mensagens' })
    }
  },
  $apis.requireAuth(),
)

// 4. Fallback do botão "Sincronizar Status" da Agenda: NÃO decide status por
// conta própria — o cron autopublish_publications (cada 2 min) é quem tenta
// publicar e define 'publicada'/'parcial'/'pronta' com resultado por rede.
// AQUI apenas promove para 'pronta' (com publish_results e notificação) os
// posts vencidos há MAIS DE 5 MINUTOS que o cron não conseguiu processar
// (cron fora do ar), para que nada fique eternamente 'agendada'. Posts
// vencidos há menos de 5 min são deixados para o cron rodar.
routerAdd(
  'POST',
  '/backend/v1/publications/sync-status',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) return e.json(401, { error: 'Autenticação necessária' })

      // REGRA INEGOCIÁVEL: um post só sai de 'agendada' para 'pronta' quando
      // now >= scheduled_date + 5 MINUTOS (vencido há mais de 5 min) e o cron
      // não o processou. A janela de busca é deliberadamente MAIS ESTREITA
      // (7 min) do que o limite de 5 min e, antes de promover, cada registro é
      // re-checado em JS contra o seu próprio scheduled_date — nunca um post
      // dentro do horário (nem 1 segundo antes) é promovido aqui.
      const LIMIT_MS = 5 * 60 * 1000
      const SEARCH_MS = 7 * 60 * 1000
      const searchBefore = new Date(Date.now() - SEARCH_MS).toISOString()
      const filter = `user_id = "${userId}" && status = "agendada" && scheduled_date <= "${searchBefore}"`
      const stuckPubs = e.app.findRecordsByFilter('publications', filter, 'scheduled_date', 50, 0)

      const nowMs = Date.now()
      const stuckPubsOk = stuckPubs.filter((p) => {
        const sd = new Date(p.getString('scheduled_date')).getTime()
        return !isNaN(sd) && nowMs >= sd + LIMIT_MS
      })

      let updatedCount = 0

      for (const pub of stuckPubsOk) {
        const networkNames = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn' }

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

        // Resultado por rede honesto: cada rede automática recebe o estado
        // "não publicou automaticamente (cron indisponível)"; redes manuais
        // (TikTok/YouTube/X) são publicação manual por natureza.
        const MANUAL = { tiktok: 'TikTok', youtube: 'YouTube', x: 'X' }
        const results = {}
        for (const n of networks) {
          results[n] = MANUAL[n]
            ? {
                status: 'falha',
                error: 'Publicação manual: publique na rede no horário escolhido.',
              }
            : {
                status: 'falha',
                error:
                  'O agendador automático não conseguiu processar este post a tempo. Publique manualmente ou agende novamente.',
              }
        }

        pub.set('status', 'pronta')
        pub.set('publish_results', JSON.stringify(results))
        pub.set('notified', true)
        e.app.save(pub)
        updatedCount++

        // Create notification
        const notificationsCol = e.app.findCollectionByNameOrId('notifications')
        const notif = new Record(notificationsCol)
        notif.set('user_id', userId)
        notif.set('title', 'Publicação pronta para publicar')
        const snippet = pub.getString('caption').slice(0, 60)
        const alvo = networks.length
          ? ' Redes: ' + networks.map((n) => networkNames[n] || n).join(', ') + '.'
          : ''
        notif.set(
          'message',
          `O horário agendado para o post "${snippet}..." passou e ele não foi publicado automaticamente. Status atualizado para 'pronta para publicar' — publique manualmente ou agende novamente.` +
            alvo,
        )
        notif.set('type', 'publication')
        notif.set('read', false)
        notif.set('link', '/agenda')
        e.app.save(notif)
      }

      return e.json(200, { updated: updatedCount })
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao sincronizar publicações' })
    }
  },
  $apis.requireAuth(),
)
