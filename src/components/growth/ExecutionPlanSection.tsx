import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { PHASES } from '@/lib/growthSystemData'

const PRIORITY_STYLES: Record<string, string> = {
  alta: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  média: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  baixa: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

export default function ExecutionPlanSection() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        4 fases com ações priorizadas. Regra do proprietário: não escalar processo não validado;
        priorizar maior impacto com menor custo/complexidade.
      </p>
      <Accordion type="single" collapsible className="space-y-3">
        {PHASES.map((phase) => (
          <AccordionItem
            key={phase.number}
            value={`fase-${phase.number}`}
            className="rounded-lg border border-slate-800 bg-slate-900/60 px-4"
          >
            <AccordionTrigger className="text-slate-100 hover:no-underline">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/15 text-xs font-bold text-blue-300 border border-blue-500/30">
                  {phase.number}
                </span>
                Fase {phase.number} — {phase.name}
              </span>
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pb-4">
              <p className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">Objetivo da fase: </span>
                {phase.goal}
              </p>
              <p className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">Regra: </span>
                {phase.rule}
              </p>
              <div className="space-y-3">
                {phase.actions.map((a, i) => (
                  <div
                    key={i}
                    className="rounded-md border border-slate-800 bg-slate-950/40 p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        className={PRIORITY_STYLES[a.priority]}
                      >{`Prioridade ${a.priority}`}</Badge>
                      <span className="text-sm font-medium text-slate-100">{a.objective}</span>
                      <span className="ml-auto text-xs text-slate-500">{a.deadline}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      <span className="font-medium text-slate-300">Justificativa: </span>
                      {a.rationale}
                    </p>
                    <p className="text-xs text-slate-400">
                      <span className="font-medium text-slate-300">Indicador de sucesso: </span>
                      {a.successIndicator}
                    </p>
                    <p className="text-xs text-slate-400">
                      <span className="font-medium text-slate-300">Dependências: </span>
                      {a.dependencies}
                    </p>
                    <p className="text-xs text-slate-400">
                      <span className="font-medium text-emerald-400">Conclusão quando: </span>
                      {a.doneWhen}
                    </p>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
