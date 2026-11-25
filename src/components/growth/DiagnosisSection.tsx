import { Layers, Target, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DIMENSIONS, PILLARS, SCENARIOS, GOAL_NOTE, PHASES } from '@/lib/growthSystemData'
import { cn } from '@/lib/utils'

function scoreColor(score: number): string {
  if (score <= 2) return 'text-rose-400 bg-rose-500/15 border-rose-500/30'
  if (score === 3) return 'text-yellow-300 bg-yellow-500/15 border-yellow-500/30'
  if (score === 4) return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
  return 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30'
}

export default function DiagnosisSection() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        15 dimensões de maturidade (nota 1-5, estimativa documentada a partir do histórico — não
        medição). Gargalos separados em{' '}
        <span className="text-rose-400 font-medium">comprovado</span> e{' '}
        <span className="text-yellow-300 font-medium">risco potencial</span>.
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {DIMENSIONS.map((d) => (
          <Card key={d.name} className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm font-medium text-slate-200">
                {d.name}
                <span
                  className={cn(
                    'inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold',
                    scoreColor(d.score),
                  )}
                >
                  {d.score}/5
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-slate-300">{d.evidence}</p>
              <ul className="space-y-1">
                {d.bottlenecks.map((b, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs">
                    <Badge
                      className={
                        b.kind === 'comprovado'
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30 shrink-0'
                          : 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30 shrink-0'
                      }
                    >
                      {b.kind === 'comprovado' ? 'Comprovado' : 'Risco potencial'}
                    </Badge>
                    <span className="text-slate-300">{b.text}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
