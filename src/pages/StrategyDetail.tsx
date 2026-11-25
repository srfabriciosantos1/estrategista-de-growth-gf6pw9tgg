import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  getStrategyById,
  getStagesByStrategy,
  updateStage,
  deleteStrategy,
} from '@/services/strategies'
import { StrategyRecord, StageRecord, ChecklistItem, STAGES_ORDER } from '@/types/growth'
import { StatusPill } from '@/components/StatusPill'
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FileText,
  Save,
  Trash2,
  Sparkles,
  Bot,
  Calendar,
  Layers,
  ChevronRight,
  TrendingUp,
  User,
  Target,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from 'sonner'

export default function StrategyDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [strategy, setStrategy] = useState<StrategyRecord | null>(null)
  const [stages, setStages] = useState<StageRecord[]>([])
  const [selectedStageOrder, setSelectedStageOrder] = useState<number>(1)
  const [stageNotes, setStageNotes] = useState<Record<string, string>>({})
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const loadData = async () => {
    if (!id) return
    setIsLoading(true)
    try {
      const s = await getStrategyById(id)
      const st = await getStagesByStrategy(id)
      setStrategy(s)
      setStages(st)

      // Pre-fill notes
      const notesMap: Record<string, string> = {}
      st.forEach((stage) => {
        notesMap[stage.id] = stage.notes || ''
      })
      setStageNotes(notesMap)

      // Focus on current stage order if available
      const currentMatch = st.find((stage) => stage.title === s.current_stage)
      if (currentMatch) {
        setSelectedStageOrder(currentMatch.order)
      }
    } catch (err: any) {
      toast.error('Erro ao carregar detalhes da estratégia.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  if (isLoading || !strategy) {
    return (
      <div className="py-12 text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Carregando estratégia e as 7 etapas...
      </div>
    )
  }

  const currentStage = stages.find((s) => s.order === selectedStageOrder) || stages[0]

  const handleToggleChecklistItem = async (itemIndex: number) => {
    if (!currentStage || !id) return

    const updatedChecklist = currentStage.checklist.map((item, idx) => {
      if (idx === itemIndex) {
        return { ...item, completed: !item.completed }
      }
      return item
    })

    // Check if all items in checklist are now completed
    const allChecked = updatedChecklist.every((i) => i.completed)

    // Optimistic update
    setStages((prev) =>
      prev.map((s) =>
        s.id === currentStage.id ? { ...s, checklist: updatedChecklist, completed: allChecked } : s,
      ),
    )

    try {
      await updateStage(
        currentStage.id,
        {
          checklist: updatedChecklist,
          completed: allChecked,
        },
        id,
      )
      // Refresh strategy to update overall progress
      const refreshedStrategy = await getStrategyById(id)
      setStrategy(refreshedStrategy)
      toast.success(
        allChecked ? `Etapa ${currentStage.title} 100% concluída!` : 'Checklist atualizado!',
      )
    } catch (err) {
      toast.error('Erro ao atualizar checklist')
      loadData()
    }
  }

  const handleToggleStageCompleted = async (forceCompleted: boolean) => {
    if (!currentStage || !id) return

    const updatedChecklist = currentStage.checklist.map((i) => ({
      ...i,
      completed: forceCompleted,
    }))

    setStages((prev) =>
      prev.map((s) =>
        s.id === currentStage.id
          ? { ...s, completed: forceCompleted, checklist: updatedChecklist }
          : s,
      ),
    )

    try {
      await updateStage(
        currentStage.id,
        {
          completed: forceCompleted,
          checklist: updatedChecklist,
        },
        id,
      )
      const refreshedStrategy = await getStrategyById(id)
      setStrategy(refreshedStrategy)
      toast.success(
        forceCompleted
          ? `Etapa "${currentStage.title}" marcada como concluída!`
          : 'Etapa reaberta.',
      )
    } catch (err) {
      toast.error('Erro ao atualizar status da etapa')
      loadData()
    }
  }

  const handleSaveNotes = async () => {
    if (!currentStage || !id) return
    setIsSavingNotes(true)
    try {
      await updateStage(
        currentStage.id,
        {
          notes: stageNotes[currentStage.id] || '',
        },
        id,
      )
      toast.success('Anotações da etapa salvas com sucesso!')
    } catch {
      toast.error('Erro ao salvar anotações.')
    } finally {
      setIsSavingNotes(false)
    }
  }

  const handleDelete = async () => {
    if (
      !window.confirm('Tem certeza de que deseja excluir esta estratégia e todas as suas etapas?')
    )
      return
    try {
      await deleteStrategy(strategy.id)
      toast.success('Estratégia removida.')
      navigate('/estrategias')
    } catch {
      toast.error('Erro ao excluir estratégia.')
    }
  }

  return (
    <div className="space-y-6 py-2">
      {/* Top breadcrumb & actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild className="text-slate-400 hover:text-white w-fit">
          <Link to="/estrategias">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Voltar para lista
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="border-slate-800 bg-slate-900/60 text-purple-300 hover:text-purple-200 hover:bg-slate-800 text-xs"
          >
            <Link to="/chat">
              <Bot className="w-3.5 h-3.5 mr-1.5" />
              Perguntar à Estrategista IA
            </Link>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            Excluir
          </Button>
        </div>
      </div>

      {/* Strategy Hero Summary */}
      <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

        <CardHeader className="pb-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40">
                  Etapa Atual: {strategy.current_stage}
                </span>
                <StatusPill status={strategy.status} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {strategy.name}
              </h1>
            </div>

            {/* Overall Progress Gauge */}
            <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 w-full md:w-64">
              <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center font-bold text-sm text-cyan-300 shrink-0">
                {strategy.progress}%
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Progresso Geral</span>
                  <span className="font-semibold text-white">
                    {stages.filter((s) => s.completed).length}/7 Etapas
                  </span>
                </div>
                <Progress value={strategy.progress} className="h-2 bg-slate-900" />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950/50 border border-slate-800/60 text-xs">
            <div>
              <span className="text-slate-500 block mb-0.5 font-medium">Expert</span>
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                {strategy.expert}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block mb-0.5 font-medium">Nicho</span>
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-cyan-400" />
                {strategy.niche}
              </span>
            </div>
            <div className="md:col-span-1">
              <span className="text-slate-500 block mb-0.5 font-medium">Oferta Principal</span>
              <span className="text-slate-300 line-clamp-2">{strategy.offer}</span>
            </div>
            <div className="md:col-span-1">
              <span className="text-slate-500 block mb-0.5 font-medium">Objetivo</span>
              <span className="text-slate-300 line-clamp-2">{strategy.objective}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 7 Stages Stepper Nav */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          Navegar pelas 7 Etapas
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {stages.map((stage) => {
            const isSelected = stage.order === selectedStageOrder
            return (
              <button
                key={stage.id}
                onClick={() => setSelectedStageOrder(stage.order)}
                className={`p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between min-h-[78px] ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-500/60 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                    : stage.completed
                      ? 'bg-emerald-950/20 border-emerald-800/40 hover:bg-slate-900'
                      : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    #{stage.order}
                  </span>
                  {stage.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-600" />
                  )}
                </div>
                <div className="mt-1">
                  <p
                    className={`text-xs font-bold leading-tight ${isSelected ? 'text-cyan-300' : 'text-slate-200'}`}
                  >
                    {stage.title}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {stage.completed ? 'Concluída' : 'Pendente'}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Stage Detail Workstation */}
      {currentStage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Checklist column (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-md">
              <CardHeader className="pb-3 border-b border-slate-800/80">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-mono font-bold text-cyan-400">
                      Etapa 0{currentStage.order} de 07
                    </span>
                    <CardTitle className="text-xl text-white mt-1">{currentStage.title}</CardTitle>
                    <CardDescription className="text-xs text-slate-400 mt-1">
                      {currentStage.description}
                    </CardDescription>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handleToggleStageCompleted(!currentStage.completed)}
                    className={
                      currentStage.completed
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                    }
                  >
                    {currentStage.completed ? 'Reabrir Etapa' : 'Concluir Etapa'}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
                  <span className="font-semibold text-slate-300">Checklist de Execução</span>
                  <span>
                    {currentStage.checklist.filter((i) => i.completed).length} de{' '}
                    {currentStage.checklist.length} concluídos
                  </span>
                </div>

                <div className="space-y-2">
                  {currentStage.checklist.map((item, idx) => (
                    <label
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                        item.completed
                          ? 'bg-slate-950/40 border-emerald-900/40 text-slate-300'
                          : 'bg-slate-950/80 border-slate-800 hover:border-cyan-500/40 text-slate-100'
                      }`}
                    >
                      <Checkbox
                        checked={item.completed}
                        onCheckedChange={() => handleToggleChecklistItem(idx)}
                        className="mt-0.5 border-slate-600 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                      />
                      <span
                        className={`text-xs leading-relaxed ${item.completed ? 'line-through text-slate-500' : ''}`}
                      >
                        {item.text}
                      </span>
                    </label>
                  ))}
                </div>

                {/* Next stage quick trigger */}
                {selectedStageOrder < 7 && (
                  <div className="pt-4 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedStageOrder((prev) => prev + 1)}
                      className="text-xs text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                    >
                      Ir para Etapa {selectedStageOrder + 1}: {STAGES_ORDER[selectedStageOrder]}
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Notes and Insights column (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-md h-full flex flex-col">
              <CardHeader className="pb-3 border-b border-slate-800/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-cyan-400" />
                    <CardTitle className="text-sm font-semibold text-white">
                      Notas & Decisões da Etapa
                    </CardTitle>
                  </div>
                  <Button
                    size="sm"
                    disabled={isSavingNotes}
                    onClick={handleSaveNotes}
                    className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs h-7 px-3 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                  >
                    <Save className="w-3.5 h-3.5 mr-1" />
                    {isSavingNotes ? 'Salvando...' : 'Salvar'}
                  </Button>
                </div>
                <CardDescription className="text-[11px] text-slate-400">
                  Documente aprendizados, links de referências, roteiros e decisões para consulta
                  pelo agente de IA.
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-4 flex-1 flex flex-col">
                <Textarea
                  placeholder={`Anote insights e diretrizes da etapa de ${currentStage.title}...`}
                  value={stageNotes[currentStage.id] || ''}
                  onChange={(e) =>
                    setStageNotes({
                      ...stageNotes,
                      [currentStage.id]: e.target.value,
                    })
                  }
                  className="flex-1 min-h-[220px] bg-slate-950/70 border-slate-800 text-xs sm:text-sm text-slate-200 placeholder:text-slate-600 focus:border-cyan-500 resize-none font-mono leading-relaxed"
                />

                <div className="mt-4 p-3 rounded-lg bg-purple-950/20 border border-purple-800/30 text-[11px] text-purple-300 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <span>
                    A <strong>Estrategista IA</strong> lê estas notas para sugerir ajustes pontuais
                    e responder às suas dúvidas no Chat!
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
