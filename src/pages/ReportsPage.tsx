import React, { useState, useEffect } from 'react'
import {
  listMetrics,
  createMetric,
  listNotifications,
  markNotificationAsRead,
  listSocialProfiles,
} from '@/services/growthExtras'
import { listStrategies } from '@/services/strategies'
import {
  MetricRecord,
  NotificationRecord,
  StrategyRecord,
  SocialNetwork,
  SocialProfileRecord,
} from '@/types/growth'
import { NETWORKS, NETWORK_LABELS, NETWORK_STYLES, MANUAL_NETWORKS } from '@/lib/networks'
import { ManualNetworkCard } from '@/components/reports/ManualNetworkCard'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import {
  BarChart3,
  TrendingUp,
  Instagram,
  Linkedin,
  Facebook,
  PlusCircle,
  Bell,
  PlugZap,
  UserPlus,
} from 'lucide-react'
import { SocialConnectionRow } from '@/components/skip/SocialConnectionRow'
import GaSection from '@/components/reports/GoogleAnalyticsSection'
import type { ConnectorStatus } from '@/lib/skipConnectors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { RefreshCw, Loader2 } from 'lucide-react'
import { syncMetricsNow, summarizeSyncResults } from '@/services/metricsSync'
import { useRealtime } from '@/hooks/use-realtime'
import { MetricRecord as MetricModel } from '@/types/growth'

