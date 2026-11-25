// Dashboard de métricas em tempo real: uma tela agregando GA em tempo real,
// estratégias, publicações, audiência consolidada, gráficos e painéis laterais.
// Somente leitura — não altera publicação automática nem integrações existentes.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDashboardKpis } from '@/hooks/useDashboardKpis'
import { DashboardTopCards } from '@/components/dashboard/DashboardTopCards'
import { DashboardCharts } from '@/components/dashboard/DashboardCharts'
import {
  UpcomingPublications,
  UnreadNotifications,
  DashboardAlerts,
} from '@/components/dashboard/DashboardSidePanels'
import { connect, ConnectPopupBlockedError } from '@/lib/skipConnectors'
import { useToast } from '@/hooks/use-toast'

export default function DashboardPage() {
  const data = useDashboardKpis()
  const { toast } = useToast()
  const [connectUrl, setConnectUrl] = useState<string | null>(null)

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

      {/* Gráficos: redes manuais + GA 14 dias */}
      <DashboardCharts
        metrics={data.metrics}
        gaDaily={data.gaDaily}
        gaStatus={data.kpis?.ga.status ?? null}
        onConnectGa={handleConnectGa}
      />

      {/* Painéis laterais */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <UpcomingPublications publications={data.publications} />
        <UnreadNotifications notifications={data.notifications} />
        <DashboardAlerts data={data} />
      </div>

      <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
        <ShieldAlert className="w-3 h-3" />
        Painel somente leitura — não altera publicações nem integrações.
      </p>
    </div>
  )
}
