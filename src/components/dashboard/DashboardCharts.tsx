// Gráficos do Dashboard: evolução de métricas REAIS das redes (linhas por rede,
// só redes com estado 'data'/'manual') e série diária do Google Analytics (14 dias).
import type React from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'
import { TrendingUp, BarChart3, Plug } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { MetricRecord } from '@/types/growth'
import { NETWORKS, NETWORK_LABELS, NETWORK_STYLES } from '@/lib/networks'
import type { SocialNetwork } from '@/types/growth'
import type { GaDailyPoint } from '@/services/googleAnalytics'
import type { GaConnection } from '@/services/googleAnalytics'

// Cores de linha do gráfico: mesma família da pílula/icon da rede.
const LINE_COLORS: Record<SocialNetwork, string> = {
  instagram: '#ec4899',
  facebook: '#6366f1',
  linkedin: '#3b82f6',
  tiktok: '#22d3ee',
  youtube: '#ef4444',
  x: '#e2e8f0',
}

const ChartCard = ({
  title,
  icon,
  children,
  footer,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
}) => (
  <Card className="bg-slate-900/80 border-slate-800">
    <CardContent className="p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
        {icon}
        {title}
      </h2>
      {children}
      {footer}
    </CardContent>
  </Card>
)

/** Série temporal consolidada: followers/reach/engagement por data e rede. */
export function buildNetworkSeries(metrics: MetricRecord[]) {
  const byDate = new Map<string, Record<string, number | string>>()
  for (const m of metrics) {
    const date = (m.created || '').slice(0, 10)
    if (!date) continue
    const row = byDate.get(date) ?? { date }
    const fKey = `followers_${m.network}`
    const rKey = `reach_${m.network}`
    const eKey = `engagement_${m.network}`
    // Mantém o mais recente por rede/dia (a lista vem ordenada por -created).
    if (row[fKey] === undefined) {
      row[fKey] = m.followers ?? 0
      row[rKey] = m.reach ?? 0
      row[eKey] = m.engagement ?? 0
      byDate.set(date, row)
    }
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, row]) => ({
      ...row,
      label: `${date.slice(8, 10)}/${date.slice(5, 7)}`,
    }))
}

export function DashboardCharts({
  metrics,
  gaDaily,
  gaStatus,
  onConnectGa,
}: {
  metrics: MetricRecord[]
  gaDaily: GaDailyPoint[]
  gaStatus: string | null
  onConnectGa: () => void
}) {
  const series = buildNetworkSeries(metrics)
  const hasNetworkData = series.length > 0
  const gaConnected = gaStatus === 'connected'

  const tooltipStyle = {
    backgroundColor: '#0f172a',
    border: '1px solid #1e293b',
    borderRadius: '0.5rem',
    color: '#e2e8f0',
    fontSize: '12px',
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <ChartCard
        title="Evolução por rede — seguidores"
        icon={<TrendingUp className="w-4 h-4 text-emerald-400" />}
        footer={
          hasNetworkData ? (
            <p className="text-[11px] text-slate-500 mt-2">
              Somente dados reais: sincronizados via API ou lançados manualmente (um ponto por dia
              com registro). Redes sem dados reais não aparecem.
            </p>
          ) : (
            <p className="text-[11px] text-amber-400/80 mt-2">
              Nenhuma métrica real ainda — conecte a rede em Relatórios e use "Sincronizar agora",
              ou lance manualmente.
            </p>
          )
        }
      >
        {hasNetworkData ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} width={48} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {NETWORKS.filter((n) =>
                  series.some((row) => row[`followers_${n}`] !== undefined),
                ).map((net) => (
                  <Line
                    key={net}
                    type="monotone"
                    dataKey={`followers_${net}`}
                    name={NETWORK_LABELS[net]}
                    stroke={LINE_COLORS[net]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-sm text-slate-500 px-4 text-center">
            Nenhuma métrica real ainda — conecte a rede em Relatórios e use "Sincronizar agora", ou
            lance manualmente.
          </div>
        )}
      </ChartCard>

      <ChartCard
        title="Google Analytics — usuários e sessões (14 dias)"
        icon={<BarChart3 className="w-4 h-4 text-orange-400" />}
        footer={
          gaConnected ? (
            <p className="text-[11px] text-slate-500 mt-2">
              Série diária da propriedade principal da conta GA conectada.
            </p>
          ) : (
            <div className="flex items-center justify-between gap-2 mt-2">
              <p className="text-[11px] text-amber-400/80">
                Conecte sua conta do Google Analytics para ver a série de 14 dias.
              </p>
              <Button
                size="sm"
                onClick={onConnectGa}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
              >
                <Plug className="w-3 h-3 mr-1" />
                Conectar
              </Button>
            </div>
          )
        }
      >
        {gaConnected && gaDaily.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={gaDaily} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="gaUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gaSessions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#475569" fontSize={11} />
                <YAxis stroke="#475569" fontSize={11} width={48} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="sessions"
                  name="Sessões"
                  stroke="#22d3ee"
                  fill="url(#gaSessions)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="activeUsers"
                  name="Usuários ativos"
                  stroke="#f97316"
                  fill="url(#gaUsers)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-sm text-slate-500">
            {gaConnected ? 'Sem dados nos últimos 14 dias.' : 'Conta GA não conectada.'}
          </div>
        )}
      </ChartCard>
    </div>
  )
}
