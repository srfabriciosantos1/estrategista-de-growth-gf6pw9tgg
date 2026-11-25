import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  Compass,
  ArrowRight,
  Layers,
  Sparkles,
  Bot,
  CalendarDays,
  BarChart3,
  CheckCircle2,
  TrendingUp,
  Target,
  Zap,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { STAGES_ORDER } from '@/types/growth'

export default function Index() {
  const { user } = useAuth()

  const stagesFeatures = [
    {
      num: '01',
      title: 'Posicionamento',
      desc: 'Diferenciação, autoridade inabalável e Proposta Única de Valor.',
    },
    {
      num: '02',
      title: 'Planejamento',
      desc: 'Linhas editoriais, pilares estratégicos e frequência multicanal.',
    },
    {
      num: '03',
      title: 'Produção',
      desc: 'Ganchos hipnóticos, roteiros estruturados e carrosséis profundos.',
    },
    {
      num: '04',
      title: 'Distribuição',
      desc: 'Instagram, LinkedIn e Facebook com adaptação nativa para cada rede.',
    },
    {
      num: '05',
      title: 'Crescimento',
      desc: 'Atração intencional de novos seguidores com poder de compra.',
    },
    {
      num: '06',
      title: 'Conversão',
      desc: 'Narrativas de vendas, direct consultivo e chamadas de aplicação.',
    },
    {
      num: '07',
      title: 'Análise',
      desc: 'Leitura de métricas de engajamento, salvamentos e taxa de fechamento.',
    },
  ]

  return (
    <div className="space-y-16 py-4">
      {/* Hero Section */}
      <section className="relative text-center max-w-4xl mx-auto pt-8 pb-4 space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.2)]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Método Oficial de 7 Etapas para Experts</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
          Transforme Autoridade em{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
            Escala e Vendas
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          A aplicação de estrategista de Posicionamento, Conteúdo e Crescimento que guia sua jornada
          em 7 etapas com checklist, agenda de publicações, métricas e assistente de IA nativa.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          {user ? (
            <>
              <Button
                size="lg"
                asChild
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all"
              >
                <Link to="/estrategias">
                  Ver Minhas Estratégias
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                className="border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
              >
                <Link to="/nova-estrategia">Nova Estratégia</Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                size="lg"
                asChild
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all"
              >
                <Link to="/login?tab=register">
                  Começar Agora Grátis
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                className="border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
              >
                <Link to="/login">Entrar com Minha Conta</Link>
              </Button>
            </>
          )}
        </div>

        {/* Demo banner quick access */}
        <div className="pt-2 text-xs text-slate-400 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Ambiente completo conectado ao PocketBase com dados persistidos por usuário.</span>
        </div>
      </section>

      {/* The 7 Stages Grid */}
      <section className="space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            O Ciclo em 7 Etapas do Expert
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Cada etapa possui checklist minucioso, campo de anotações estratégicas e barra de
            progresso em tempo real.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stagesFeatures.map((st, idx) => (
            <Card
              key={st.num}
              className={`bg-slate-900/60 border-slate-800/80 hover:border-cyan-500/40 transition-all group backdrop-blur-sm ${
                idx === 6 ? 'md:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40">
                    Etapa {st.num}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition-colors" />
                </div>
                <CardTitle className="text-base text-white group-hover:text-cyan-300 transition-colors">
                  {st.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-400 leading-relaxed">{st.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Feature Pillars: AI, Agenda & Analytics */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Bot className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Estrategista IA Nativa</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Agente com memória contínua e acesso direto às suas estratégias e etapas. Sugere
            ganchos, ajusta sua oferta e refina seu posicionamento.
          </p>
          <Link
            to="/chat"
            className="inline-flex items-center text-xs font-semibold text-purple-400 hover:text-purple-300"
          >
            Abrir chat da mentora <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CalendarDays className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Agenda com Publicação Automática</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Agende posts com legenda e canais (Instagram, LinkedIn, Facebook). Na hora marcada, eles
            saem automaticamente nas redes que você conectou — com notificação do resultado.
          </p>
          <Link
            to="/agenda"
            className="inline-flex items-center text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Ver calendário <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Relatórios & Redes Sociais</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Gráficos comparativos de seguidores, alcance e engajamento por rede, além da conexão das
            suas contas para publicação automática.
          </p>
          <Link
            to="/relatorios"
            className="inline-flex items-center text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            Visualizar métricas <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>
      </section>

      {/* CTA Box */}
      <section className="rounded-2xl p-8 bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/40 border border-cyan-500/30 text-center space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          Pronto para liderar o seu nicho com método?
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
          Crie agora sua estratégia principal com expert, nicho, oferta e objetivo e execute as 7
          etapas sem atalhos.
        </p>
        <div className="pt-2">
          <Button
            size="lg"
            asChild
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
          >
            <Link to={user ? '/nova-estrategia' : '/login?tab=register'}>
              {user ? 'Criar Nova Estratégia' : 'Cadastrar Gratuitamente'}
            </Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
