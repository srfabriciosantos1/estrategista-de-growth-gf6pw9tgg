import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LadderStep } from '@/types/company'

interface Props {
  ladder: LadderStep[]
  onChange: (ladder: LadderStep[]) => void
}

/** Escada de produtos como visual em degraus (timeline vertical editável). */
export default function ProductLadderEditor({ ladder, onChange }: Props) {
  const updateStep = (idx: number, patch: Partial<LadderStep>) => {
    const next = ladder.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    onChange(next)
  }

  const removeStep = (idx: number) => {
    onChange(ladder.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step: i + 1 })))
  }

  const addStep = () => {
    onChange([...ladder, { step: ladder.length + 1, name: '', detail: '' }])
  }

  return (
    <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl">
      <CardHeader className="border-b border-slate-800/80 pb-4">
        <CardTitle className="text-lg text-white">Escada de Produtos</CardTitle>
        <CardDescription className="text-xs text-slate-400">
          Do conteúdo gratuito ao topo da escada — arraste o visual mental de degraus. Edite nomes e
          detalhes; adicione ou remova degraus livremente.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <ol className="relative space-y-3">
          {ladder.map((s, idx) => (
            <li key={idx} className="flex gap-3 items-start">
              <div className="flex flex-col items-center pt-1">
                <div className="w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center text-cyan-300 text-xs font-bold shrink-0 shadow-[0_0_10px_rgba(6,182,212,0.3)]">
                  {s.step}
                </div>
                {idx < ladder.length - 1 && (
                  <div className="w-px h-6 bg-gradient-to-b from-cyan-500/50 to-slate-800 mt-1" />
                )}
              </div>
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] gap-2">
                <Input
                  aria-label={`Nome do degrau ${s.step}`}
                  value={s.name}
                  onChange={(e) => updateStep(idx, { name: e.target.value })}
                  placeholder="Ex: Conteúdo gratuito"
                  className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                />
                <Input
                  aria-label={`Detalhe do degrau ${s.step}`}
                  value={s.detail}
                  onChange={(e) => updateStep(idx, { detail: e.target.value })}
                  placeholder="Ex: Redes, lives, aulas e palestras"
                  className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 text-sm"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover degrau ${s.step}`}
                  onClick={() => removeStep(idx)}
                  className="text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addStep}
          className="mt-4 border-slate-800 bg-slate-900/60 text-cyan-400 hover:text-cyan-300 hover:bg-slate-800"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Adicionar degrau
        </Button>
      </CardContent>
    </Card>
  )
}
