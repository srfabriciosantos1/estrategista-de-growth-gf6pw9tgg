import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { createStrategy } from '@/services/strategies'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { ArrowLeft, Sparkles, Target, User, Package, Trophy, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

export default function NewStrategy() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [name, setName] = useState('')
  const [expert, setExpert] = useState(user?.name || '')
  const [niche, setNiche] = useState('')
  const [offer, setOffer] = useState('')
  const [objective, setObjective] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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
    setName('Estratégia de Escala B2B Tech')
    setExpert(user?.name || 'Dr. Leonardo Paiva')
    setNiche('Consultoria de IA e Automação de Processos Empresariais')
    setOffer('Implementação de IA Generativa Customizada para Médias Empresas (Ticket R$ 35k)')
    setObjective(
      'Fechar 6 novos clientes corporativos no trimestre e atingir R$ 210k em faturamento',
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
                Cadastre o item central: expert, nicho, oferta e objetivo para iniciar o ciclo de 7
                etapas.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-5">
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
                placeholder="Ex: Escala High-Ticket 2026 / Lançamento de Mentoria"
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
                placeholder="Ex: Fabrício Santos / Dra. Ana Paula"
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
                placeholder="Ex: Medicina Integrativa para Executivos / Finanças para Clínicas"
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
                placeholder="Descreva o entregável, formato (mentoria, consultoria, curso) e valor percibido da oferta..."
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
                placeholder="Ex: Atingir 50k seguidores e 20 mentorados no semestre..."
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
                  1. Posicionamento → 2. Planejamento → 3. Produção → 4. Distribuição → 5.
                  Crescimento → 6. Conversão → 7. Análise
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
