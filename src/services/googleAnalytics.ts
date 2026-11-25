// Google Analytics do próprio usuário (app connectors, toolkit google_analytics).
// Lê propriedades GA4 e métricas reais dos últimos 30 dias, via execute().
import { execute, listConnectors, type ConnectorStatus } from '@/lib/skipConnectors'

export interface GaProperty {
  id: string // "properties/123456"
  displayName: string
}

export interface GaTotals {
  activeUsers: number
  totalUsers: number
  sessions: number
  screenPageViews: number
  sessionDuration: number // segundos médios
  bounceRate: number // fração (0..1)
}

export interface GaTopPage {
  path: string
  views: number
}

export interface GaTrafficSource {
  source: string
  users: number
}

export interface GaPropertyReport {
  property: GaProperty
  totals: GaTotals
  previousTotals: GaTotals
  topPages: GaTopPage[]
  sources: GaTrafficSource[]
}

export interface GaOverview {
  properties: GaPropertyReport[]
}

export interface GaConnection {
  status: ConnectorStatus
}

// ── parsing defensivo (a resposta do provedor é `unknown`) ──────────────────

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const num = (v: unknown): number => {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const parsed = Number(v)
    if (Number.isFinite(parsed)) return parsed
  }
  return 0
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

// A resposta do connector vem embrulhada ({ data: …, successful, error }) ou
// já solta; aceita os dois formatos.
const unwrapData = (result: { successful: boolean; data: unknown; error: string | null }) => {
  if (!result.successful) {
    throw new Error(result.error || 'O Google Analytics respondeu com erro.')
  }
  return isRecord(result.data) && isRecord((result.data as Record<string, unknown>).data)
    ? ((result.data as Record<string, unknown>).data as unknown)
    : result.data
}

// Uma linha de relatório GA4: { dimensionValues: [{value}], metricValues: [{value}] }
interface GaRow {
  dimensions: string[]
  metrics: number[]
}

const toRow = (raw: unknown): GaRow | null => {
  if (!isRecord(raw)) return null
  const dimensions = Array.isArray(raw.dimensionValues)
    ? raw.dimensionValues.map((d) => str(isRecord(d) ? d.value : undefined))
    : []
  const metrics = Array.isArray(raw.metricValues)
    ? raw.metricValues.map((m) => num(isRecord(m) ? m.value : undefined))
    : []
  return { dimensions, metrics }
}

const toRows = (report: unknown): GaRow[] => {
  if (!isRecord(report) || !Array.isArray(report.rows)) return []
  return report.rows.map(toRow).filter((r): r is GaRow => r !== null)
}

const totalsFromRow = (row: GaRow | undefined): GaTotals => {
  const m = row?.metrics ?? []
  return {
    activeUsers: num(m[0]),
    totalUsers: num(m[1]),
    sessions: num(m[2]),
    screenPageViews: num(m[3]),
    sessionDuration: num(m[4]),
    bounceRate: num(m[5]),
  }
}

// Executa um relatório de uma propriedade; falha com mensagem em português.
const runReport = async (propertyId: string, request: Record<string, unknown>) => {
  const result = await execute('GOOGLE_ANALYTICS_RUN_REPORT', {
    property: propertyId,
    ...request,
  })
  return unwrapData(result)
}

// Cartões de KPI: usuários ativos, usuários totais, sessões, páginas vistas,
// duração média e taxa de rejeição — um pedido, mesmo período.
const fetchTotals = async (propertyId: string, dateRange: Record<string, string>) => {
  const report = await runReport(propertyId, {
    dateRanges: [dateRange],
    metrics: [
      { name: 'activeUsers' },
      { name: 'totalUsers' },
      { name: 'sessions' },
      { name: 'screenPageViews' },
      { name: 'averageSessionDuration' },
      { name: 'bounceRate' },
    ],
    limit: 1,
  })
  const rows = toRows(report)
  return totalsFromRow(rows[0])
}

const fetchTopPages = async (propertyId: string, dateRange: Record<string, string>) => {
  const report = await runReport(propertyId, {
    dateRanges: [dateRange],
    dimensions: [{ name: 'pagePath' }],
    metrics: [{ name: 'screenPageViews' }],
    orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
    limit: 5,
  })
  return toRows(report).map((row) => ({
    path: row.dimensions[0] || '(sem caminho)',
    views: num(row.metrics[0]),
  }))
}

const fetchSources = async (propertyId: string, dateRange: Record<string, string>) => {
  const report = await runReport(propertyId, {
    dateRanges: [dateRange],
    dimensions: [{ name: 'sessionSource' }],
    metrics: [{ name: 'activeUsers' }],
    orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }],
    limit: 5,
  })
  return toRows(report)
    .map((row) => ({ source: row.dimensions[0] || '(direto)', users: num(row.metrics[0]) }))
    .filter((s) => s.users > 0)
}

