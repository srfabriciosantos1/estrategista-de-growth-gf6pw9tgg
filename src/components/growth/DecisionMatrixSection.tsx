import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DECISION_LABELS, DECISION_PILL_STYLES, DECISION_CLASSIFICATIONS } from '@/types/growth'
import type { DecisionClassification, DecisionRecord } from '@/types/growth'
import { createDecision, updateDecision, deleteDecision } from '@/services/growthSystem'

const CLASSIFICATION_OPTIONS = DECISION_CLASSIFICATIONS.map((c) => ({
  value: c,
  label: DECISION_LABELS[c],
}))

interface FormState {
  subject: string
  decision: string
  classification: DecisionClassification
  period: string
  context: string
  current_status: string
  growth_consequence: string
}

const EMPTY: FormState = {
  subject: '',
  decision: '',
  classification: 'vigente',
  period: '',
  context: '',
  current_status: '',
  growth_consequence: '',
}

export default function DecisionMatrixSection({
  decisions,
  onCountChange,
}: {
  decisions: DecisionRecord[]
  onCountChange?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DecisionRecord | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [filter, setFilter] = useState<DecisionClassification | 'all'>('all')

  const visible =
    filter === 'all' ? decisions : decisions.filter((d) => d.classification === filter)

  function openNew() {
    setEditing(null)
    setForm(EMPTY)
    setOpen(true)
  }

  function openEdit(d: DecisionRecord) {
    setEditing(d)
    setForm({
      subject: d.subject,
      decision: d.decision,
      classification: d.classification,
      period: d.period,
      context: d.context,
      current_status: d.current_status,
      growth_consequence: d.growth_consequence,
    })
    setOpen(true)
  }

  async function handleSave() {
    if (!form.subject.trim() || !form.decision.trim()) return
    if (editing) {
      await updateDecision(editing.id, form)
    } else {
      await createDecision(form)
    }
    setOpen(false)
    onCountChange?.()
  }

  async function handleDelete(d: DecisionRecord) {
    if (!window.confirm(`Excluir a decisão "${d.subject}"?`)) return
    await deleteDecision(d.id)
    onCountChange?.()
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400">
          Consolidada a partir do histórico com as regras de interpretação: a classificação reflete
          o estado vigente após análise, não a menção mais recente automaticamente.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={filter}
            onValueChange={(v) => setFilter(v as DecisionClassification | 'all')}
          >
            <SelectTrigger className="w-48 bg-slate-900/60 border-slate-800">
              <SelectValue placeholder="Filtrar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as classificações</SelectItem>
              {CLASSIFICATION_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={openNew} className="bg-emerald-600 hover:bg-emerald-500 text-white">
            <Plus className="h-4 w-4 mr-1" /> Nova decisão
          </Button>
        </div>
      </div>

      {visible.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
          <ClipboardList className="mx-auto mb-2 h-8 w-8 text-slate-600" />
          Nenhuma decisão nesta classificação.
        </div>
      )}

      <div className="space-y-3">
        {visible.map((d) => (
          <article
            key={d.id}
            className="rounded-lg border border-slate-800 bg-slate-900/40 p-4 space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  DECISION_PILL_STYLES[d.classification]
                }`}
              >
                {DECISION_LABELS[d.classification]}
              </span>
              <h3 className="font-semibold text-slate-100">{d.subject}</h3>
              {d.period && <span className="text-xs text-slate-500">{d.period}</span>}
              <div className="ml-auto flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEdit(d)}
                  aria-label={`Editar decisão ${d.subject}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(d)}
                  aria-label={`Excluir decisão ${d.subject}`}
                >
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </div>
            <p className="text-sm text-slate-200">{d.decision}</p>
            {d.context && (
              <p className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">Contexto: </span>
                {d.context}
              </p>
            )}
            {d.current_status && (
              <p className="text-xs text-slate-400">
                <span className="font-medium text-slate-300">Situação atual: </span>
                {d.current_status}
              </p>
            )}
            {d.growth_consequence && (
              <p className="text-xs text-slate-400">
                <span className="font-medium text-emerald-400">Consequência para o growth: </span>
                {d.growth_consequence}
              </p>
            )}
            {d.source && <p className="text-xs text-slate-600">Fonte: {d.source}</p>}
          </article>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar decisão' : 'Nova decisão'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="d-subject">Assunto</Label>
              <Input
                id="d-subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-decision">Decisão</Label>
              <Textarea
                id="d-decision"
                value={form.decision}
                onChange={(e) => setForm({ ...form, decision: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="d-class">Classificação</Label>
                <Select
                  value={form.classification}
                  onValueChange={(v) =>
                    setForm({ ...form, classification: v as DecisionClassification })
                  }
                >
                  <SelectTrigger id="d-class" className="bg-slate-900/60 border-slate-800">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLASSIFICATION_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="d-period">Período</Label>
                <Input
                  id="d-period"
                  value={form.period}
                  onChange={(e) => setForm({ ...form, period: e.target.value })}
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-context">Contexto</Label>
              <Textarea
                id="d-context"
                value={form.context}
                onChange={(e) => setForm({ ...form, context: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-status">Situação atual</Label>
              <Textarea
                id="d-status"
                value={form.current_status}
                onChange={(e) => setForm({ ...form, current_status: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-growth">Consequência para o growth</Label>
              <Textarea
                id="d-growth"
                value={form.growth_consequence}
                onChange={(e) => setForm({ ...form, growth_consequence: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
              disabled={!form.subject.trim() || !form.decision.trim()}
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
