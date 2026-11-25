import { useCallback, useEffect, useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  Eye,
  Globe,
  AlertTriangle,
} from 'lucide-react'

import { SocialConnectionRow } from '@/components/skip/SocialConnectionRow'
import type { ConnectorStatus } from '@/lib/skipConnectors'
import { getGaOverview, type GaOverview, type GaPropertyReport } from '@/services/googleAnalytics'

const fmt = (n: number) => n.toLocaleString('pt-BR')

const fmtSecs = (n: number) => {
  const total = Math.round(n)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

const fmtPct = (fraction: number) => `${(fraction * 100).toFixed(1).replace('.', ',')}%`

const diffPct = (current: number, previous: number): number | null => {
  if (previous <= 0) return null
  return ((current - previous) / previous) * 100
}

const DeltaBadge = ({ value }: { value: number | null }) => {
  if (value === null) return null
  const up = value > 0.5
  const down = value < -0.5
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus
  const color = up ? 'text-emerald-400' : down ? 'text-red-400' : 'text-slate-400'
  return (
    <span className={`text-[11px] font-semibold flex items-center ${color}`}>
      <Icon className="w-3 h-3 mr-0.5" />
      {value > 0 ? '+' : ''}
      {value.toFixed(0)}% vs. per. ant.
    </span>
  )
}

// Uma propriedade GA4: KPIs, páginas mais visitadas e fontes de tráfego.
const PropertyCard = ({ report }: { report: GaPropertyReport }) => {
  const { totals, previousTotals, topPages, sources } = report
  const hasData = totals.totalUsers > 0 || totals.screenPageViews > 0

  return (
    <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-sm font-bold text-white truncate">{report.property.displayName}</p>
        <span className="text-[10px] px-1.5 py-0.5 rounded-full border font-semibold bg-orange-500/15 text-orange-300 border-orange-500/30">
          Google Analytics
        </span>
      </div>

      {!hasData ? (
        <p className="text-xs text-slate-500 py-2">
          Nenhum dado nos últimos 30 dias para esta propriedade (sem acessos ou sem tracking
          instalado).
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 flex items-center gap-1">
                <Users className="w-3 h-3" /> Usuários
              </span>
              <p className="text-lg font-extrabold text-white">{fmt(totals.totalUsers)}</p>
              <DeltaBadge value={diffPct(totals.totalUsers, previousTotals.totalUsers)} />
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 flex items-center gap-1">
                <Users className="w-3 h-3" /> Ativos (u. ativos)
              </span>
              <p className="text-lg font-extrabold text-white">{fmt(totals.activeUsers)}</p>
              <DeltaBadge value={diffPct(totals.activeUsers, previousTotals.activeUsers)} />
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 flex items-center gap-1">
                <Globe className="w-3 h-3" /> Sessões
              </span>
              <p className="text-lg font-extrabold text-white">{fmt(totals.sessions)}</p>
              <DeltaBadge value={diffPct(totals.sessions, previousTotals.sessions)} />
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] text-slate-500 flex items-center gap-1">
                <Eye className="w-3 h-3" /> Páginas vistas
              </span>
              <p className="text-lg font-extrabold text-white">{fmt(totals.screenPageViews)}</p>
              <DeltaBadge value={diffPct(totals.screenPageViews, previousTotals.screenPageViews)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex items-baseline justify-between">
              <span className="text-slate-500">Duração média</span>
              <span className="font-bold text-cyan-300">{fmtSecs(totals.sessionDuration)}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 flex items-baseline justify-between">
              <span className="text-slate-500">Rejeição</span>
              <span className="font-bold text-cyan-300">{fmtPct(totals.bounceRate)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                Páginas mais visitadas
              </p>
              {topPages.length === 0 ? (
                <p className="text-[11px] text-slate-500">Sem dados de páginas no período.</p>
              ) : (
                topPages.map((p) => (
                  <div key={p.path} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-300 truncate font-mono">{p.path}</span>
                    <span className="font-bold text-slate-200 shrink-0">{fmt(p.views)}</span>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                Fontes de tráfego
              </p>
              {sources.length === 0 ? (
                <p className="text-[11px] text-slate-500">Sem dados de origem no período.</p>
              ) : (
                sources.map((s) => (
                  <div key={s.source} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-300 truncate">{s.source}</span>
                      <span className="font-bold text-slate-200 shrink-0">{fmt(s.users)}</span>
                    </div>
                    <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-orange-400"
                        style={{
                          width: `${Math.max(2, (s.users / (sources[0]?.users || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function GaSection() {
  const [status, setStatus] = useState<ConnectorStatus | null>(null)
  const [overview, setOverview] = useState<GaOverview | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadMetrics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getGaOverview()
      setOverview(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro ao ler o Google Analytics.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Carrega as métricas assim que a conexão passa a existir (primeiro load e
  // volta da janela de consentimento, que dispara um focus no window).
  useEffect(() => {
    if (status !== 'connected' && status !== 'expired') return
    loadMetrics()
  }, [status, loadMetrics])

  const clearData = () => {
    setOverview(null)
    setError(null)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-orange-400" />
          Google Analytics
        </h2>
        <span className="text-xs text-slate-500">Últimos 30 dias</span>
      </div>
      <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
        Conecte a SUA conta do Google Analytics para trazer métricas reais (usuários, sessões,
        páginas e fontes de tráfego) das suas propriedades direto para os relatórios — como fonte
        separada das métricas manuais das redes sociais.
      </p>

      <SocialConnectionRow
        toolkit="google_analytics"
        name="Google Analytics"
        hint="Lê suas propriedades GA4 (Curso MAPA, Jornada da Metamorfose, iscas digitais…)"
        icon={<BarChart3 className="w-4 h-4 text-orange-400" />}
        status={status}
        onStatus={(toolkit, s) => {
          setStatus(s)
          if (s === 'not_connected') clearData()
        }}
      />

      {status === 'expired' && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Sua conexão com o Google Analytics expirou. Clique em Reconectar para renovar o acesso e
          recarregar as métricas.
        </div>
      )}

      {status === 'connected' && loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-live="polite">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-3 animate-pulse"
            >
              <div className="h-3.5 w-40 rounded bg-slate-800" />
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((j) => (
                  <div
                    key={j}
                    className="h-14 rounded-lg bg-slate-900/80 border border-slate-800"
                  />
                ))}
              </div>
              <div className="h-3 w-full rounded bg-slate-900/80" />
              <div className="h-3 w-2/3 rounded bg-slate-900/60" />
            </div>
          ))}
          <p className="sr-only">Carregando métricas do Google Analytics…</p>
        </div>
      )}

      {status === 'connected' && !loading && error && (
        <div
          role="alert"
          className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-300"
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Não foi possível ler suas métricas.</p>
            <p className="text-red-200/80">{error}</p>
          </div>
        </div>
      )}

      {status === 'connected' &&
        !loading &&
        !error &&
        overview &&
        (overview.properties.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 rounded-xl bg-slate-950/40 border border-slate-800/60">
            Nenhuma propriedade do Google Analytics encontrada na sua conta. Confira se você tem
            acesso às propriedades (ex: Curso MAPA, Jornada da Metamorfose) e reconecte.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {overview.properties.map((r) => (
              <PropertyCard key={r.property.id} report={r} />
            ))}
          </div>
        ))}
    </div>
  )
}
