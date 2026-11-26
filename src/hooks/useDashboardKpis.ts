// Hook de dados do Dashboard: agrega PocketBase + Google Analytics por usuário
// logado, com auto-refresh silencioso (sem recarregar a página).
import { useCallback, useEffect, useRef, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import type {
  MetricRecord,
  NotificationRecord,
  PublicationRecord,
  SocialNetwork,
  StrategyRecord,
} from '@/types/growth'
import { NETWORKS } from '@/lib/networks'
import {
  getGaConnection,
  getGaDailySeries,
  getGaRealtimeUsers,
  getGaToday,
  listGaProperties,
  type GaDailyPoint,
} from '@/services/googleAnalytics'
import { listConnectors, type ConnectorStatus } from '@/lib/skipConnectors'
import { classifyNetwork, type NetworkMetricState } from '@/services/metricsSync'

export interface AudienceByNetwork {
  network: SocialNetwork
  /** Estado real da rede — nunca há número inventado. */
  state: NetworkMetricState
  /** Último valor sincronizado (undefined quando não há dado real). */
  followers?: number
  lastDate: string | null
}

export interface DashboardKpis {
  ga: {
    status: ConnectorStatus | null
    activeNow: number
    todayUsers: number
    todaySessions: number
    propertyCount: number
  }
  strategies: { active: number; avgProgress: number }
  publications: {
    scheduled: number
    ready: number
    published: number
    networkResults: Partial<Record<SocialNetwork, number>>
  }
  audience: {
    /** Soma só das redes COM número real sincronizado. */
    total: number
    /** Redes com número real (para "N redes com dados sincronizados"). */
    withData: number
    byNetwork: AudienceByNetwork[]
  }
}

export interface DashboardData {
  kpis: DashboardKpis | null
  metrics: MetricRecord[]
  notifications: NotificationRecord[]
  publications: PublicationRecord[]
  strategies: StrategyRecord[]
  gaDaily: GaDailyPoint[]
  gaError: string | null
  lastUpdated: Date | null
  loading: boolean
  refreshing: boolean
  refresh: () => void
}

export function useDashboardKpis(intervalMs = 45000): DashboardData {
  const [kpis, setKpis] = useState<DashboardKpis | null>(null)
  const [metrics, setMetrics] = useState<MetricRecord[]>([])
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [publications, setPublications] = useState<PublicationRecord[]>([])
  const [strategies, setStrategies] = useState<StrategyRecord[]>([])
  const [gaDaily, setGaDaily] = useState<GaDailyPoint[]>([])
  const [gaError, setGaError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const mounted = useRef(true)

  const refresh = useCallback(async (silent: boolean) => {
    if (!silent) setRefreshing(true)
    try {
      // PocketBase: cada request leva o token do usuário logado (multiusuário).
      const [metricsList, notificationsList, strategiesList, publicationsList, connectors] =
        await Promise.all([
          pb.collection('metrics').getFullList<MetricRecord>({ sort: '-created' }),
          pb.collection('notifications').getFullList<NotificationRecord>({
            sort: '-created',
          }),
          pb.collection('strategies').getFullList<StrategyRecord>(),
          pb.collection('publications').getFullList<PublicationRecord>({
            sort: 'scheduled_date',
          }),
          listConnectors().catch(() => []),
        ])
      if (!mounted.current) return

      const connectedToolkits: Record<string, boolean> = {}
      for (const c of connectors) connectedToolkits[c.toolkit] = c.status === 'connected'

      // Google Analytics: apenas se o toolkit estiver conectado para este usuário.
      const ga: DashboardKpis['ga'] = {
        status: null,
        activeNow: 0,
        todayUsers: 0,
        todaySessions: 0,
        propertyCount: 0,
      }
      let daily: GaDailyPoint[] = []
      let gaErr: string | null = null
      try {
        const conn = await getGaConnection()
        ga.status = conn.status
        if (conn.status === 'connected') {
          const properties = await listGaProperties()
          ga.propertyCount = properties.length
          if (properties.length > 0) {
            const propertyId = properties[0].id
            const [activeNow, today, dailySeries] = await Promise.all([
              getGaRealtimeUsers(propertyId).catch(() => 0),
              getGaToday(propertyId).catch(() => ({ activeUsers: 0, sessions: 0 })),
              getGaDailySeries(propertyId).catch(() => [] as GaDailyPoint[]),
            ])
            ga.activeNow = activeNow
            ga.todayUsers = today.activeUsers
            ga.todaySessions = today.sessions
            daily = dailySeries
          }
        }
      } catch (e: unknown) {
        gaErr = e instanceof Error ? e.message : 'Erro ao ler o Google Analytics.'
      }
      if (!mounted.current) return

      // Audiência por rede com ESTADO REAL (nunca número inventado): o
      // classificador olha as conexões do usuário e o último registro de
      // métricas de cada rede.
      const byNetwork: AudienceByNetwork[] = NETWORKS.map((network) => {
        const state = classifyNetwork(network, connectedToolkits, metricsList)
        const last = metricsList.find((m) => m.network === network)
        return {
          network,
          state,
          followers: state === 'data' ? last?.followers : undefined,
          lastDate: last?.created ?? null,
        }
      })

      // Resultados por rede da publicação automática (publish_results).
      const networkResults: Partial<Record<SocialNetwork, number>> = {}
      for (const p of publicationsList) {
        for (const [net, res] of Object.entries(p.publish_results ?? {})) {
          if (res?.status === 'publicada') {
            const key = net as SocialNetwork
            networkResults[key] = (networkResults[key] ?? 0) + 1
          }
        }
      }

      setMetrics(metricsList)
      setNotifications(notificationsList)
      setPublications(publicationsList)
      setStrategies(strategiesList)
      setGaDaily(daily)
      setGaError(gaErr)
      setKpis({
        ga,
        strategies: {
          active: strategiesList.filter((s) => s.status === 'em_andamento').length,
          avgProgress: strategiesList.length
            ? Math.round(
                strategiesList.reduce((acc, s) => acc + (s.progress ?? 0), 0) /
                  strategiesList.length,
              )
            : 0,
        },
        publications: {
          scheduled: publicationsList.filter((p) => p.status === 'agendada').length,
          ready: publicationsList.filter((p) => p.status === 'pronta').length,
          published: publicationsList.filter((p) => p.status === 'publicada').length,
          networkResults,
        },
        audience: {
          total: byNetwork.reduce((acc, a) => acc + (a.followers ?? 0), 0),
          withData: byNetwork.filter((a) => a.state === 'data').length,
          byNetwork,
        },
      })
      setLastUpdated(new Date())
    } catch {
      // Falha de rede: mantém os números anteriores e tenta de novo no próximo ciclo.
    } finally {
      if (mounted.current) {
        if (!silent) setRefreshing(false)
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    refresh(true)
    const id = setInterval(() => refresh(true), intervalMs)
    return () => {
      mounted.current = false
      clearInterval(id)
    }
  }, [refresh, intervalMs])

  return {
    kpis,
    metrics,
    notifications,
    publications,
    strategies,
    gaDaily,
    gaError,
    lastUpdated,
    loading,
    refreshing,
    refresh: () => refresh(false),
  }
}
