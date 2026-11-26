// Dashboard de métricas em tempo real: uma tela agregando GA em tempo real,
// estratégias, publicações, audiência consolidada, gráficos e painéis laterais.
// Audiência usa estados REAIS por rede (classifyNetwork) — nunca número inventado.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, ShieldAlert, RefreshCw, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDashboardKpis } from '@/hooks/useDashboardKpis'
import { DashboardTopCards } from '@/components/dashboard/DashboardTopCards'
import { DashboardCharts } from '@/components/dashboard/DashboardCharts'
import {
  UpcomingPublications,
  UnreadNotifications,
  DashboardAlerts,
  NetworkAudiencePanel,
} from '@/components/dashboard/DashboardSidePanels'
import { connect, ConnectPopupBlockedError } from '@/lib/skipConnectors'
import { useToast } from '@/hooks/use-toast'
import { syncMetricsNow, summarizeSyncResults } from '@/services/metricsSync'

export default function DashboardPage() {
  const data = useDashboardKpis()
  const { toast } = useToast()
  const [connectUrl, setConnectUrl] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  const handleConnectGa = async () => {
    try {
      await connect('google_analytics')
    } catch (err) {
      if (err instanceof ConnectPopupBlockedError) {
        setConnectUrl(err.url)
        toast({
          title: 'Pop-up bloqueado',
          description: 'Use o link abaixo para conectar sua conta do Google Analytics.',
        })
      } else {
        toast({
          variant: 'destructive',
          title: 'Não foi possível iniciar a conexão',
          description: 'Tente novamente em instantes.',
        })
      }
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
      await data.refresh()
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

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <LayoutDashboard className="w-5 h-5 text-cyan-400" />
            </span>
            Dashboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Métricas em tempo real das suas estratégias, publicações e redes — atualiza sozinho.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={handleSyncNow}
            disabled={syncing}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)] disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            )}
            {syncing ? 'Sincronizando…' : 'Sincronizar agora'}
          </Button>
          <Link to="/relatorios">
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-white hover:bg-slate-800 text-xs"
            >
              Ir para Relatórios
            </Button>
          </Link>
        </div>
      </div>

      {/* Aviso de pop-up bloqueado na conexão do GA */}
      {connectUrl && (
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-cyan-200">
            O navegador bloqueou a janela de conexão. Abra o consentimento pelo link:
          </p>
          <a
            href={connectUrl}
            className="text-xs font-bold text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
          >
            Conectar Google Analytics
          </a>
        </div>
      )}

      {/* Cards de topo (auto-refresh + horário da última atualização) */}
      <DashboardTopCards data={data} onConnectGa={handleConnectGa} />

      {/* Gráficos: redes (somente dados reais) + GA 14 dias */}
      <DashboardCharts
        metrics={data.metrics}
        gaDaily={data.gaDaily}
        gaStatus={data.kpis?.ga.status ?? null}
        onConnectGa={handleConnectGa}
      />

      {/* Painéis laterais: audiência com estados reais + publicações + alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {data.kpis && <NetworkAudiencePanel audience={data.kpis.audience.byNetwork} />}
        <UpcomingPublications publications={data.publications} />
        <UnreadNotifications notifications={data.notifications} />
      </div>
      <DashboardAlerts data={data} />

      <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
        <ShieldAlert className="w-3 h-3" />
        Painel somente leitura — não altera publicações nem integrações.
      </p>
    </div>
  )
}
