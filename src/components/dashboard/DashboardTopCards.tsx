// Cards de topo do Dashboard com auto-refresh: GA em tempo real, estratégias,
// publicações e audiência consolidada — padrão visual tech noturno do app.
// Audiência usa estados REAIS por rede (classifyNetwork) — nunca número inventado.
import type React from 'react'
import { Activity, Layers, Send, Users, RefreshCw, Loader2, Plug } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusPill } from '@/components/StatusPill'
import { NETWORK_LABELS, NETWORK_STYLES } from '@/lib/networks'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import type { AudienceByNetwork, DashboardData } from '@/hooks/useDashboardKpis'
import type { SocialNetwork } from '@/types/growth'

const fmt = (n: number) => n.toLocaleString('pt-BR')

const REFRESH_LABEL = (date: Date | null) =>
  date
    ? `atualizado às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
    : 'carregando…'

const KpiCard = ({
  icon,
  label,
  value,
  sub,
  pill,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  pill?: React.ReactNode
}) => (
  <Card className="bg-slate-900/80 border-slate-800">
    <CardContent className="p-4 space-y-1.5">
      <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
        {icon}
        {label}
      </span>
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <span className="text-2xl font-extrabold text-white">{value}</span>
        {pill}
      </div>
      {sub && <p className="text-[11px] text-slate-500">{sub}</p>}
    </CardContent>
  </Card>
)

// Card do Google Analytics: conectado mostra ativos agora + hoje; desconectado
// mostra a chamada para conectar (o resto do dashboard segue funcionando).
const GaCard = ({ kpis, onConnect }: { kpis: DashboardData['kpis']; onConnect: () => void }) => {
  if (!kpis) return null
  const ga = kpis.ga
  return (
    <Card className="bg-slate-900/80 border-slate-800">
      <CardContent className="p-4 space-y-1.5">
        <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-orange-400" />
          Google Analytics — agora
        </span>
        {ga.status === 'connected' ? (
          <>
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <span className="text-2xl font-extrabold text-white">
                {ga.activeNow > 0 ? fmt(ga.activeNow) : '—'}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full border font-semibold bg-orange-500/15 text-orange-300 border-orange-500/30">
                tempo real
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {ga.propertyCount > 1
                ? `${ga.propertyCount} propriedades GA4 · usando a primeira`
                : 'propriedade principal'}
              {' · '}
              hoje: {fmt(ga.todayUsers)} usuários · {fmt(ga.todaySessions)} sessões
            </p>
          </>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <span className="text-lg font-bold text-slate-300">Conecte sua conta GA</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full border font-semibold bg-slate-700/40 text-slate-400 border-slate-600/40">
                não conectado
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                Usuários ativos em tempo real, hoje e série de 14 dias.
              </p>
              <Button
                size="sm"
                onClick={onConnect}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)]"
              >
                <Plug className="w-3.5 h-3.5 mr-1" />
                Conectar Google Analytics
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

interface TopCardsProps {
  data: DashboardData
  onConnectGa: () => void
}

export function DashboardTopCards({ data, onConnectGa }: TopCardsProps) {
  const { kpis, lastUpdated, refreshing, refresh } = data
  if (!kpis) return null

  return (
    <div className="space-y-3">
      {/* Linha de controle: indicador de atualização + botão manual */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5" aria-live="polite">
          <span
            className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"
            aria-hidden="true"
          />
          {REFRESH_LABEL(lastUpdated)}
          <span className="text-slate-600">· auto a cada 45s</span>
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={refresh}
          disabled={refreshing}
          className="text-slate-400 hover:text-white hover:bg-slate-800 text-xs h-8"
        >
          {refreshing ? (
            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          )}
          Atualizar agora
          <span className="sr-only">Atualizar os números do dashboard</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GaCard kpis={kpis} onConnect={onConnectGa} />
        <KpiCard
          icon={<Layers className="w-3.5 h-3.5 text-cyan-400" />}
          label="Estratégias ativas"
          value={fmt(kpis.strategies.active)}
          sub={`progresso médio: ${kpis.strategies.avgProgress}%`}
        />
        <KpiCard
          icon={<Send className="w-3.5 h-3.5 text-purple-400" />}
          label="Publicações"
          value={fmt(
            kpis.publications.scheduled + kpis.publications.ready + kpis.publications.published,
          )}
          sub={
            <span className="flex flex-wrap items-center gap-1.5">
              <StatusPill status="agendada" />
              <span className="font-bold text-blue-400">{fmt(kpis.publications.scheduled)}</span>
              <StatusPill status="pronta" />
              <span className="font-bold text-emerald-300">{fmt(kpis.publications.ready)}</span>
              <StatusPill status="publicada" />
              <span className="font-bold text-emerald-400">{fmt(kpis.publications.published)}</span>
            </span>
          }
        />
        <KpiCard
          icon={<Users className="w-3.5 h-3.5 text-emerald-400" />}
          label="Audiência consolidada"
          value={fmt(kpis.audience.total)}
          sub={
            kpis.audience.withData > 0 ? (
              <span className="flex flex-wrap items-center gap-1.5">
                {kpis.audience.byNetwork
                  .filter((a) => a.state === 'data' && a.followers !== undefined)
                  .map((a) => {
                    const Icon = NETWORK_ICONS[a.network]
                    return (
                      <span key={a.network} className="inline-flex items-center gap-0.5">
                        {Icon && <Icon className={`w-3 h-3 ${NETWORK_STYLES[a.network].icon}`} />}
                        {fmt(a.followers ?? 0)}
                      </span>
                    )
                  })}
              </span>
            ) : (
              'sincronize uma rede para consolidar'
            )
          }
        />
      </div>
    </div>
  )
}
