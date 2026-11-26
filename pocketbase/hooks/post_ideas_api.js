// post_ideas_api.js — rotas pb_hooks do recurso "Ideias de Post".
// GERAÇÃO: usa o agente nativo 'estrategista-growth' (migration 0006/0009) e a
// regra dos 30 é imposta SERVER-SIDE (conta só ideias ativas: tudo menos
// 'descartada'), com no máximo 3 tentativas de lote por requisição.
// Regenerar NUNCA apaga ideias aprovadas/agendadas — dedupe por título.
routerAdd('POST', '/backend/v1/post-ideas/generate', (e) => {
  const info = e.requestInfo()
  const auth = info.auth
  if (!auth || !auth.id) {
    return e.json(401, { error: 'Sessão expirada. Entre novamente para gerar ideias.' })
  }
  const userId = auth.id

  const body = info.body || {}
  const monthInput = (body.month || '').toString().trim()
  const askedInput = parseInt(body.count || '10', 10) || 10

  // Valida o mês (YYYY-MM); default = mês corrente do backend.
  let month = monthInput
  if (!/^\d{4}-\d{2}$/.test(month)) {
    const now = new Date()
    month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')
  }
  const parts = month.split('-')
  const monthLabel = parts[1] + '/' + parts[0]

  // Contexto do usuário para o prompt (empresa/ICP), com fallbacks seguros.
  let companyContext = ''
  try {
    const rows = $app.findRecordsByFilter(
      'company_context',
      'user_id = "' + userId + '"',
      '-created',
      1,
      0,
    )
    if (rows.length > 0) {
      const c = rows[0]
      const name = c.getString('company_name') || ''
      const icp = c.getString('icp') || c.getString('target_audience') || ''
      const offer = c.getString('main_offer') || c.getString('offer') || ''
      if (name || icp || offer) {
        companyContext =
          ' Contexto do negócio: ' +
          [name ? 'empresa ' + name : '', icp ? 'ICP: ' + icp : '', offer ? 'oferta: ' + offer : '']
            .filter(Boolean)
            .join('; ') +
          '.'
      }
    }
  } catch (_) {
    // Coleção pode não ter esses campos — segue sem contexto.
  }

  // Dedupe: temas já existentes no mês (qualquer status ativo).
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
    return e.json(500, { error: 'Erro ao consultar ideias existentes: ' + (err.message || '') })
  }

  const collection = $app.findCollectionByNameOrId('post_ideas')
  const remaining = 30 - activeCount

  if (remaining <= 0) {
    return e.json(200, {
      month,
      created: 0,
      attempts: 0,
      total_after: activeCount,
      done: true,
      message: 'Mínimo de 30 ideias ativas já atingido (' + activeCount + ').',
    })
  }

  const askFor = (count, knownTitles, attemptNo) => {
    return (
      'Gere um LOTE de ' +
      count +
      ' ideias de post NOVAS para o mês ' +
      monthLabel +
      (attemptNo > 1 ? ' (tentativa ' + attemptNo + ' — evite repetir temas anteriores)' : '') +
      (knownTitles.length
        ? ' — NÃO repita nenhum destes temas já existentes: ' + knownTitles.slice(0, 60).join('; ')
        : '') +
      '.' +
      companyContext +
      ' Responda EXCLUSIVAMENTE com um array JSON válido (sem texto antes ou depois), cada item com as chaves: ' +
      'tema (título curto do post), ' +
      'gancho (primeira frase magnética e ÉTICA que prende a atenção), ' +
      'legenda (texto completo pronto para colar, 3 a 6 parágrafos curtos, português do Brasil), ' +
      'cta (chamada para ação coerente com a etapa da escada), ' +
      'formato (um de: reels, carrossel, story, live, youtube, tiktok, post), ' +
      'redes (array de: instagram, facebook, linkedin, tiktok, youtube, x), ' +
      'pilar (um de: autoridade, conexao, conversao, prova_social, educacao), ' +
      'produto (produto da escada relacionado, ou "nenhum" para conteúdo puro), ' +
      'dia_sugerido (número 1 a 31). ' +
      'REGRAS ÉTICAS INEGOCIÁVEIS: nunca prometer resultados garantidos; nunca usar medo, culpa ou sofrimento para vender; ' +
      'conteúdo educacional não substitui ajuda profissional quando o tema envolver crise grave; proteja casos reais ' +
      '(nada identificável). Ganchos magnéticos MAS éticos. ' +
      'Varie formatos e pilares ao longo do lote: distribua entre os 5 pilares e use ao menos 2 formatos diferentes.'
    )
  }

  // Normalização tolerante (o agente pode variar nomes de campos).
  const pick = (obj, keys) => {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k]
    }
    return ''
  }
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
    if (v.includes('prova') || v.includes('case') || v.includes('depoimento')) return 'prova_social'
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
    const title = (pick(item, ['tema', 'title', 'titulo']) || '').toString().trim()
    if (!title) return null
    let day = 0
    const rawDay = typeof item.dia_sugerido === 'number' ? item.dia_sugerido : 0
    if (rawDay >= 1 && rawDay <= 31) day = Math.floor(rawDay)
    return {
      title: title.slice(0, 200),
      hook: (pick(item, ['gancho', 'hook']) || '').toString().trim().slice(0, 500),
      caption: (pick(item, ['legenda', 'caption', 'texto']) || '').toString().trim().slice(0, 4000),
      cta: (item.cta || '').toString().trim().slice(0, 500),
      format: normalizeFormat(pick(item, ['formato', 'format'])),
      networks: normalizeNetworks(pick(item, ['redes', 'networks', 'rede'])),
      content_pillar: normalizePillar(pick(item, ['pilar', 'content_pillar', 'pilar_conteudo'])),
      product: (pick(item, ['produto', 'product']) || '').toString().trim().slice(0, 120),
      suggested_day: day,
      idea_order: index,
    }
  }

  // Máximo 3 tentativas de lote para chegar ao mínimo de 30.
  const MAX_ATTEMPTS = 3
  let created = 0
  const savedTitles = []
  let attempt = 0

  while (created < remaining && attempt < MAX_ATTEMPTS) {
    attempt++
    const chunkSize = Math.min(10, remaining - created)
    const knownTitles = Object.keys(existingTitles)

    let result
    try {
      result = $ai.agent('estrategista-growth').chat({
        user_id: userId,
        message: askFor(chunkSize, knownTitles, attempt),
      })
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) {
        return e.json(502, {
          error: 'Falha ao chamar a Estrategista IA: ' + (err.message || 'erro desconhecido'),
        })
      }
      continue
    }

    const ideas = extractIdeas(result && result.content)
    if (!ideas.length) continue

    for (let i = 0; i < ideas.length && created < remaining; i++) {
      const rec = toIdeaRecord(ideas[i], created)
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
      } catch (_) {}
    }
  }

  const totalAfter = activeCount + created
  const remainingAfter = Math.max(0, 30 - totalAfter)

  return e.json(200, {
    month,
    created,
    attempts: attempt,
    total_after: totalAfter,
    done: remainingAfter <= 0,
    warning: remainingAfter > 0 ? 'Faltam ' + remainingAfter + ' ideia(s) para 30.' : '',
    sample_titles: savedTitles.slice(0, 5),
  })
})

