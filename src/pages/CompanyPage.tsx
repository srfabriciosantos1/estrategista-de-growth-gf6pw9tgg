import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Save, Building2, Package, Users, Route, Ban, Sparkles, HelpCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useCompanyContext, CompanyForm } from '@/hooks/useCompanyContext'
import ProductLadderEditor from './CompanyPage/ProductLadderEditor'

const ARM_BADGE: Record<string, { label: string; className: string }> = {
  foco: { label: 'Foco atual', className: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40' },
  ativo: { label: 'Ativo', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  futuro: { label: 'Futuro', className: 'bg-slate-700/40 text-slate-300 border-slate-600/60' },
}

/** Chips list editor (um campo de texto que adiciona itens em Enter ou vírgula). */
function ChipsField({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string
  values: string[]
  onChange: (v: string[]) => void
  placeholder: string
}) {
  const [draft, setDraft] = useState('')

  const commit = () => {
    const parts = draft
      .split(/[,\n]/)
      .map((p) => p.trim())
      .filter(Boolean)
    if (parts.length) onChange([...values, ...parts])
    setDraft('')
  }

  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-slate-300 font-medium">{label}</Label>
      <div className="flex flex-wrap gap-1.5 mb-1.5">
        {values.map((v, i) => (
          <Badge
            key={i}
            variant="outline"
            className="bg-slate-800/50 border-slate-700 text-slate-200 text-[11px] py-1 pl-2.5 pr-1 flex items-center gap-1"
          >
            {v}
            <button
              type="button"
              aria-label={`Remover ${v}`}
              onClick={() => onChange(values.filter((_, j) => j !== i))}
              className="text-slate-500 hover:text-red-400 rounded-full focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
            >
              ✕
            </button>
          </Badge>
        ))}
      </div>
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          }
        }}
        onBlur={commit}
        placeholder={placeholder}
        className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 text-sm"
      />
    </div>
  )
}

