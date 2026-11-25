import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { createStrategy } from '@/services/strategies'
import { getCompanyContext } from '@/services/company'
import { buildPositioningNotes } from '@/lib/maestriaDefaults'
import { CompanyContextRecord } from '@/types/company'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import {
  ArrowLeft,
  Sparkles,
  Target,
  User,
  Package,
  Trophy,
  CheckCircle2,
  Building2,
} from 'lucide-react'
import { toast } from 'sonner'

export default function NewStrategy() {
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Nova Estratégia | Estrategista de Growth'
  }, [])

  const [name, setName] = useState('')
  const [expert, setExpert] = useState(user?.name || '')
  const [niche, setNiche] = useState('')
  const [offer, setOffer] = useState('')
  const [objective, setObjective] = useState('')
  const [companyArm, setCompanyArm] = useState('')
  const [companyProduct, setCompanyProduct] = useState('')
  const [company, setCompany] = useState<CompanyContextRecord | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    getCompanyContext()
      .then((ctx) => {
        if (!active) return
        setCompany(ctx)
        const focusArm = ctx.arms.find((a) => a.status === 'foco') || ctx.arms[0]
        if (focusArm) setCompanyArm(focusArm.name)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const focusedArm = company?.arms.find((a) => a.name === companyArm)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !expert.trim() || !niche.trim() || !offer.trim() || !objective.trim()) {
      toast.error('Preencha todos os campos fundamentais da estratégia.')
      return
    }

    setIsSubmitting(true)
    try {
      const created = await createStrategy({
        name: name.trim(),
        expert: expert.trim(),
        niche: niche.trim(),
        offer: offer.trim(),
        objective: objective.trim(),
        company_arm: companyArm || undefined,
        company_product: companyProduct || undefined,
        positioning_notes: company
          ? buildPositioningNotes({
              icp_description: company.icp_description,
              icp_core_problem: company.icp_core_problem,
              icp_essential_condition: company.icp_essential_condition,
              icp_not_indicated: company.icp_not_indicated,
              gate_fields: company.gate_fields,
              product_ladder: company.product_ladder,
            })
          : undefined,
      })
      toast.success('Estratégia criada com sucesso! 7 etapas inicializadas.')
      navigate(`/estrategias/${created.id}`)
    } catch (err: any) {
      toast.error(err.message || 'Erro ao criar estratégia.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleFillDemo = () => {
    setName('Lançamento Jornada Maestria Conjugal')
    setExpert(user?.name || 'Fabrício Santos')
    setNiche('Casamentos cristãos em conflito que ainda querem restaurar a relação')
    setOffer(
      'Jornada Maestria Conjugal — mentoria em grupo, ao vivo e online, para casais que querem conversar sem destruir a relação',
    )
    setObjective(
      'Preencher a próxima turma da Jornada via escada: conteúdo gratuito → iscas (MAPA dos conflitos) → Curso MAPA → Jornada',
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-2">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild className="text-slate-400 hover:text-white">
          <Link to="/estrategias">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Voltar para Estratégias
          </Link>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleFillDemo}
          className="border-slate-800 bg-slate-900/60 text-cyan-400 hover:text-cyan-300 hover:bg-slate-800 text-xs flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Preencher com Dados Exemplo
        </Button>
      </div>

      <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl shadow-2xl">
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-xl text-white">Nova Estratégia de Growth</CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Escolha o braço e o produto da Maestria, defina expert, nicho, oferta e objetivo
                para iniciar o ciclo de 7 etapas.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Braço + Produto da Maestria */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="strat-arm"
                  className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  Braço da Maestria <span className="text-cyan-400">*</span>
                </Label>
                <Select value={companyArm} onValueChange={setCompanyArm}>
                  <SelectTrigger
                    id="strat-arm"
                    className="bg-slate-950/60 border-slate-800 text-slate-100 focus:border-cyan-500"
                  >
                    <SelectValue placeholder="Selecione o braço" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800">
                    {(company?.arms || []).map((a) => (
                      <SelectItem key={a.name} value={a.name}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {focusedArm && (
                  <Badge
                    className={`text-[10px] ${
                      focusedArm.status === 'foco'
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                        : focusedArm.status === 'ativo'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-700/40 text-slate-300 border-slate-600/60'
                    }`}
                  >
                    {focusedArm.status === 'foco'
                      ? 'Foco atual'
                      : focusedArm.status === 'ativo'
                        ? 'Ativo'
                        : 'Futuro'}
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="strat-product"
                  className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
                >
                  <Package className="w-3.5 h-3.5 text-slate-400" />
                  Produto / Isca da Maestria <span className="text-cyan-400">*</span>
                </Label>
                <Select value={companyProduct} onValueChange={setCompanyProduct}>
                  <SelectTrigger
                    id="strat-product"
                    className="bg-slate-950/60 border-slate-800 text-slate-100 focus:border-cyan-500"
                  >
                    <SelectValue placeholder="Selecione o produto ou isca" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800">
                    {(company?.products || []).map((p) => (
                      <SelectItem key={`p-${p.name}`} value={p.name}>
                        {p.name}
                      </SelectItem>
                    ))}
                    {(company?.lead_magnets || []).map((p) => (
                      <SelectItem key={`l-${p.name}`} value={p.name}>
                        {p.name} (isca)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Strategy Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="strat-name"
                className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
              >
                Nome da Estratégia <span className="text-cyan-400">*</span>
              </Label>
              <Input
                id="strat-name"
                placeholder="Ex: Lançamento Jornada Maestria Conjugal"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                required
              />
            </div>

            {/* Expert Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="strat-expert"
                className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-slate-400" />
                Expert Responsável <span className="text-cyan-400">*</span>
              </Label>
              <Input
                id="strat-expert"
                placeholder="Ex: Fabrício Santos"
                value={expert}
                onChange={(e) => setExpert(e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                required
              />
            </div>

            {/* Niche */}
            <div className="space-y-1.5">
              <Label
                htmlFor="strat-niche"
                className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
              >
                <Target className="w-3.5 h-3.5 text-slate-400" />
                Nicho de Atuação <span className="text-cyan-400">*</span>
              </Label>
              <Input
                id="strat-niche"
                placeholder="Ex: Casais cristãos com conflitos recorrentes que ainda querem o casamento"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                required
              />
            </div>

            {/* Offer */}
            <div className="space-y-1.5">
              <Label
                htmlFor="strat-offer"
                className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
              >
                <Package className="w-3.5 h-3.5 text-slate-400" />
                Oferta Principal do Expert <span className="text-cyan-400">*</span>
              </Label>
              <Textarea
                id="strat-offer"
                rows={3}
                placeholder="Descreva o entregável, formato (curso, mentoria em grupo, mentoria personalizada) e valor percebido da oferta..."
                value={offer}
                onChange={(e) => setOffer(e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 resize-none text-sm"
                required
              />
            </div>

            {/* Objective */}
            <div className="space-y-1.5">
              <Label
                htmlFor="strat-objective"
                className="text-xs text-slate-300 font-medium flex items-center gap-1.5"
              >
                <Trophy className="w-3.5 h-3.5 text-slate-400" />
                Objetivo Central <span className="text-cyan-400">*</span>
              </Label>
              <Textarea
                id="strat-objective"
                rows={2}
                placeholder="Ex: Preencher a turma da Jornada com 30 casais no próximo trimestre..."
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 resize-none text-sm"
                required
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-200">
                  As 7 etapas serão geradas imediatamente:
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  1. Posicionamento (já vem com o guia ICP/Gate da Maestria) → 2. Planejamento → 3.
                  Produção → 4. Distribuição → 5. Crescimento → 6. Conversão → 7. Análise
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/estrategias')}
                className="text-slate-400 hover:text-white"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
              >
                {isSubmitting ? 'Gerando Etapas...' : 'Criar Estratégia & Ver Etapas'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
