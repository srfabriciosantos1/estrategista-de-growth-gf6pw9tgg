import { useEffect, useState } from 'react'
import {
  BookOpen,
  ClipboardList,
  GaugeCircle,
  Layers,
  ListChecks,
  ScrollText,
  Target,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  buildIdentity,
  DIMENSIONS,
  PILLARS,
  SCENARIOS,
  GOAL_NOTE,
  PHASES,
} from '@/lib/growthSystemData'
import { listKnowledge, listDecisions, listGaps } from '@/services/growthSystem'
import type { DecisionRecord, GrowthGap } from '@/types/growth'

import DossierSection from '@/components/growth/DossierSection'
import DecisionMatrixSection from '@/components/growth/DecisionMatrixSection'
import DiagnosisSection from '@/components/growth/DiagnosisSection'
import PillarsSection from '@/components/growth/PillarsSection'
import GoalsSection from '@/components/growth/GoalsSection'
import ExecutionPlanSection from '@/components/growth/ExecutionPlanSection'
import GapsSection from '@/components/growth/GapsSection'

const TABS = [
  { id: 'dossie', label: 'Dossiê Estratégico', icon: ScrollText },
  { id: 'decisoes', label: 'Matriz de Decisões', icon: ClipboardList },
  { id: 'diagnostico', label: 'Diagnóstico de Growth', icon: GaugeCircle },
  { id: 'pilares', label: 'Growth System', icon: Layers },
  { id: 'metas', label: 'Metas e Cenários', icon: Target },
  { id: 'plano', label: 'Plano de Execução', icon: ListChecks },
  { id: 'lacunas', label: 'Lacunas e Pendências', icon: BookOpen },
]

export default function GrowthSystemPage() {
  const [gaps, setGaps] = useState<GrowthGap[]>([])
  const [decisions, setDecisions] = useState<DecisionRecord[]>([])
  const [knowledgeCount, setKnowledgeCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([listGaps(), listDecisions(), listKnowledge()])
      .then(([g, d, k]) => {
        if (cancelled) return
        setGaps(g)
        setDecisions(d)
        setKnowledgeCount(k.length)
        setLoading(false)
      })
      .catch(() => setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  const reloadDecisions = () => {
    listDecisions().then(setDecisions)
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-100">Growth System</h1>
        <p className="text-sm text-slate-400">
          Reconstrução estratégica da Maestria Conjugal a partir do Projeto Maestria — transcrição
          integral das conversas. {knowledgeCount} registros de conhecimento • {decisions.length}{' '}
          decisões catalogadas • {gaps.filter((g) => !g.resolved).length} pendências abertas
        </p>
      </header>

      <Tabs defaultValue="dossie" className="space-y-6">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-slate-900/60 border border-slate-800">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="data-[state=active]:bg-slate-800 data-[state=active]:text-slate-100 text-slate-400"
            >
              <t.icon className="h-4 w-4 mr-1.5" />
              {t.label}
              {t.id === 'lacunas' && !loading && (
                <span className="ml-1.5 rounded-full bg-orange-500/20 text-orange-300 px-1.5 text-xs">
                  {gaps.filter((g) => !g.resolved).length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="dossie">
          <DossierSection />
        </TabsContent>
        <TabsContent value="decisoes">
          <DecisionMatrixSection decisions={decisions} onCountChange={reloadDecisions} />
        </TabsContent>
        <TabsContent value="diagnostico">
          <DiagnosisSection />
        </TabsContent>
        <TabsContent value="pilares">
          <PillarsSection />
        </TabsContent>
        <TabsContent value="metas">
          <GoalsSection />
        </TabsContent>
        <TabsContent value="plano">
          <ExecutionPlanSection />
        </TabsContent>
        <TabsContent value="lacunas">
          <GapsSection gaps={gaps} onGapsChange={setGaps} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