export default function CompanyPage() {
  const { form, setForm, loading, saving, save } = useCompanyContext()
  const [initial, setInitial] = useState<CompanyForm | null>(null)

  useEffect(() => {
    if (!loading && !initial) setInitial(form)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  const set = <K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const handleSave = async () => {
    try {
      await save()
      setInitial(form)
      toast.success('Minha Empresa salva com sucesso!')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar o contexto da empresa.')
    }
  }

  const updateArm = (idx: number, key: 'name' | 'status' | 'focus', value: string) =>
    set(
      'arms',
      form.arms.map((a, i) => (i === idx ? { ...a, [key]: value } : a)),
    )

  const updateProduct = (
    listKey: 'products' | 'lead_magnets',
    idx: number,
    key: 'name' | 'description',
    value: string,
  ) =>
    set(
      listKey,
      form[listKey].map((p, i) => (i === idx ? { ...p, [key]: value } : p)),
    )

  const updateGate = (idx: number, key: 'field' | 'value', value: string) =>
    set(
      'gate_fields',
      form.gate_fields.map((g, i) => (i === idx ? { ...g, [key]: value } : g)),
    )

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-8 space-y-4">
        <div className="h-8 w-64 rounded bg-slate-800/60 animate-pulse" />
        <div className="h-40 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Minha Empresa</h1>
            <p className="text-xs text-slate-400">
              Maestria Educação — braços, produtos, ICP e escada. Base de conhecimento da
              Estrategista IA.
            </p>
          </div>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving || loading}
          className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-[0_0_20px_rgba(6,182,212,0.4)]"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? 'Salvando...' : 'Salvar tudo'}
        </Button>
      </div>

      {/* Braços */}
      <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl">
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <Route className="w-4 h-4 text-cyan-400" />
            Braços da Maestria Educação
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Status de cada braço: Foco atual, Ativo ou Futuro.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {form.arms.map((arm, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-xl border space-y-2.5 ${
                arm.status === 'foco'
                  ? 'bg-cyan-950/20 border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                  : 'bg-slate-950/40 border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <Input
                  aria-label={`Nome do braço ${idx + 1}`}
                  value={arm.name}
                  onChange={(e) => updateArm(idx, 'name', e.target.value)}
                  className="bg-slate-950/60 border-slate-800 text-slate-100 font-semibold focus:border-cyan-500"
                />
                <Badge className={ARM_BADGE[arm.status]?.className || ARM_BADGE.futuro.className}>
                  {ARM_BADGE[arm.status]?.label || 'Futuro'}
                </Badge>
              </div>
              <Input
                aria-label={`Descrição do braço ${arm.name}`}
                value={arm.focus}
                onChange={(e) => updateArm(idx, 'focus', e.target.value)}
                placeholder="Descrição do braço"
                className="bg-slate-950/60 border-slate-800 text-slate-300 text-xs focus:border-cyan-500"
              />
              <div className="flex gap-1.5">
                {(['foco', 'ativo', 'futuro'] as const).map((st) => (
                  <Button
                    key={st}
                    type="button"
                    size="sm"
                    variant={arm.status === st ? 'default' : 'outline'}
                    onClick={() => updateArm(idx, 'status', st)}
                    className={`text-[11px] h-7 px-2.5 ${
                      arm.status === st
                        ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    {ARM_BADGE[st].label}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Produtos + Iscas */}
      <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl">
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-cyan-400" />
            Catálogo — Braço Maestria Conjugal
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Produtos e iscas digitais do braço em foco.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Produtos</p>
            {form.products.map((p, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2"
              >
                <Input
                  aria-label={`Nome do produto ${idx + 1}`}
                  value={p.name}
                  onChange={(e) => updateProduct('products', idx, 'name', e.target.value)}
                  className="bg-slate-950/60 border-slate-800 text-slate-100 font-semibold focus:border-cyan-500"
                />
                <Textarea
                  aria-label={`Descrição do produto ${p.name}`}
                  rows={2}
                  value={p.description}
                  onChange={(e) => updateProduct('products', idx, 'description', e.target.value)}
                  className="bg-slate-950/60 border-slate-800 text-slate-300 text-xs focus:border-cyan-500 resize-none"
                />
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
              Iscas digitais
            </p>
            {form.lead_magnets.map((p, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2"
              >
                <Input
                  aria-label={`Nome da isca ${idx + 1}`}
                  value={p.name}
                  onChange={(e) => updateProduct('lead_magnets', idx, 'name', e.target.value)}
                  className="bg-slate-950/60 border-slate-800 text-slate-100 font-semibold focus:border-cyan-500"
                />
                <Textarea
                  aria-label={`Descrição da isca ${p.name}`}
                  rows={2}
                  value={p.description}
                  onChange={(e) =>
                    updateProduct('lead_magnets', idx, 'description', e.target.value)
                  }
                  className="bg-slate-950/60 border-slate-800 text-slate-300 text-xs focus:border-cyan-500 resize-none"
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ICP 1.1 */}
      <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl">
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            ICP — Versão 1.1
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Cliente ideal do braço Maestria Conjugal, usado como guia pela Estrategista IA.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-300 font-medium">Descrição do ICP</Label>
            <Textarea
              rows={4}
              aria-label="Descrição do ICP"
              value={form.icp_description}
              onChange={(e) => set('icp_description', e.target.value)}
              className="bg-slate-950/60 border-slate-800 text-slate-100 focus:border-cyan-500 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ChipsField
              label="Sintomas observados"
              values={form.icp_symptoms}
              onChange={(v) => set('icp_symptoms', v)}
              placeholder="Ex: Discussões recorrentes (Enter para adicionar)"
            />
            <ChipsField
              label="Estado desejado"
              values={form.icp_desired_state}
              onChange={(v) => set('icp_desired_state', v)}
              placeholder="Ex: Conversar sem destruir a relação"
            />
            <ChipsField
              label="Perfil ideal"
              values={form.icp_ideal_profile}
              onChange={(v) => set('icp_ideal_profile', v)}
              placeholder="Ex: Aceitam mudanças"
            />
            <ChipsField
              label="Não indicado (exclusões)"
              values={form.icp_not_indicated}
              onChange={(v) => set('icp_not_indicated', v)}
              placeholder="Ex: Risco imediato à segurança"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300 font-medium">Problema central</Label>
              <Input
                value={form.icp_core_problem}
                onChange={(e) => set('icp_core_problem', e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 focus:border-cyan-500"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300 font-medium">Condição essencial</Label>
              <Input
                value={form.icp_essential_condition}
                onChange={(e) => set('icp_essential_condition', e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 focus:border-cyan-500"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
              <Ban className="w-3.5 h-3.5 text-red-400" />
              Observação de proteção (Fabrício, cliente e empresa)
            </Label>
            <Textarea
              rows={2}
              aria-label="Observação de proteção"
              value={form.icp_exclusions}
              onChange={(e) => set('icp_exclusions', e.target.value)}
              className="bg-slate-950/60 border-slate-800 text-slate-100 focus:border-cyan-500 text-sm resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Gate 1.2 */}
      <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl">
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="text-lg text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            Gate 1.2 — Definições do ICP
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Mercado, nicho, recorte, problema dominante e demais critérios.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {form.gate_fields.map((g, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                aria-label={`Rótulo do critério ${g.field || idx + 1}`}
                value={g.field}
                onChange={(e) => updateGate(idx, 'field', e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-300 text-xs font-semibold w-40 shrink-0 focus:border-cyan-500"
              />
              <Input
                aria-label={`Valor de ${g.field}`}
                value={g.value}
                onChange={(e) => updateGate(idx, 'value', e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 text-sm focus:border-cyan-500"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Escada */}
      <ProductLadderEditor
        ladder={form.product_ladder}
        onChange={(ladder) => set('product_ladder', ladder)}
      />
    </div>
  )
}
