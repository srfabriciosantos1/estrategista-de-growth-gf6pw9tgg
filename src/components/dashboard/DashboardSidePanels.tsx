// Painéis laterais do Dashboard: próximas publicações com contagem regressiva,
// avisos não lidos e alertas derivados dos dados — leitura apenas.
import type React from 'react'
import { useEffect, useState } from 'react'
import {
  CalendarClock,
  Bell,
  ShieldAlert,
  Clock,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Hourglass,
  Users,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { StatusPill } from '@/components/StatusPill'
import { cn } from '@/lib/utils'
import { NETWORKS, NETWORK_LABELS, MANUAL_NETWORKS, NETWORK_STYLES } from '@/lib/networks'
import { Link } from 'react-router-dom'
import { PlugZap } from 'lucide-react'
import type { AudienceByNetwork } from '@/hooks/useDashboardKpis'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import type { DashboardData } from '@/hooks/useDashboardKpis'
import type { PublicationRecord } from '@/types/growth'
import { MediaThumbStrip, MediaBadge } from '@/components/publications/MediaThumbStrip'
import { Download } from 'lucide-react'
import { publicationFileUrl, isSavedVideoFilename } from '@/lib/publicationMedia'

const SideCard = ({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) => (
  <Card className="bg-slate-900/80 border-slate-800">
    <CardContent className="p-4">
      <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
        {icon}
        {title}
      </h2>
      {children}
    </CardContent>
  </Card>
)

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

/** Contagem regressiva viva para a publicação mais próxima (tictac a cada 1s). */
const useNow = (enabled: boolean) => {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [enabled])
  return now
}

const formatCountdown = (ms: number) => {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(totalSec / 86400)
  const h = Math.floor((totalSec % 86400) / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (d > 0) return `${d}d ${h}h ${String(m).padStart(2, '0')}m`
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
  return `${m}m ${String(s).padStart(2, '0')}s`
}

const NetIcons = ({ networks }: { networks: PublicationRecord['networks'] }) => (
  <span className="inline-flex items-center gap-1">
    {networks.map((n) => {
      const Icon = NETWORK_ICONS[n]
      return Icon ? <Icon key={n} className="w-3.5 h-3.5 text-slate-400" /> : null
    })}
  </span>
)

/** Próximas publicações agendadas/prontas, com contagem para a mais próxima. */
export function UpcomingPublications({ publications }: { publications: PublicationRecord[] }) {
  const upcoming = publications
    .filter((p) => p.status === 'agendada' || p.status === 'pronta')
    .slice(0, 5)
  const nearest = upcoming[0]
  const ticking = Boolean(nearest && nearest.status !== 'publicada')
  const now = useNow(ticking)
  const nearestMs = nearest ? new Date(nearest.scheduled_date).getTime() - now : 0

  return (
    <SideCard
      title="Próximas publicações"
      icon={<CalendarClock className="w-4 h-4 text-cyan-400" />}
    >
      {upcoming.length === 0 ? (
        <p className="text-xs text-slate-500">Nenhuma publicação agendada. Agende na Agenda.</p>
      ) : (
        <ul className="space-y-2.5">
          {upcoming.map((p, i) => {
            const media = p.media || []
            const hasVideo = media.some(isSavedVideoFilename)
            const manualNets = p.networks.filter((n) => MANUAL_NETWORKS.includes(n))
            return (
              <li key={p.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <StatusPill status={p.status} />
                    <MediaBadge count={media.length} hasVideo={hasVideo} />
                  </div>
                  {i === 0 && nearestMs > 0 && (
                    <span
                      className="font-mono text-xs font-bold text-cyan-300 tabular-nums"
                      aria-label="Contagem regressiva para a publicação mais próxima"
                    >
                      {formatCountdown(nearestMs)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 line-clamp-2 mb-1">{p.caption}</p>
                {media.length > 0 && (
                  <MediaThumbStrip recordId={p.id} filenames={media} className="mb-1.5" />
                )}
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {fmtDateTime(p.scheduled_date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {manualNets.length > 0 && media.length > 0 && (
                      <a
                        href={publicationFileUrl(p.id, media[0])}
                        download={media[0]}
                        className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                        title="Baixar a mídia para publicar manualmente na rede"
                      >
                        <Download className="w-3 h-3" />
                        Baixar
                      </a>
                    )}
                    <NetIcons networks={p.networks} />
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </SideCard>
  )
}

/**
 * Audiência por rede com ESTADO REAL: número sincronizado só quando existe
 * ('data'/'manual'); conectada sem dados ou não conectada mostra aviso, nunca
 * um número inventado.
 */
export function NetworkAudiencePanel({ audience }: { audience: AudienceByNetwork[] }) {
  return (
    <SideCard title="Audiência por rede" icon={<Users className="w-4 h-4 text-emerald-400" />}>
      <ul className="space-y-2">
        {audience.map((a) => {
          const Icon = NETWORK_ICONS[a.network]
          const hasNumber =
            (a.state === 'data' || a.state === 'manual') && a.followers !== undefined
          return (
            <li
              key={a.network}
              className="rounded-lg border border-slate-800 bg-slate-950/50 p-2.5 flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2 text-xs text-slate-200">
                {Icon && <Icon className={`w-3.5 h-3.5 ${NETWORK_STYLES[a.network].icon}`} />}
                {NETWORK_LABELS[a.network]}
              </span>
              {hasNumber ? (
                <span className="inline-flex items-baseline gap-2">
                  <span className="text-sm font-extrabold text-white tabular-nums">
                    {(a.followers ?? 0).toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {a.state === 'manual' ? 'manual' : 'sincronizado'}
                  </span>
                </span>
              ) : (
                <Link
                  to="/relatorios"
                  className="inline-flex items-center gap-1 text-[10px] text-amber-400/90 hover:text-amber-300"
                >
                  <PlugZap className="w-3 h-3" />
                  {a.state === 'not_connected'
                    ? 'Rede não conectada — conecte em Relatórios'
                    : 'conectada — sincronize para trazer os dados'}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </SideCard>
  )
}

/** Últimos avisos: prioriza não lidos, mostra no máximo 5. */
export function UnreadNotifications({
  notifications,
}: {
  notifications: DashboardData['notifications']
}) {
  const unread = notifications.filter((n) => !n.read)
  const shown = (unread.length > 0 ? unread : notifications).slice(0, 5)

  return (
    <SideCard
      title={unread.length > 0 ? `Avisos não lidos (${unread.length})` : 'Últimos avisos'}
      icon={<Bell className="w-4 h-4 text-amber-400" />}
    >
      {shown.length === 0 ? (
        <p className="text-xs text-slate-500">Nenhum aviso por aqui.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((n) => (
            <li
              key={n.id}
              className={cn(
                'rounded-lg border p-2.5',
                n.read ? 'border-slate-800 bg-slate-950/40' : 'border-amber-500/30 bg-amber-500/5',
              )}
            >
              <p
                className={cn('text-xs font-medium', n.read ? 'text-slate-400' : 'text-amber-200')}
              >
                {n.title}
              </p>
              <p className="text-[11px] text-slate-500 line-clamp-2">{n.message}</p>
            </li>
          ))}
        </ul>
      )}
    </SideCard>
  )
}

interface DashboardAlert {
  id: string
  severity: 'warn' | 'info'
  title: string
  message: string
  icon: React.ReactNode
}

/** Alertas simples derivados dos dados (leitura, sem backend). */
export function DashboardAlerts({ data }: { data: DashboardData }) {
  const { kpis, publications, metrics, strategies } = data
  const alerts: DashboardAlert[] = []

  // 1) Publicação passou da hora e ainda está "pronta" (ninguém publicou).
  const overdueReady = publications.filter(
    (p) => p.status === 'pronta' && new Date(p.scheduled_date).getTime() < Date.now() - 3600_000,
  )
  if (overdueReady.length > 0) {
    alerts.push({
      id: 'overdue-ready',
      severity: 'warn',
      title: `${overdueReady.length} publicação(ões) passaram da hora`,
      message: 'Estão "prontas" mas não foram publicadas — revise na Agenda.',
      icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
    })
  }

  // 2) Rede sem métrica lançada há mais de 30 dias (ou nunca) — apenas em redes
  //    com dados reais (state 'data' ou 'manual'); redes não conectadas geram o
  //    aviso "rede não conectada" da seção de estados, não este.
  const now = Date.now()
  const statesByNetwork = data.kpis?.audience.byNetwork ?? []
  for (const net of NETWORKS) {
    const state = statesByNetwork.find((a) => a.network === net)?.state
    if (state === 'not_connected') continue
    const last = metrics
      .filter((m) => m.network === net)
      .sort((a, b) => (a.created < b.created ? 1 : -1))[0]
    const days = last ? Math.floor((now - new Date(last.created).getTime()) / 86400_000) : null
    if (days === null || days > 30) {
      alerts.push({
        id: `stale-metrics-${net}`,
        severity: 'info',
        title: `${NETWORK_LABELS[net]} sem métricas ${days === null ? 'lançadas' : `há ${days} dias`}`,
        message:
          state === 'connected_no_data'
            ? 'Rede conectada — use "Sincronizar agora" para trazer os dados.'
            : 'Lance as métricas da rede em Relatórios para acompanhar a evolução.',
        icon: <WifiOff className="w-4 h-4 text-slate-400" />,
      })
    }
  }

  // 3) Estratégia em andamento com progresso estagnado (updated há 30+ dias).
  const stagnant = strategies.filter(
    (s) =>
      s.status === 'em_andamento' &&
      (now - new Date(s.updated || s.created).getTime()) / 86400_000 > 30,
  )
  if (stagnant.length > 0) {
    alerts.push({
      id: 'stagnant-strategy',
      severity: 'info',
      title: `${stagnant.length} estratégia(s) parada(s) há 30+ dias`,
      message: 'Nenhuma atualização de etapa/checklist desde então — retome o plano.',
      icon: <Hourglass className="w-4 h-4 text-blue-400" />,
    })
  }

  return (
    <SideCard title="Alertas" icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}>
      {alerts.length === 0 ? (
        <p className="text-xs text-emerald-400/80 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Tudo em ordem — nenhum alerta no momento.
        </p>
      ) : (
        <ul className="space-y-2">
          {alerts.map((a) => (
            <li key={a.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-2.5">
              <p className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                {a.icon}
                {a.title}
              </p>
              <p className="text-[11px] text-slate-500">{a.message}</p>
            </li>
          ))}
        </ul>
      )}
    </SideCard>
  )
}
