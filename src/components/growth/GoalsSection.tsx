import { AlertTriangle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SCENARIOS, GOAL_NOTE } from '@/lib/growthSystemData'

export default function GoalsSection() {
  return (
    <div className="space-y-4">
      <Card className="bg-orange-500/5 border-orange-500/30">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-orange-300">
            <AlertTriangle className="h-4 w-4" />
            Meta de referência — R$ 1 milhão mensais de lucro
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-orange-100/80">{GOAL_NOTE}</CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-3">
        {SCENARIOS.map((s) => (
          <Card key={s.name} className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-slate-100">
                Cenário {s.name}
              </CardTitle>
              <p className="text-xs text-slate-400">{s.premise}</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5">
                {s.assumptions.map((a, i) => (
                  <li key={i} className="text-xs text-slate-300 flex items-start gap-1.5">
                    <span className="text-slate-600 mt-0.5">•</span>
                    {a}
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
