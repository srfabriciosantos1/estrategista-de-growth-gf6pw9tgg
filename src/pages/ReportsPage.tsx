import React, { useState, useEffect } from 'react'
import {
  listMetrics,
  createMetric,
  listSocialProfiles,
  upsertSocialProfile,
  listNotifications,
  markNotificationAsRead,
} from '@/services/growthExtras'
import { listStrategies } from '@/services/strategies'
import {
  MetricRecord,
  SocialProfileRecord,
  NotificationRecord,
  StrategyRecord,
  SocialNetwork,
} from '@/types/growth'
import {
  BarChart3,
  TrendingUp,
  Instagram,
  Linkedin,
  Facebook,
  PlusCircle,
  Bell,
  Layers,
  ArrowUpRight,
  Sparkles,
  Link as LinkIcon,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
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
import { toast } from 'sonner'

export default function ReportsPage() {
  const [metrics, setMetrics] = useState<MetricRecord[]>([])
  const [profiles, setProfiles] = useState<SocialProfileRecord[]>([])
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [strategies, setStrategies] = useState<StrategyRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // New metric modal
  const [metricModalOpen, setMetricModalOpen] = useState(false)
  const [metricNetwork, setMetricNetwork] = useState<SocialNetwork>('instagram')
  const [metricPeriod, setMetricPeriod] = useState('Semana Atual')
  const [metricFollowers, setMetricFollowers] = useState<number>(0)
  const [metricReach, setMetricReach] = useState<number>(0)
  const [metricEngagement, setMetricEngagement] = useState<number>(0)
  const [metricNotes, setMetricNotes] = useState('')
  const [isSavingMetric, setIsSavingMetric] = useState(false)

  // Edit social profile modal
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [editingNetwork, setEditingNetwork] = useState<SocialNetwork>('instagram')
  const [profileUsername, setProfileUsername] = useState('')
  const [profileUrl, setProfileUrl] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  const loadAll = async () => {
    setIsLoading(true)
    try {
      const [m, p, n, s] = await Promise.all([
        listMetrics(),
        listSocialProfiles(),
        listNotifications(),
        listStrategies(),
      ])
      setMetrics(m)
      setProfiles(p)
      setNotifications(n)
      setStrategies(s)
    } catch {
      toast.error('Erro ao carregar relatórios.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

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
      toast.success('Métricas registradas com sucesso!')
      setMetricModalOpen(false)
      loadAll()
    } catch {
      toast.error('Erro ao salvar métricas.')
    } finally {
      setIsSavingMetric(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profileUsername.trim()) {
      toast.error('Informe o nome de usuário/perfil.')
      return
    }
    setIsSavingProfile(true)
    try {
      await upsertSocialProfile({
        network: editingNetwork,
        username: profileUsername.trim(),
        profile_url: profileUrl.trim(),
      })
      toast.success(`Perfil do ${editingNetwork.toUpperCase()} salvo!`)
      setProfileModalOpen(false)
      loadAll()
    } catch {
      toast.error('Erro ao atualizar perfil.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  // Aggregated totals
  const totalFollowers = metrics.reduce((acc, curr) => acc + (curr.followers || 0), 0)
  const totalReach = metrics.reduce((acc, curr) => acc + (curr.reach || 0), 0)
  const avgEngagement =
    metrics.length > 0
      ? (metrics.reduce((acc, curr) => acc + (curr.engagement || 0), 0) / metrics.length).toFixed(1)
      : '0'

  const networkIcons = {
    instagram: <Instagram className="w-4 h-4 text-pink-400" />,
    linkedin: <Linkedin className="w-4 h-4 text-blue-400" />,
    facebook: <Facebook className="w-4 h-4 text-indigo-400" />,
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
            sistema.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
                +14.2%
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Soma de Instagram, LinkedIn e Facebook</p>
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
            <p className="text-[11px] text-slate-500">Impressões em posts de autoridade</p>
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

      {/* Social Profiles Registry Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <LinkIcon className="w-4 h-4 text-cyan-400" />
            Perfis Oficiais de Redes Sociais do Expert
          </h2>
          <span className="text-xs text-slate-500">Instagram • LinkedIn • Facebook</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['instagram', 'linkedin', 'facebook'] as SocialNetwork[]).map((net) => {
            const prof = profiles.find((p) => p.network === net)
            return (
              <Card key={net} className="bg-slate-900/70 border-slate-800">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      {networkIcons[net]}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500">{net}</span>
                      <p className="text-xs font-semibold text-white">
                        {prof?.username || 'Não cadastrado'}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingNetwork(net)
                      setProfileUsername(prof?.username || '')
                      setProfileUrl(prof?.profile_url || '')
                      setProfileModalOpen(true)
                    }}
                    className="border-slate-800 bg-slate-950 text-slate-300 hover:text-white text-xs h-7 px-2.5"
                  >
                    {prof ? 'Editar' : 'Conectar'}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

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
                          {networkIcons[m.network]}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white capitalize">{m.network}</p>
                          <span className="text-[11px] text-slate-400">{m.period}</span>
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
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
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

      {/* Modal: Edit Social Profile */}
      <Dialog open={profileModalOpen} onOpenChange={setProfileModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2 capitalize">
              {networkIcons[editingNetwork]}
              Perfil do {editingNetwork}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Cadastre o usuário e o link público do seu perfil para referência rápida.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-user" className="text-xs text-slate-300">
                Nome de Usuário / Identificador
              </Label>
              <Input
                id="p-user"
                value={profileUsername}
                onChange={(e) => setProfileUsername(e.target.value)}
                placeholder="Ex: @expert.oficial"
                className="bg-slate-900 border-slate-800 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-url" className="text-xs text-slate-300">
                Link do Perfil (URL)
              </Label>
              <Input
                id="p-url"
                type="url"
                value={profileUrl}
                onChange={(e) => setProfileUrl(e.target.value)}
                placeholder="https://..."
                className="bg-slate-900 border-slate-800 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setProfileModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSavingProfile}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
              >
                {isSavingProfile ? 'Salvando...' : 'Salvar Perfil'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