// UPDATE parcial de uma ideia (status, notas de uso).
routerAdd('PATCH', '/backend/v1/post-ideas/{id}', (e) => {
  const auth = e.requestInfo().auth
  if (!auth || !auth.id) return e.json(401, { error: 'Sessão expirada.' })

  const id = e.request.pathValue('id')
  let rec
  try {
    rec = $app.findRecordById('post_ideas', id)
  } catch (_) {
    return e.json(404, { error: 'Ideia não encontrada.' })
  }
  if (rec.getString('user_id') !== auth.id) {
    return e.json(403, { error: 'Sem permissão sobre esta ideia.' })
  }

  const body = e.requestInfo().body || {}
  if (typeof body.status === 'string' && body.status) rec.set('status', body.status)
  if (typeof body.used_in_publication === 'string')
    rec.set('used_in_publication', body.used_in_publication)
  if (typeof body.notes === 'string') rec.set('notes', body.notes)

  try {
    $app.save(rec)
  } catch (err) {
    return e.json(400, { error: 'Não foi possível salvar: ' + (err.message || 'erro') })
  }
  return e.json(200, { id: rec.id, status: rec.getString('status') })
})

// LISTAGEM por mês (usada como fallback quando o filtro client-side falha).
routerAdd('GET', '/backend/v1/post-ideas', (e) => {
  const auth = e.requestInfo().auth
  if (!auth || !auth.id) return e.json(401, { error: 'Sessão expirada.' })

  const q = e.requestInfo().query || {}
  let month = (q.month || '').toString().trim()
  if (!/^\d{4}-\d{2}$/.test(month)) {
    const now = new Date()
    month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0')
  }
  const rows = $app.findRecordsByFilter(
    'post_ideas',
    'user_id = "' + auth.id + '" && reference_month = "' + month + '"',
    'idea_order, created',
    200,
    0,
  )
  const items = rows.map((r) => ({
    id: r.id,
    reference_month: r.getString('reference_month'),
    title: r.getString('title'),
    hook: r.getString('hook'),
    caption: r.getString('caption'),
    cta: r.getString('cta'),
    format: r.getString('format'),
    networks: JSON.parse(r.getString('networks') || '[]'),
    content_pillar: r.getString('content_pillar'),
    product: r.getString('product'),
    status: r.getString('status'),
    suggested_day: r.getInt('suggested_day'),
    idea_order: r.getInt('idea_order'),
    used_in_publication: r.getString('used_in_publication') || '',
    notes: r.getString('notes') || '',
    created: r.getString('created'),
    updated: r.getString('updated'),
  }))
  return e.json(200, { month, items })
})
