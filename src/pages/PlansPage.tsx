import React, { useState, useEffect } from 'react'
import { getCurrentSubscription, subscribePlan } from '@/services/growthExtras'
import { SubscriptionRecord } from '@/types/growth'
import { StatusPill } from '@/components/StatusPill'
import {
  CreditCard,
  Check,
  Sparkles,
  Zap,
  Crown,
  ShieldCheck,
  HelpCircle,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'

export default function PlansPage() {
  const [currentSub, setCurrentSub] = useState<SubscriptionRecord | null>(null)
  const [billing, setBilling] = useState<'mensal' | 'anual'>('mensal')
  const [isLoading, setIsLoading] = useState(true)

  // Demo Checkout Modal
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<
    'starter' | 'expert_pro' | 'growth_master' | null
  >(null)
  const [isSubscribing, setIsSubscribing] = useState(false)

  const fetchSub = async () => {
    setIsLoading(true)
    try {
      const sub = await getCurrentSubscription()
      setCurrentSub(sub)
    } catch {
      // ignore
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSub()
  }, [])

  const handleSubscribeDemo = async () => {
    if (!selectedPlanForModal) return
    setIsSubscribing(true)
    try {
      const sub = await subscribePlan(selectedPlanForModal, billing)
      setCurrentSub(sub)
      toast.success(`Plano ${selectedPlanForModal.toUpperCase()} ativado no modo de demonstração!`)
      setSelectedPlanForModal(null)
    } catch (err: any) {
      toast.error(err.message || 'Erro ao processar assinatura.')
    } finally {
      setIsSubscribing(false)
    }
  }

  const plans = [
    {
      id: 'starter' as const,
      name: 'Starter Expert',
      priceMonthly: 97,
      priceAnnual: 77, // per month equivalent
      badge: 'Iniciante',
      desc: 'Para experts que estão estruturando o posicionamento e primeira oferta.',
      features: [
        'Até 2 estratégias simultâneas',
        'Ciclo de 7 Etapas guiado',
        'Checklist e anotações completas',
        'Agenda com até 20 postagens/mês',
        'Acesso à Estrategista IA (30 msgs/dia)',
      ],
    },
    {
      id: 'expert_pro' as const,
      name: 'Expert Pro',
      priceMonthly: 197,
      priceAnnual: 157,
      badge: 'Mais Popular',
      popular: true,
      desc: 'Para criadores e líderes que buscam escala consistente e autoridade alta.',
      features: [
        'Estratégias ilimitadas',
        'Ciclo de 7 Etapas completo',
        'Agenda multicanal sem limite de posts',
        'Alerta automático "Pronta para Publicar"',
        'Acesso ilimitado à Estrategista IA Nativa',
        'Relatórios de métricas e engajamento',
        'Cadastro de todos os perfis de redes',
      ],
    },
    {
      id: 'growth_master' as const,
      name: 'Growth Master',
      priceMonthly: 397,
      priceAnnual: 317,
      badge: 'Consultorias & Agências',
      desc: 'Para quem gerencia múltiplos experts e ofertas com visão executiva.',
      features: [
        'Tudo do plano Expert Pro',
        'Múltiplos experts sob a mesma gestão',
        'Exportação de relatórios executivos',
        'Memória avançada de IA para personas complexas',
        'Prioridade máxima de suporte',
      ],
    },
  ]

  return (
    <div className="space-y-10 py-2 max-w-5xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Planos de Acesso do Expert
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Investimento para Escalar sua Autoridade
        </h1>

        <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
          Fluxo de assinatura em demonstração: sem cobrança real de cartão. Escolha o plano e
          experimente os recursos imediatos.
        </p>

        {/* Current status banner */}
        {currentSub && (
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-900/80 border border-emerald-500/30 text-xs text-slate-300">
            <span className="text-slate-400">Plano ativo no momento:</span>
            <span className="font-bold text-white uppercase">
              {currentSub.plan.replace('_', ' ')}
            </span>
            <StatusPill status={currentSub.status} size="sm" />
            <span className="text-slate-500">({currentSub.billing_cycle})</span>
          </div>
        )}

        {/* Billing Switch */}
        <div className="pt-4 flex items-center justify-center gap-3">
          <span
            className={`text-xs font-medium ${billing === 'mensal' ? 'text-white' : 'text-slate-500'}`}
          >
            Mensal
          </span>
          <button
            onClick={() => setBilling(billing === 'mensal' ? 'anual' : 'mensal')}
            className="w-12 h-6 rounded-full bg-slate-800 border border-slate-700 p-0.5 relative transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
            aria-label="Alternar ciclo de faturamento"
          >
            <div
              className={`w-5 h-5 rounded-full bg-cyan-400 transition-transform ${
                billing === 'anual' ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
          <span
            className={`text-xs font-medium flex items-center gap-1.5 ${billing === 'anual' ? 'text-cyan-300' : 'text-slate-500'}`}
          >
            Anual{' '}
            <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-400 text-[10px] font-bold">
              20% OFF
            </span>
          </span>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((p) => {
          const isCurrent = currentSub?.plan === p.id && currentSub?.status === 'ativo'
          const price = billing === 'mensal' ? p.priceMonthly : p.priceAnnual

          return (
            <Card
              key={p.id}
              className={`bg-slate-900/80 border-slate-800 backdrop-blur-md relative flex flex-col justify-between transition-all ${
                p.popular
                  ? 'border-cyan-500/60 shadow-[0_0_25px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500/30'
                  : 'hover:border-slate-700'
              }`}
            >
              {p.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider shadow-[0_0_12px_rgba(6,182,212,0.8)]">
                  {p.badge}
                </div>
              )}

              <CardHeader className="pb-4">
                <CardTitle className="text-lg text-white font-bold">{p.name}</CardTitle>
                <CardDescription className="text-xs text-slate-400 min-h-[32px]">
                  {p.desc}
                </CardDescription>

                <div className="pt-3">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">R$ {price}</span>
                    <span className="text-xs text-slate-400">/mês</span>
                  </div>
                  <span className="text-[11px] text-slate-500 block">
                    {billing === 'anual'
                      ? 'Cobrado anualmente (modo demo)'
                      : 'Cobrança mensal simulada'}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-2 flex-1">
                <div className="text-xs font-semibold text-slate-300">O que inclui:</div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {p.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter className="pt-4 border-t border-slate-800/80">
                {isCurrent ? (
                  <Button
                    disabled
                    className="w-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold"
                  >
                    Plano Ativo no Seu Perfil
                  </Button>
                ) : (
                  <Button
                    onClick={() => setSelectedPlanForModal(p.id)}
                    className={`w-full text-xs font-bold ${
                      p.popular
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    Assinar {p.name} (Demonstração)
                  </Button>
                )}
              </CardFooter>
            </Card>
          )
        })}
      </div>

      {/* Demo disclaimer banner */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-400 flex items-start gap-3 max-w-2xl mx-auto">
        <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-200">Demonstração sem cobrança real:</strong> Esta versão
          valida toda a experiência de upgrade, limites e notificações do app sem requisitar dados
          reais de cartão de crédito.
        </div>
      </div>

      {/* Demonstration Checkout Dialog */}
      <Dialog
        open={!!selectedPlanForModal}
        onOpenChange={(open) => !open && setSelectedPlanForModal(null)}
      >
        <DialogContent className="bg-slate-950 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-cyan-400" />
              Confirmação de Assinatura (Modo Demonstração)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Simule a assinatura do plano sem inserção de dados financeiros reais.
            </DialogDescription>
          </DialogHeader>

          {selectedPlanForModal && (
            <div className="space-y-4 py-2 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Plano selecionado:</span>
                  <span className="font-bold text-white uppercase">
                    {selectedPlanForModal.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Ciclo de cobrança:</span>
                  <span className="text-cyan-300 font-semibold uppercase">{billing}</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-2">
                  <span className="text-slate-300 font-medium">Valor simulado:</span>
                  <span className="text-emerald-400 font-bold">
                    R${' '}
                    {billing === 'mensal'
                      ? selectedPlanForModal === 'starter'
                        ? 97
                        : selectedPlanForModal === 'expert_pro'
                          ? 197
                          : 397
                      : selectedPlanForModal === 'starter'
                        ? 970
                        : selectedPlanForModal === 'expert_pro'
                          ? 1970
                          : 3970}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-cyan-300 flex items-start gap-2 text-[11px]">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  Ao clicar em <strong>Confirmar Assinatura</strong>, o registro será salvo na sua
                  conta do banco de dados e você receberá uma notificação instantânea no app!
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedPlanForModal(null)}
              className="text-slate-400 hover:text-white text-xs"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={isSubscribing}
              onClick={handleSubscribeDemo}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
            >
              {isSubscribing ? 'Ativando...' : 'Confirmar Assinatura Demonstração'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
