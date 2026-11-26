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

// 4. Check scheduled publications and promote to "pronta" + generate notification
routerAdd(
  'POST',
  '/backend/v1/publications/sync-status',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) return e.json(401, { error: 'Autenticação necessária' })

      const nowIso = new Date().toISOString()

      // Find scheduled publications whose scheduled_date <= now
      const filter = `user_id = "${userId}" && status = "agendada" && scheduled_date <= "${nowIso}"`
      const pendingPubs = e.app.findRecordsByFilter('publications', filter, 'scheduled_date', 50, 0)

      const notificationsCol = e.app.findCollectionByNameOrId('notifications')
      let updatedCount = 0

      for (const pub of pendingPubs) {
        pub.set('status', 'pronta')
        pub.set('notified', true)
        e.app.save(pub)
        updatedCount++

        // Create notification
        const notif = new Record(notificationsCol)
        notif.set('user_id', userId)
        notif.set('title', 'Publicação pronta para publicar')
        const snippet = pub.getString('caption').slice(0, 60)
        notif.set(
          'message',
          `O horário agendado para o post "${snippet}..." chegou. Status atualizado para 'pronta para publicar'!`,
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