export default function ReportsPage() {
  const { toast } = useToast()
  const [metrics, setMetrics] = useState<MetricRecord[]>([])
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [strategies, setStrategies] = useState<StrategyRecord[]>([])
  const [profiles, setProfiles] = useState<SocialProfileRecord[]>([])

  // New metric modal
  const [metricModalOpen, setMetricModalOpen] = useState(false)
  const [metricNetwork, setMetricNetwork] = useState<SocialNetwork>('instagram')
  const [metricPeriod, setMetricPeriod] = useState('Semana Atual')
  const [metricFollowers, setMetricFollowers] = useState<number>(0)
  const [metricReach, setMetricReach] = useState<number>(0)
  const [metricEngagement, setMetricEngagement] = useState<number>(0)
  const [metricNotes, setMetricNotes] = useState('')
  const [isSavingMetric, setIsSavingMetric] = useState(false)

  // Conexões de redes (app connectors): estado de cada toolkit do usuário.
  const [connectorStates, setConnectorStates] = useState<Record<string, ConnectorStatus | null>>({
    instagram: null,
    facebook: null,
    linkedin: null,
  })
  const [syncing, setSyncing] = useState(false)
  const setConnectorState = (toolkit: string, status: ConnectorStatus) =>
    setConnectorStates((prev) => ({ ...prev, [toolkit]: status }))

  const loadAll = async () => {
    try {
      const [m, n, s, p] = await Promise.all([
        listMetrics(),
        listNotifications(),
        listStrategies(),
        listSocialProfiles(),
      ])
      setMetrics(m)
      setNotifications(n)
      setStrategies(s)
      setProfiles(p)
    } catch {
      toast({ variant: 'destructive', title: 'Erro ao carregar relatórios.' })
    }
  }

  const handleSyncNow = async () => {
    if (syncing) return
    setSyncing(true)
    try {
      const response = await syncMetricsNow()
      const { okText, errorText } = summarizeSyncResults(response.results)
      if (okText) toast({ title: 'Sincronização concluída', description: okText })
      if (errorText)
        toast({ variant: 'destructive', title: 'Falha em algumas redes', description: errorText })
      if (!okText && !errorText) {
        toast({
          title: 'Nada para sincronizar',
          description: 'Nenhuma rede com API está conectada.',
        })
      }
      await loadAll()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Falha ao sincronizar',
        description: err instanceof Error ? err.message : 'Tente novamente em instantes.',
      })
    } finally {
      setSyncing(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  // Atualização AUTOMÁTICA: quando o cron de métricas (a cada hora) gravar um
  // novo registro, a página reflete na hora — sem clicar em "Sincronizar agora".
  useRealtime<MetricModel>('metrics', () => {
    loadAll()
  })
  useRealtime<NotificationRecord>('notifications', () => {
    loadAll()
  })

  // Primeira visita sem dados: dispara a sincronização sozinho (o cron horário
  // cobre o resto; isso só cobre o caso "cadastrei a conexão agora").
  const autoSyncTried = React.useRef(false)
  useEffect(() => {
    if (autoSyncTried.current) return
    if (metrics.length === 0 && !syncing) {
      autoSyncTried.current = true
      handleSyncNow()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.length])

  const handleCreateMetric = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingMetric(true)
    try {
      await createMetric({
        network: metricNetwork,
        period: metricPeriod,
        followers: Number(metricFollowers) || 0,
        reach: Number(metricReach) || 0,
        engagement: Number(metricEngagement) || 0,
        notes: metricNotes,
      })
      toast({ title: 'Métricas registradas com sucesso!' })
      setMetricModalOpen(false)
      loadAll()
    } catch {
      toast({ variant: 'destructive', title: 'Erro ao salvar métricas.' })
    } finally {
      setIsSavingMetric(false)
    }
  }

  // Aggregated totals — SOMA APENAS o registro mais recente de cada rede (o
  // histórico mantém um ponto por dia por rede; somar tudo dobraria contagem).
  const latestByNetwork = new Map<string, MetricRecord>()
  for (const m of metrics) {
    const prev = latestByNetwork.get(m.network)
    if (!prev || m.created > prev.created) latestByNetwork.set(m.network, m)
  }
  const latestRecords = Array.from(latestByNetwork.values())
  const totalFollowers = latestRecords.reduce((acc, curr) => acc + (curr.followers || 0), 0)
  const totalReach = latestRecords.reduce((acc, curr) => acc + (curr.reach || 0), 0)
  const avgEngagement =
    latestRecords.length > 0
      ? (
          latestRecords.reduce((acc, curr) => acc + (curr.engagement || 0), 0) /
          latestRecords.length
        ).toFixed(1)
      : '0'

  const renderNetworkIcon = (net: string, size = 'w-4 h-4') => {
    const Icon = NETWORK_ICONS[net]
    if (!Icon) return null
    return <Icon className={`${size} ${NETWORK_STYLES[net as SocialNetwork].icon}`} />
  }

  return (
    <div className="space-y-8 py-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-cyan-400" />
            Relatórios, Métricas & Notificações
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Acompanhe o crescimento da audiência por rede, o progresso das etapas e os alertas do
            sistema. As métricas das redes integradas (Instagram/Facebook) são sincronizadas
            automaticamente a cada hora pelo servidor — esta página se atualiza sozinha.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleSyncNow}
            disabled={syncing}
            variant="outline"
            className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 hover:text-cyan-200 text-xs font-bold disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-1.5" />
            )}
            {syncing ? 'Sincronizando…' : 'Sincronizar agora'}
          </Button>
          <Button
            onClick={() => setMetricModalOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)]"
          >
            <PlusCircle className="w-4 h-4 mr-1.5" />
            Lançar Métricas
          </Button>
        </div>
      </div>

      {/* KPI Top Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-400 font-medium">Seguidores Acumulados</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">
                {totalFollowers.toLocaleString('pt-BR')}
              </span>
              <span className="text-xs font-semibold text-emerald-400 flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                Acumulado
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Soma do último registro de cada rede conectada ou manual
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-400 font-medium">Alcance Total Estimado</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">
                {totalReach.toLocaleString('pt-BR')}
              </span>
              <span className="text-xs font-semibold text-emerald-400 flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                Orgânico
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Último registro de alcance sincronizado</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-400 font-medium">Engajamento Médio</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-cyan-300">{avgEngagement}%</span>
              <span className="text-xs font-semibold text-cyan-400">Alto Padrão</span>
            </div>
            <p className="text-[11px] text-slate-500">Comentários e salvamentos no topo</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 space-y-1">
            <span className="text-xs text-slate-400 font-medium">Estratégias Ativas</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">{strategies.length}</span>
              <span className="text-xs font-semibold text-purple-400">7 Etapas</span>
            </div>
            <p className="text-[11px] text-slate-500">Evolução contínua de experts</p>
          </CardContent>
        </Card>
      </div>

      {/* Conexões de Redes (app connectors — publicação automática) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <PlugZap className="w-4 h-4 text-cyan-400" />
            Conexões de Redes Sociais
          </h2>
          <span className="text-xs text-slate-500">Instagram • LinkedIn • Facebook</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
          Conecte suas contas para publicar automaticamente e sincronizar métricas reais
          (seguidores, alcance) das suas redes. A integração usa a SUA conta conectada: nada é
          postado por contas de terceiros, e você pode desconectar quando quiser.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SocialConnectionRow
            toolkit="instagram"
            name="Instagram"
            hint="Publica na sua conta Business/Creator"
            icon={<Instagram className="w-4 h-4 text-pink-400" />}
            status={connectorStates.instagram ?? null}
            onStatus={setConnectorState}
          />
          <SocialConnectionRow
            toolkit="facebook"
            name="Facebook"
            hint="Publica nas suas Páginas gerenciadas"
            icon={<Facebook className="w-4 h-4 text-indigo-400" />}
            status={connectorStates.facebook ?? null}
            onStatus={setConnectorState}
          />
          <SocialConnectionRow
            toolkit="linkedin"
            name="LinkedIn"
            hint="Publica no seu perfil pessoal"
            icon={<Linkedin className="w-4 h-4 text-blue-400" />}
            status={connectorStates.linkedin ?? null}
            onStatus={setConnectorState}
          />
        </div>
      </div>

      {/* Redes manuais (TikTok/YouTube/X): perfil cadastrado à mão, sem integração */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-amber-400" />
            Redes Manuais (cadastro de perfil)
          </h2>
          <span className="text-xs text-slate-500">TikTok • YouTube • X</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
          Essas redes não têm integração automática nesta plataforma: cadastre o perfil (nome e URL)
          para acompanhá-las na estratégia. Publicações agendadas para elas ficam{' '}
          <span className="text-emerald-400 font-semibold">'prontas para publicar'</span> na hora
          marcada, com lembrete para você postar manualmente, e as métricas são lançadas à mão.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MANUAL_NETWORKS.map((net) => (
            <ManualNetworkCard
              key={net}
              network={net}
              profile={profiles.find((p) => p.network === net)}
              onSaved={loadAll}
            />
          ))}
        </div>
      </div>

      {/* Google Analytics (app connectors — leitura de métricas reais) */}
      <GaSection />

      {/* Two columns: Metrics Log & System Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Metrics Table / History */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <CardTitle className="text-base text-white font-bold flex items-center justify-between">
                <span>Histórico de Lançamentos de Métricas</span>
                <span className="text-xs font-normal text-slate-400">
                  {metrics.length} registros
                </span>
              </CardTitle>
            </CardHeader>

            <CardContent className="pt-4">
              {metrics.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  Nenhuma métrica lançada ainda. Clique em "Lançar Métricas" para registrar o
                  primeiro período.
                </div>
              ) : (
                <div className="space-y-3">
                  {metrics.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                          {renderNetworkIcon(m.network)}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white capitalize">{m.network}</p>
                          <span className="text-[11px] text-slate-400">{m.period}</span>
                          {(m.notes || '').includes('Automático') && (
                            <span className="ml-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-px text-[10px] font-semibold text-emerald-400">
                              automático
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <span className="text-[10px] text-slate-500 block">Seguidores</span>
                          <span className="text-xs font-bold text-slate-200">
                            {m.followers.toLocaleString('pt-BR')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block">Alcance</span>
                          <span className="text-xs font-bold text-slate-200">
                            {m.reach.toLocaleString('pt-BR')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block">Engajamento</span>
                          <span className="text-xs font-bold text-cyan-400">{m.engagement}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: In-App Notifications Feed */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <CardTitle className="text-base text-white font-bold flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-400" />
                Avisos de Etapas & Publicações
              </CardTitle>
            </CardHeader>

            <CardContent className="pt-4">
              {notifications.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  Nenhum aviso no momento.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 transition-all ${
                        n.read
                          ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                          : 'bg-slate-950/90 border-cyan-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-semibold ${n.read ? 'text-slate-300' : 'text-cyan-300'}`}
                        >
                          {n.title}
                        </span>
                        {!n.read && (
                          <button
                            onClick={() => {
                              markNotificationAsRead(n.id)
                              loadAll()
                            }}
                            className="text-[10px] text-slate-400 hover:text-white"
                          >
                            Marcar lida
                          </button>
                        )}
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">{n.message}</p>
                      <span className="text-[10px] text-slate-500 block pt-0.5">
                        {new Date(n.created).toLocaleString('pt-BR')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal: New Metric */}
      <Dialog open={metricModalOpen} onOpenChange={setMetricModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
              Lançamento de Métricas
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Registre manualmente o desempenho do período para alimentar os relatórios.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateMetric} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Rede Social</Label>
                <Select
                  value={metricNetwork}
                  onValueChange={(v) => setMetricNetwork(v as SocialNetwork)}
                >
                  <SelectTrigger className="bg-slate-900 border-slate-800 text-xs text-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-950 border-slate-800 text-slate-200">
                    {NETWORKS.map((net) => (
                      <SelectItem key={net} value={net}>
                        {NETWORK_LABELS[net]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="period" className="text-xs text-slate-300">
                  Período / Referência
                </Label>
                <Input
                  id="period"
                  value={metricPeriod}
                  onChange={(e) => setMetricPeriod(e.target.value)}
                  placeholder="Ex: Maio/2026 ou Semana 22"
                  className="bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fol" className="text-xs text-slate-300">
                  Seguidores
                </Label>
                <Input
                  id="fol"
                  type="number"
                  value={metricFollowers || ''}
                  onChange={(e) => setMetricFollowers(Number(e.target.value))}
                  placeholder="0"
                  className="bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reach" className="text-xs text-slate-300">
                  Alcance
                </Label>
                <Input
                  id="reach"
                  type="number"
                  value={metricReach || ''}
                  onChange={(e) => setMetricReach(Number(e.target.value))}
                  placeholder="0"
                  className="bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="eng" className="text-xs text-slate-300">
                  Engajamento %
                </Label>
                <Input
                  id="eng"
                  type="number"
                  step="0.1"
                  value={metricEngagement || ''}
                  onChange={(e) => setMetricEngagement(Number(e.target.value))}
                  placeholder="0.0"
                  className="bg-slate-900 border-slate-800 text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs text-slate-300">
                Observações Estratégicas
              </Label>
              <Input
                id="notes"
                value={metricNotes}
                onChange={(e) => setMetricNotes(e.target.value)}
                placeholder="Ex: Carrossel sobre PUV foi o principal destaque..."
                className="bg-slate-900 border-slate-800 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setMetricModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSavingMetric}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
              >
                {isSavingMetric ? 'Salvando...' : 'Salvar Métricas'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
