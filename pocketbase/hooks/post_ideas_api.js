/// <reference path="../pb_data/types.d.ts" />

// Geração de ideias de post (tela "Ideias de Post"):
// POST /backend/v1/post-ideas/generate
//
// Chama o agente NATIVO 'estrategista-growth' (o mesmo do chat do app) pedindo
// um LOTE de ideias para o mês em JSON estruturado. Cada chamada gera no máximo
// 6 ideias (um pedido grande excede o deadline de ~30s do request); a "regra
// dos 30" é cumprida pelo frontend, que repete a chamada até atingir 30 ideias
// ativas no mês ou esgotar as tentativas. Regenerar NÃO apaga ideias
// aprovadas/agendadas/descartadas: só preenche o que falta (dedupe por título).
// NOTA: o JSVM do PocketBase executa callbacks em pool separado — TODA a lógica
// fica inline dentro do callback da rota (sem helpers de top-level).

routerAdd(
  'POST',
  '/backend/v1/post-ideas/generate',
  (e) => {
    const userId = e.auth?.id
    if (!userId) return e.json(401, { error: 'Autenticação necessária' })

    // ---- helpers inline (exigência do JSVM: nada de top-level) ----
    const normalizeFormat = (raw) => {
      const v = (raw || '').toString().toLowerCase().trim()
      if (v.includes('carrossel') || v.includes('carousel')) return 'carrossel'
      if (v.includes('story')) return 'story'
      if (v.includes('live')) return 'live'
      if (v.includes('youtube') || v.includes('vídeo longo') || v.includes('video longo'))
        return 'youtube'
      if (v.includes('tiktok')) return 'tiktok'
      if (v.includes('reel') || v.includes('curto')) return 'reels'
      return 'post'
    }

    const normalizePillar = (raw) => {
      const v = (raw || '').toString().toLowerCase().trim()
      if (v.includes('autoridade')) return 'autoridade'
      if (v.includes('conex') || v.includes('relacionamento')) return 'conexao'
      if (v.includes('convers') || v.includes('venda') || v.includes('oferta')) return 'conversao'
      if (v.includes('prova') || v.includes('case') || v.includes('depoimento'))
        return 'prova_social'
      if (v.includes('educac') || v.includes('ensino') || v.includes('dúvida')) return 'educacao'
      return 'educacao'
    }

    const normalizeNetworks = (raw) => {
      let list = raw
      if (typeof list === 'string') {
        try {
          list = JSON.parse(list)
        } catch (_) {
          list = list.split(',').map((s) => s.trim())
        }
      }
      if (!Array.isArray(list)) return []
      const seen = {}
      const out = []
      for (const item of list) {
        const v = (item || '').toString().toLowerCase().trim()
        let net = ''
        if (v.includes('insta')) net = 'instagram'
        else if (v.includes('face')) net = 'facebook'
        else if (v.includes('linked')) net = 'linkedin'
        else if (v.includes('tik')) net = 'tiktok'
        else if (v.includes('you') || v.includes('tube')) net = 'youtube'
        else if (v === 'x' || v.includes('twitter')) net = 'x'
        if (net && !seen[net]) {
          seen[net] = true
          out.push(net)
        }
      }
      return out
    }

    // Extrai o array de ideias da resposta (JSON possivelmente cercado de
    // texto ou cercas de código ```json ... ```).
    const extractIdeas = (content) => {
      if (!content) return []
      let text = String(content).trim()
      const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (fence) text = fence[1].trim()
      const start = text.indexOf('[')
      const end = text.lastIndexOf(']')
      if (start === -1 || end === -1 || end <= start) return []
      try {
        const parsed = JSON.parse(text.slice(start, end + 1))
        return Array.isArray(parsed) ? parsed : []
      } catch (_) {
        return []
      }
    }

    // Converte um item cru do agente num registro salvable (ou null).
    const toIdeaRecord = (item, index) => {
      if (!item || typeof item !== 'object') return null
      const title = (item.tema || item.title || item.titulo || '').toString().trim()
      if (!title) return null
      let day = 0
      const rawDay =
        typeof item.dia_sugerido === 'number'
          ? item.dia_sugerido
          : typeof item.suggested_day === 'number'
            ? item.suggested_day
            : 0
      if (rawDay >= 1 && rawDay <= 31) day = Math.floor(rawDay)
      return {
        title: title.slice(0, 200),
        hook: (item.gancho || item.hook || '').toString().trim().slice(0, 500),
        caption: (item.legenda || item.caption || item.texto || '')
          .toString()
          .trim()
          .slice(0, 4000),
        cta: (item.cta || '').toString().trim().slice(0, 500),
        format: normalizeFormat(item.formato || item.format),
        networks: normalizeNetworks(item.redes || item.networks || item.rede),
        content_pillar: normalizePillar(item.pilar || item.content_pillar || item.pilar_conteudo),
        product: (item.produto || item.product || '').toString().trim().slice(0, 120),
        suggested_day: day,
        idea_order: index,
      }
    }

    // ---- validação do mês de referência ('YYYY-MM') ----
    const body = e.requestInfo().body || {}
    let month = (body.reference_month || '').toString().trim()
    if (!/^\d{4}-\d{2}$/.test(month)) {
      const now = new Date()
      month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')
    }
    const parts = month.split('-')
    const monthLabel = parts[1] + '/' + parts[0]
    const isDecember = monthLabel === '12/2026'

    // ---- ideias já existentes do usuário no mês (dedupe por título) ----
    let existingTitles = {}
    let activeCount = 0
    try {
      const existing = $app.findRecordsByFilter(
        'post_ideas',
        'user_id = "' + userId + '" && reference_month = "' + month + '"',
        '',
        250,
        0,
      )
      for (const r of existing) {
        existingTitles[r.getString('title').toLowerCase()] = true
        if (r.getString('status') !== 'descartada') activeCount++
      }
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao consultar ideias existentes' })
    }

    const collection = $app.findCollectionByNameOrId('post_ideas')
    const remaining = 30 - activeCount

    if (remaining <= 0) {
      return e.json(200, {
        month: month,
        created: 0,
        attempts: 1,
        remaining_after: remaining,
        done: true,
        total_after: activeCount,
        message:
          'O mês ' +
          monthLabel +
          ' já tem ' +
          activeCount +
          ' ideias ativas (mínimo de 30 atingido). Regenerar não apaga as aprovadas/agendadas.',
      })
    }

    // ---- um lote por chamada (máx. 6 ideias — dentro do deadline de 30s) ----
    const chunkSize = Math.min(remaining, 6)
    const knownTitles = Object.keys(existingTitles)
    const ask =
      'Gere um LOTE COMPLEMENTAR de ' +
      chunkSize +
      ' ideias de post NOVAS para o mês ' +
      monthLabel +
      ' da Maestria Conjugal' +
      (knownTitles.length
        ? ' — NÃO repita nenhum destes temas já existentes: ' +
          knownTitles.slice(0, 60).join('; ')
        : '') +
      '. ' +
      'Responda EXCLUSIVAMENTE com um array JSON válido (sem texto antes ou depois), cada item com as chaves: ' +
      'tema (título curto do post), ' +
      'gancho (primeira frase magnética e ÉTICA que prende a atenção sem prometer salvar casamentos), ' +
      'legenda (texto completo pronto para colar, 3 a 6 parágrafos curtos, português do Brasil, tom próximo e cristão, ' +
      'falando com o ICP: casais cristãos com conflitos recorrentes), ' +
      'cta (chamada para ação coerente com a etapa da escada), ' +
      'formato (um de: reels, carrossel, story, live, youtube, tiktok, post), ' +
      'redes (array de: instagram, facebook, linkedin, tiktok, youtube, x), ' +
      'pilar (um de: autoridade, conexao, conversao, prova_social, educacao), ' +
      'produto (produto da escada relacionado: Desafio 33D R$ 49,90; Curso MAPA R$ 197; Jornada Maestria Conjugal R$ 497; ' +
      'Mentoria Maestria Conjugal; ou "nenhum" para conteúdo puro), ' +
      'dia_sugerido (número 1 a 31). ' +
      (isDecember
        ? 'DEZEMBRO/2026: cite os marcos reais do calendário — evento Raio-X Conjugal em 10/12/2026 às 20h e início da Jornada em 21/12/2026 — em pelo menos 6 ideias do lote. '
        : '') +
      'CONTEXTO OBRIGATÓRIO: ICP = casais cristãos com conflitos recorrentes; método MAPA (Mapeamento, Alinhamento, ' +
      'Plano de Ação, Acompanhamento); escada de produtos acima; baseline: Instagram 256 seguidores, YouTube 199, TikTok 1.229. ' +
      'REGRAS ÉTICAS INEGOCIÁVEIS: nunca prometer salvar casamentos nem garantir reconciliação; nunca usar medo, culpa ' +
      'ou sofrimento para vender; conteúdo educacional não substitui terapia (recomende ajuda profissional quando o tema ' +
      'envolver crise grave); proteja casos reais (nada identificável); sem manipulação religiosa. Ganchos magnéticos MAS éticos. ' +
      'Varie formatos e pilares ao longo do lote: distribua entre os 5 pilares e use ao menos 2 formatos diferentes.'

    let result
    try {
      result = $ai.agent('estrategista-growth').chat({
        user_id: userId,
        message: ask,
      })
    } catch (err) {
      return e.json(502, {
        error:
          'Falha ao chamar a Estrategista IA: ' + (err.message || 'erro desconhecido'),
      })
    }

    const ideas = extractIdeas(result && result.content)
    if (!ideas.length) {
      return e.json(502, {
        error:
          'A Estrategista IA não devolveu um array JSON válido. Tente novamente em instantes.',
      })
    }

    let created = 0
    const savedTitles = []
    const MAX_SAVE = 30
    for (let i = 0; i < ideas.length && created < chunkSize && savedTitles.length < MAX_SAVE; i++) {
      const rec = toIdeaRecord(ideas[i], i)
      if (!rec) continue
      const key = rec.title.toLowerCase()
      if (existingTitles[key]) continue
      existingTitles[key] = true

      const record = new Record(collection)
      record.set('user_id', userId)
      record.set('reference_month', month)
      record.set('title', rec.title)
      record.set('hook', rec.hook)
      record.set('caption', rec.caption)
      record.set('cta', rec.cta)
      record.set('format', rec.format)
      record.set('networks', JSON.stringify(rec.networks))
      record.set('content_pillar', rec.content_pillar)
      record.set('product', rec.product)
      record.set('status', 'sugerida')
      record.set('suggested_day', rec.suggested_day)
      record.set('idea_order', rec.idea_order)
      try {
        $app.save(record)
        created++
        savedTitles.push(rec.title)
      } catch (err) {
        // Título repetido dentro do próprio lote (índice único): ignora.
      }
    }

    const remainingAfter = 30 - (activeCount + created)

    return e.json(200, {
      month: month,
      created: created,
      attempts: 1,
      remaining_after: remainingAfter,
      done: remainingAfter <= 0,
      total_after: activeCount + created,
      warning:
        remainingAfter > 0
          ? 'Faltam ' +
            remainingAfter +
            ' ideia(s) para o mínimo de 30. Chame de novo para gerar mais um lote.'
          : '',
      sample_titles: savedTitles.slice(0, 5),
    })
  },
  $apis.requireAuth(),
)
// TEMPORÁRIO (selftest desta run): MESMA lógica do handler acima, mas via GET
// sem auth e com userId fixo + month/count por query — necessário porque a
// ferramenta de teste só faz GET. O comportamento é idêntico ao do POST real
// (lote de até `count` ideias, dedupe, regra dos 30). SERÁ REMOVIDO antes do
// commit.
routerAdd(
  'GET',
  '/backend/v1/post-ideas/selftest-generate',
  (e) => {
    const userId = '8mw5sqlcby96990'

    const normalizeFormat = (raw) => {
      const v = (raw || '').toString().toLowerCase().trim()
      if (v.includes('carrossel') || v.includes('carousel')) return 'carrossel'
      if (v.includes('story')) return 'story'
      if (v.includes('live')) return 'live'
      if (v.includes('youtube') || v.includes('vídeo longo') || v.includes('video longo'))
        return 'youtube'
      if (v.includes('tiktok')) return 'tiktok'
      if (v.includes('reel') || v.includes('curto')) return 'reels'
      return 'post'
    }

    const normalizePillar = (raw) => {
      const v = (raw || '').toString().toLowerCase().trim()
      if (v.includes('autoridade')) return 'autoridade'
      if (v.includes('conex') || v.includes('relacionamento')) return 'conexao'
      if (v.includes('convers') || v.includes('venda') || v.includes('oferta')) return 'conversao'
      if (v.includes('prova') || v.includes('case') || v.includes('depoimento'))
        return 'prova_social'
      if (v.includes('educac') || v.includes('ensino') || v.includes('dúvida')) return 'educacao'
      return 'educacao'
    }

    const normalizeNetworks = (raw) => {
      let list = raw
      if (typeof list === 'string') {
        try {
          list = JSON.parse(list)
        } catch (_) {
          list = list.split(',').map((s) => s.trim())
        }
      }
      if (!Array.isArray(list)) return []
      const seen = {}
      const out = []
      for (const item of list) {
        const v = (item || '').toString().toLowerCase().trim()
        let net = ''
        if (v.includes('insta')) net = 'instagram'
        else if (v.includes('face')) net = 'facebook'
        else if (v.includes('linked')) net = 'linkedin'
        else if (v.includes('tik')) net = 'tiktok'
        else if (v.includes('you') || v.includes('tube')) net = 'youtube'
        else if (v === 'x' || v.includes('twitter')) net = 'x'
        if (net && !seen[net]) {
          seen[net] = true
          out.push(net)
        }
      }
      return out
    }

    const extractIdeas = (content) => {
      if (!content) return []
      let text = String(content).trim()
      const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (fence) text = fence[1].trim()
      const start = text.indexOf('[')
      const end = text.lastIndexOf(']')
      if (start === -1 || end === -1 || end <= start) return []
      try {
        const parsed = JSON.parse(text.slice(start, end + 1))
        return Array.isArray(parsed) ? parsed : []
      } catch (_) {
        return []
      }
    }

    const toIdeaRecord = (item, index) => {
      if (!item || typeof item !== 'object') return null
      const title = (item.tema || item.title || item.titulo || '').toString().trim()
      if (!title) return null
      let day = 0
      const rawDay =
        typeof item.dia_sugerido === 'number'
          ? item.dia_sugerido
          : typeof item.suggested_day === 'number'
            ? item.suggested_day
            : 0
      if (rawDay >= 1 && rawDay <= 31) day = Math.floor(rawDay)
      return {
        title: title.slice(0, 200),
        hook: (item.gancho || item.hook || '').toString().trim().slice(0, 500),
        caption: (item.legenda || item.caption || item.texto || '')
          .toString()
          .trim()
          .slice(0, 4000),
        cta: (item.cta || '').toString().trim().slice(0, 500),
        format: normalizeFormat(item.formato || item.format),
        networks: normalizeNetworks(item.redes || item.networks || item.rede),
        content_pillar: normalizePillar(item.pilar || item.content_pillar || item.pilar_conteudo),
        product: (item.produto || item.product || '').toString().trim().slice(0, 120),
        suggested_day: day,
        idea_order: index,
      }
    }

    const q = e.requestInfo().query || {}
    let month = (q.month || '').toString().trim()
    if (!/^\d{4}-\d{2}$/.test(month)) {
      const now = new Date()
      month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')
    }
    const asked = parseInt(q.count || '6', 10) || 6
    const parts = month.split('-')
    const monthLabel = parts[1] + '/' + parts[0]
    const isDecember = monthLabel === '12/2026'

    let existingTitles = {}
    let activeCount = 0
    try {
      const existing = $app.findRecordsByFilter(
        'post_ideas',
        'user_id = "' + userId + '" && reference_month = "' + month + '"',
        '',
        250,
        0,
      )
      for (const r of existing) {
        existingTitles[r.getString('title').toLowerCase()] = true
        if (r.getString('status') !== 'descartada') activeCount++
      }
    } catch (err) {
      return e.json(500, { error: err.message || 'Erro ao consultar ideias existentes' })
    }

    const collection = $app.findCollectionByNameOrId('post_ideas')
    const remaining = 30 - activeCount

    if (remaining <= 0) {
      return e.json(200, {
        month: month,
        created: 0,
        done: true,
        total_after: activeCount,
        message: 'Mínimo de 30 já atingido (' + activeCount + ' ideias ativas).',
      })
    }

    const chunkSize = Math.min(remaining, asked)
    const knownTitles = Object.keys(existingTitles)
    const ask =
      'Gere um LOTE COMPLEMENTAR de ' +
      chunkSize +
      ' ideias de post NOVAS para o mês ' +
      monthLabel +
      ' da Maestria Conjugal' +
      (knownTitles.length
        ? ' — NÃO repita nenhum destes temas já existentes: ' +
          knownTitles.slice(0, 60).join('; ')
        : '') +
      '. ' +
      'Responda EXCLUSIVAMENTE com um array JSON válido (sem texto antes ou depois), cada item com as chaves: ' +
      'tema (título curto do post), ' +
      'gancho (primeira frase magnética e ÉTICA que prende a atenção sem prometer salvar casamentos), ' +
      'legenda (texto completo pronto para colar, 3 a 6 parágrafos curtos, português do Brasil, tom próximo e cristão, ' +
      'falando com o ICP: casais cristãos com conflitos recorrentes), ' +
      'cta (chamada para ação coerente com a etapa da escada), ' +
      'formato (um de: reels, carrossel, story, live, youtube, tiktok, post), ' +
      'redes (array de: instagram, facebook, linkedin, tiktok, youtube, x), ' +
      'pilar (um de: autoridade, conexao, conversao, prova_social, educacao), ' +
      'produto (produto da escada relacionado: Desafio 33D R$ 49,90; Curso MAPA R$ 197; Jornada Maestria Conjugal R$ 497; ' +
      'Mentoria Maestria Conjugal; ou "nenhum" para conteúdo puro), ' +
      'dia_sugerido (número 1 a 31). ' +
      (isDecember
        ? 'DEZEMBRO/2026: cite os marcos reais do calendário — evento Raio-X Conjugal em 10/12/2026 às 20h e início da Jornada em 21/12/2026 — em pelo menos 6 ideias do lote. '
        : '') +
      'CONTEXTO OBRIGATÓRIO: ICP = casais cristãos com conflitos recorrentes; método MAPA (Mapeamento, Alinhamento, ' +
      'Plano de Ação, Acompanhamento); escada de produtos acima; baseline: Instagram 256 seguidores, YouTube 199, TikTok 1.229. ' +
      'REGRAS ÉTICAS INEGOCIÁVEIS: nunca prometer salvar casamentos nem garantir reconciliação; nunca usar medo, culpa ' +
      'ou sofrimento para vender; conteúdo educacional não substitui terapia (recomende ajuda profissional quando o tema ' +
      'envolver crise grave); proteja casos reais (nada identificável); sem manipulação religiosa. Ganchos magnéticos MAS éticos. ' +
      'Varie formatos e pilares ao longo do lote: distribua entre os 5 pilares e use ao menos 2 formatos diferentes.'

    let result
    try {
      result = $ai.agent('estrategista-growth').chat({
        user_id: userId,
        message: ask,
      })
    } catch (err) {
      return e.json(502, {
        error: 'Falha ao chamar a Estrategista IA: ' + (err.message || 'erro desconhecido'),
      })
    }

    const ideas = extractIdeas(result && result.content)
    if (!ideas.length) {
      return e.json(502, {
        error: 'A Estrategista IA não devolveu um array JSON válido.',
      })
    }

    let created = 0
    const savedTitles = []
    for (let i = 0; i < ideas.length && created < chunkSize; i++) {
      const rec = toIdeaRecord(ideas[i], i)
      if (!rec) continue
      const key = rec.title.toLowerCase()
      if (existingTitles[key]) continue
      existingTitles[key] = true

      const record = new Record(collection)
      record.set('user_id', userId)
      record.set('reference_month', month)
      record.set('title', rec.title)
      record.set('hook', rec.hook)
      record.set('caption', rec.caption)
      record.set('cta', rec.cta)
      record.set('format', rec.format)
      record.set('networks', JSON.stringify(rec.networks))
      record.set('content_pillar', rec.content_pillar)
      record.set('product', rec.product)
      record.set('status', 'sugerida')
      record.set('suggested_day', rec.suggested_day)
      record.set('idea_order', rec.idea_order)
      try {
        $app.save(record)
        created++
        savedTitles.push(rec.title)
      } catch (err) {}
    }

    const remainingAfter = 30 - (activeCount + created)

    return e.json(200, {
      month: month,
      created: created,
      done: remainingAfter <= 0,
      total_after: activeCount + created,
      warning: remainingAfter > 0 ? 'Faltam ' + remainingAfter + ' ideia(s) para 30.' : '',
      sample_titles: savedTitles.slice(0, 5),
    })
  },
)
