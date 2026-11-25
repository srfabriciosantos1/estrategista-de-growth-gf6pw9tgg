import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PILLARS } from '@/lib/growthSystemData'

export default function PillarsSection() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        Os 9 pilares do Growth System, cada um com propósito, desenho e indicadores. Indicadores
        marcados como <span className="text-orange-300 font-medium">"começar a medir"</span> não
        existem hoje — nunca recebem dado histórico inventado.
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {PILLARS.map((p) => (
          <Card key={p.number} className="bg-slate-900/60 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                  {p.number}
                </span>
                {p.name}
              </CardTitle>
              <p className="text-xs text-slate-400">{p.purpose}</p>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ul className="space-y-1">
                {p.design.map((item, i) => (
                  <li key={i} className="text-xs text-slate-300 flex items-start gap-1.5">
                    <span className="text-emerald-500 mt-0.5">▸</span>
                    {item}
                  </li>
                ))}
              </ul>
              {p.kpis.length > 0 && (
                <div className="space-y-2 border-t border-slate-800 pt-2">
                  {p.kpis.map((k) => (
                    <div key={k.name} className="text-xs space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-slate-200">{k.name}</span>
                        <Badge
                          variant="outline"
                          className="border-slate-700 text-slate-400 text-[10px]"
                        >
                          {k.area}
                        </Badge>
                        {!k.existsToday && (
                          <Badge className="bg-orange-500/15 text-orange-300 border-orange-500/30 text-[10px]">
                            começar a medir
                          </Badge>
                        )}
                      </div>
                      <p className="text-slate-400">{k.meaning}</p>
                      <p className="text-slate-500 font-mono">{k.formula}</p>
                      <p className="text-slate-500">Periodicidade: {k.cadence}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
