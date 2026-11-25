import { useState } from 'react'
import { CheckCircle2, Circle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { gapKindLabel } from '@/lib/growthSystemData'
import { updateGap } from '@/services/growthSystem'
import type { GrowthGap } from '@/types/growth'

const KIND_STYLES: Record<GrowthGap['kind'], string> = {
  contradicao: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  ausente: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  confirmacao: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
}

export default function GapsSection({
  gaps,
  onGapsChange,
}: {
  gaps: GrowthGap[]
  onGapsChange: (gaps: GrowthGap[]) => void
}) {
  const [savingId, setSavingId] = useState<string | null>(null)

  async function toggle(gap: GrowthGap) {
    setSavingId(gap.id)
    const note = gap.resolved ? '' : gap.resolution_note || 'Confirmado pelo proprietário.'
    const ok = await updateGap(gap.id, { resolved: !gap.resolved, resolution_note: note })
    if (ok) {
      onGapsChange(
        gaps.map((g) =>
          g.id === gap.id ? { ...g, resolved: !gap.resolved, resolution_note: note } : g,
        ),
      )
    }
    setSavingId(null)
  }

  const open = gaps.filter((g) => !g.resolved)
  const done = gaps.filter((g) => g.resolved)

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        O que o documento <span className="font-medium text-slate-300">não responde</span> e precisa
        de confirmação do proprietário. Contradições insolúveis são registradas, nunca resolvidas
        por inferência.
      </p>

      <div className="space-y-2">
        {open.length === 0 && (
          <p className="rounded-lg border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-400">
            Nenhuma pendência aberta.
          </p>
        )}
        {open.map((g) => (
          <div
            key={g.id}
            className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/40 p-3"
          >
            <button
              onClick={() => toggle(g)}
              disabled={savingId === g.id}
              aria-label={`Marcar "${g.title}" como resolvido`}
              className="mt-0.5 text-slate-500 hover:text-emerald-400 disabled:opacity-50"
            >
              <Circle className="h-5 w-5" />
            </button>
            <div className="space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-100">{g.title}</span>
                <Badge className={KIND_STYLES[g.kind]}>{gapKindLabel(g.kind)}</Badge>
              </div>
              <p className="text-xs text-slate-400">{g.description}</p>
            </div>
          </div>
        ))}
      </div>

      {done.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-slate-300">Resolvidas</h3>
          {done.map((g) => (
            <div
              key={g.id}
              className="flex items-start gap-3 rounded-lg border border-emerald-900/50 bg-emerald-950/10 p-3"
            >
              <button
                onClick={() => toggle(g)}
                disabled={savingId === g.id}
                aria-label={`Reabrir "${g.title}"`}
                className="mt-0.5 text-emerald-400 hover:text-slate-500 disabled:opacity-50"
              >
                <CheckCircle2 className="h-5 w-5" />
              </button>
              <div className="space-y-1 flex-1">
                <span className="text-sm font-medium text-slate-400 line-through">{g.title}</span>
                {g.resolution_note && (
                  <p className="text-xs text-emerald-300/70">{g.resolution_note}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