// Propriedades acessíveis pela conta do usuário. A conta esperada (Maestria
// Educação) tem Curso MAPA, Jornada da Metamorfose e iscas digitais — mas o
// código mostra o que existir, sem nomes fixos.
export const listGaProperties = async (): Promise<GaProperty[]> => {
  const result = await execute('GOOGLE_ANALYTICS_LIST_ACCOUNT_SUMMARIES', { pageSize: 200 })
  const data = unwrapData(result)

  const accounts = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.accountSummaries)
      ? data.accountSummaries
      : []

  const properties: GaProperty[] = []
  for (const account of accounts) {
    if (!isRecord(account)) continue
    const summaries = Array.isArray(account.propertySummaries) ? account.propertySummaries : []
    for (const p of summaries) {
      if (!isRecord(p)) continue
      const rawId = str(p.property) || str(p.propertyId)
      if (!rawId) continue
      const id = rawId.startsWith('properties/') ? rawId : `properties/${rawId}`
      properties.push({ id, displayName: str(p.displayName) || 'Propriedade sem nome' })
    }
  }

  // Paginação: se a resposta indica mais páginas, busca a próxima.
  let nextPageToken =
    isRecord(data) && typeof data.nextPageToken === 'string' ? data.nextPageToken : null
  let guard = 0
  while (nextPageToken && guard < 5) {
    guard += 1
    const page = await execute('GOOGLE_ANALYTICS_LIST_ACCOUNT_SUMMARIES', {
      pageSize: 200,
      pageToken: nextPageToken,
    })
    const pageData = unwrapData(page)
    const pageAccounts = Array.isArray(pageData)
      ? pageData
      : isRecord(pageData) && Array.isArray(pageData.accountSummaries)
        ? pageData.accountSummaries
        : []
    for (const account of pageAccounts) {
      if (!isRecord(account)) continue
      const summaries = Array.isArray(account.propertySummaries) ? account.propertySummaries : []
      for (const p of summaries) {
        if (!isRecord(p)) continue
        const rawId = str(p.property) || str(p.propertyId)
        if (!rawId) continue
        const id = rawId.startsWith('properties/') ? rawId : `properties/${rawId}`
        properties.push({ id, displayName: str(p.displayName) || 'Propriedade sem nome' })
      }
    }
    nextPageToken =
      isRecord(pageData) && typeof pageData.nextPageToken === 'string'
        ? pageData.nextPageToken
        : null
  }

  return properties
}

const MAX_PROPERTIES = 5

// Overview completo: até 5 propriedades, últimos 30 dias com comparação
// com os 30 anteriores. Tolerante: propriedade sem dados vem com zeros.
export const getGaOverview = async (
  onProgress?: (done: number, total: number) => void,
): Promise<GaOverview> => {
  const properties = (await listGaProperties()).slice(0, MAX_PROPERTIES)
  const reports: GaPropertyReport[] = []

  for (let i = 0; i < properties.length; i += 1) {
    const property = properties[i]
    const current = { startDate: '30daysAgo', endDate: 'today' }
    const previous = { startDate: '60daysAgo', endDate: '31daysAgo' }
    // Cada leitura é independente: um relatório que falha zera só aquele card.
    const safe = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
      try {
        return await fn()
      } catch {
        return fallback
      }
    }
    const [totals, previousTotals, topPages, sources] = await Promise.all([
      safe(() => fetchTotals(property.id, current), totalsFromRow(undefined)),
      safe(() => fetchTotals(property.id, previous), totalsFromRow(undefined)),
      safe(() => fetchTopPages(property.id, current), [] as GaTopPage[]),
      safe(() => fetchSources(property.id, current), [] as GaTrafficSource[]),
    ])
    reports.push({ property, totals, previousTotals, topPages, sources })
    onProgress?.(i + 1, properties.length)
  }

  return { properties: reports }
}

// ── Dashboard em tempo real (usuários ativos agora, hoje e série diária) ────

// Usuários ativos NESTE momento (relatório realtime do GA Data API,
// janela dos últimos ~30 minutos).
export const getGaRealtimeUsers = async (propertyId: string): Promise<number> => {
  const result = await execute('GOOGLE_ANALYTICS_RUN_REALTIME_REPORT', {
    property: propertyId,
    metrics: [{ name: 'activeUsers' }],
    limit: 1,
  })
  const report = unwrapData(result)
  const rows = toRows(report)
  return rows.length > 0 ? num(rows[0]?.metrics[0]) : 0
}

export interface GaTodaySnapshot {
  activeUsers: number
  sessions: number
}

// Usuários e sessões de HOJE (meia-noite local até agora).
export const getGaToday = async (propertyId: string): Promise<GaTodaySnapshot> => {
  const report = await runReport(propertyId, {
    dateRanges: [{ startDate: 'today', endDate: 'today' }],
    metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
    limit: 1,
  })
  const rows = toRows(report)
  return { activeUsers: num(rows[0]?.metrics[0]), sessions: num(rows[0]?.metrics[1]) }
}

export interface GaDailyPoint {
  date: string // YYYYMMDD (bruto do GA)
  label: string // dd/MM para o eixo
  activeUsers: number
  sessions: number
}

// Série diária dos últimos 14 dias (usuários ativos e sessões por dia).
export const getGaDailySeries = async (propertyId: string): Promise<GaDailyPoint[]> => {
  const report = await runReport(propertyId, {
    dateRanges: [{ startDate: '13daysAgo', endDate: 'today' }],
    dimensions: [{ name: 'date' }],
    metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
    orderBys: [{ dimension: { dimensionName: 'date' } }],
    limit: 31,
  })
  return toRows(report).map((row) => {
    const raw = row.dimensions[0] || ''
    const label = raw.length === 8 ? `${raw.slice(4, 6)}/${raw.slice(6, 8)}` : raw
    return { date: raw, label, activeUsers: num(row.metrics[0]), sessions: num(row.metrics[1]) }
  })
}

// Estado da conexão do toolkit google_analytics para o usuário logado.
export const getGaConnection = async (): Promise<GaConnection> => {
  const all = await listConnectors()
  const found = all.find((c) => c.toolkit === 'google_analytics')
  return { status: found ? found.status : 'not_connected' }
}
