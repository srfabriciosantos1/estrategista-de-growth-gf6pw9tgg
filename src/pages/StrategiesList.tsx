import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { listStrategies } from '@/services/strategies'
import { StrategyRecord, STAGES_ORDER } from '@/types/growth'
import { StatusPill } from '@/components/StatusPill'
import {
  Layers,
  PlusCircle,
  Search,
  Filter,
  ArrowRight,
  User,
  Target,
  Sparkles,
  BarChart2,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function StrategiesList() {
  const [strategies, setStrategies] = useState<StrategyRecord[]>([])
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('todas')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [isLoading, setIsLoading] = useState(true)

  const fetchStrategies = async () => {
    setIsLoading(true)
    try {
      const data = await listStrategies(search, stageFilter, statusFilter)
      setStrategies(data)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStrategies()
    }, 250)
    return () => clearTimeout(timer)
  }, [search, stageFilter, statusFilter])

  return (
    <div className="space-y-6 py-2">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-cyan-400" />
            Minhas Estratégias
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Gerencie o avanço pelas 7 etapas, ofertas e objetivos de cada expert.
          </p>
        </div>

        <Button
          asChild
          className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-[0_0_20px_rgba(6,182,212,0.4)]"
        >
          <Link to="/nova-estrategia">
            <PlusCircle className="w-4 h-4 mr-2" />
            Nova Estratégia
          </Link>
        </Button>
      </div>

      {/* Search and Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <Input
            placeholder="Buscar por nome da estratégia, expert ou nicho..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-slate-950/70 border-slate-800 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
          />
        </div>

        <div className="md:col-span-3">
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="bg-slate-950/70 border-slate-800 text-xs sm:text-sm text-slate-200">
              <SelectValue placeholder="Etapa atual" />
            </SelectTrigger>
            <SelectContent className="bg-slate-950 border-slate-800 text-slate-200">
              <SelectItem value="todas">Todas as Etapas</SelectItem>
              {STAGES_ORDER.map((stage) => (
                <SelectItem key={stage} value={stage}>
                  {stage}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="md:col-span-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="bg-slate-950/70 border-slate-800 text-xs sm:text-sm text-slate-200">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-slate-950 border-slate-800 text-slate-200">
              <SelectItem value="todos">Todos os Status</SelectItem>
              <SelectItem value="em_andamento">Em Andamento</SelectItem>
              <SelectItem value="concluida">Concluída</SelectItem>
              <SelectItem value="pausada">Pausada</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Strategies Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-56 rounded-xl bg-slate-900/40 border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : strategies.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/30 border border-slate-800/80 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-white">Nenhuma estratégia encontrada</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {search || stageFilter !== 'todas' || statusFilter !== 'todos'
              ? 'Nenhum resultado corresponde aos filtros selecionados. Tente limpar a busca.'
              : 'Cadastre sua primeira estratégia para destravar o checklist completo de 7 etapas.'}
          </p>
          <Button
            asChild
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
          >
            <Link to="/nova-estrategia">Criar Nova Estratégia</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {strategies.map((strat) => (
            <Card
              key={strat.id}
              className="bg-slate-900/70 border-slate-800/80 hover:border-cyan-500/40 transition-all group backdrop-blur-sm relative overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/10 transition-colors" />

              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40">
                      Etapa atual: {strat.current_stage}
                    </span>
                    <CardTitle className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                      {strat.name}
                    </CardTitle>
                  </div>
                  <StatusPill status={strat.status} />
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400 pt-1">
                  <span className="flex items-center gap-1 font-medium text-slate-300">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    {strat.expert}
                  </span>
                  <span>•</span>
                  <span className="truncate max-w-[180px]">{strat.niche}</span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-1 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="text-xs text-slate-400">
                    <strong className="text-slate-300 font-semibold">Oferta: </strong>
                    <span className="line-clamp-1">{strat.offer}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    <strong className="text-slate-300 font-semibold">Objetivo: </strong>
                    <span className="line-clamp-1">{strat.objective}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Progresso nas 7 Etapas</span>
                    <span className="font-bold text-cyan-400">{strat.progress || 0}%</span>
                  </div>
                  <Progress value={strat.progress || 0} className="h-2 bg-slate-950" />
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    Atualizado em {new Date(strat.updated).toLocaleDateString('pt-BR')}
                  </span>

                  <Button
                    size="sm"
                    asChild
                    className="bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-white font-semibold text-xs transition-all"
                  >
                    <Link to={`/estrategias/${strat.id}`}>
                      Ver 7 Etapas
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
