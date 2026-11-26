import { useCallback, useEffect, useMemo, useState } from 'react'
import { listPostIdeas, generatePostIdeas, listPostIdeaMonths } from '@/services/postIdeas'
import type { PostIdeaRecord } from '@/types/postIdeas'
import {
  POST_IDEA_STATUS_LABELS,
  POST_IDEA_PILLAR_LABELS,
  type PostIdeaStatus,
  type PostIdeaPillar,
} from '@/types/postIdeas'
import { NETWORK_LABELS, NETWORKS } from '@/lib/networks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Lightbulb, RefreshCw, Search, Sparkles } from 'lucide-react'
import { IdeaCard } from '@/components/postIdeas/IdeaCard'

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-')
  const idx = parseInt(m, 10) - 1
  return `${MONTH_NAMES[idx] ?? m}/${y}`
}

function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** Meses YYYY-MM: do mês atual até +5 meses (seleção padrão). */
function defaultMonthOptions(): string[] {
  const out: string[] = []
  const now = new Date()
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return out
}

type PillarFilter = PostIdeaPillar | 'todos'
type StatusFilter = PostIdeaStatus | 'todos'
type NetworkFilter = string | 'todas'

export default function PostIdeasPage() {
  const [month, setMonth] = useState(currentMonth())
  const [monthOptions, setMonthOptions] = useState<string[]>(defaultMonthOptions())
  const [ideas, setIdeas] = useState<PostIdeaRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [search, setSearch] = useState('')
  const [pillarFilter, setPillarFilter] = useState<PillarFilter>('todos')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>('todas')
  const [progress, setProgress] = useState(0)

  const refresh = useCallback(async (targetMonth: string) => {
    setLoading(true)
    try {
      const data = await listPostIdeas(targetMonth)
      setIdeas(data)
    } catch {
      toast.error('Erro ao carregar as ideias do mês.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh(month)
  }, [month, refresh])

  useEffect(() => {
    // Meses já gerados entram no seletor para revisitar meses passados.
    listPostIdeaMonths()
      .then((months) => {
        setMonthOptions((prev) => {
          const merged = Array.from(new Set([...prev, ...months]))
          return merged.sort()
        })
      })
      .catch(() => {
        /* silencioso: o seletor padrão continua utilizável */
      })
  }, [])

  const generate = async () => {
    setGenerating(true)
    setProgress(0)
    try {
      const result = await generatePostIdeas(month, ({ created }) => setProgress(created))
      if (result.warning) {
        toast.warning(result.warning)
      } else if (result.created > 0) {
        toast.success(
          `${result.created} ${result.created === 1 ? 'ideia gerada' : 'ideias geradas'} para ${monthLabel(month)}.`,
        )
      } else {
        toast.info('O mês já atingiu o mínimo de 30 ideias ativas.')
      }
      await refresh(month)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Falha ao gerar ideias com a IA.')
    } finally {
      setGenerating(false)
      setProgress(0)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ideas.filter((idea) => {
      if (pillarFilter !== 'todos' && idea.content_pillar !== pillarFilter) return false
      if (statusFilter !== 'todos' && idea.status !== statusFilter) return false
      if (networkFilter !== 'todas' && !(idea.networks as string[]).includes(networkFilter))
        return false
      if (q) {
        const haystack =
          `${idea.title} ${idea.hook} ${idea.caption} ${idea.cta} ${idea.product}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [ideas, search, pillarFilter, statusFilter, networkFilter])

  const hasAny = ideas.length > 0

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
            <Lightbulb className="h-6 w-6 text-cyan-400" />
            Ideias de Post
          </h1>
          <p className="text-sm text-slate-400">
            Lotes mensais gerados pela Estrategista IA: tema, gancho, legenda, CTA e formato —
            prontos para aprovar e agendar.
          </p>
        </div>
        <div className="flex items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="post-ideas-month" className="text-xs text-slate-300">
              Mês de referência
            </Label>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger id="post-ideas-month" className="w-44 bg-slate-950 border-slate-800">
                <SelectValue placeholder="Selecione o mês" />
              </SelectTrigger>
              <SelectContent className="bg-slate-950 border-slate-800">
                {monthOptions.map((ym) => (
                  <SelectItem key={ym} value={ym}>
                    {monthLabel(ym)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={generate}
            disabled={generating}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
          >
            {generating ? (
              <>
                <RefreshCw className="mr-1.5 h-4 w-4 animate-spin" />
                Gerando... {progress > 0 ? `(${progress}/30)` : '(pode levar ~2 min)'}
              </>
            ) : (
              <>
                <Sparkles className="mr-1.5 h-4 w-4" />
                Gerar ideias do mês
              </>
            )}
          </Button>
        </div>
      </header>

      <section
        aria-label="Filtros de ideias"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 p-4"
      >
        <div className="space-y-1 min-w-56 flex-1">
          <Label htmlFor="post-ideas-search" className="text-xs text-slate-300">
            Buscar por texto
          </Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              id="post-ideas-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tema, gancho, legenda, CTA, produto..."
              className="pl-9 bg-slate-950 border-slate-800"
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="post-ideas-pillar" className="text-xs text-slate-300">
            Pilar
          </Label>
          <Select value={pillarFilter} onValueChange={(v) => setPillarFilter(v as PillarFilter)}>
            <SelectTrigger id="post-ideas-pillar" className="w-40 bg-slate-950 border-slate-800">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-950 border-slate-800">
              <SelectItem value="todos">Todos os pilares</SelectItem>
              {(Object.keys(POST_IDEA_PILLAR_LABELS) as PostIdeaPillar[]).map((p) => (
                <SelectItem key={p} value={p}>
                  {POST_IDEA_PILLAR_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="post-ideas-network" className="text-xs text-slate-300">
            Rede
          </Label>
          <Select value={networkFilter} onValueChange={setNetworkFilter}>
            <SelectTrigger id="post-ideas-network" className="w-40 bg-slate-950 border-slate-800">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-950 border-slate-800">
              <SelectItem value="todas">Todas as redes</SelectItem>
              {NETWORKS.map((net) => (
                <SelectItem key={net} value={net}>
                  {NETWORK_LABELS[net]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="post-ideas-status" className="text-xs text-slate-300">
            Status
          </Label>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger id="post-ideas-status" className="w-40 bg-slate-950 border-slate-800">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-950 border-slate-800">
              <SelectItem value="todos">Todos os status</SelectItem>
              {(Object.keys(POST_IDEA_STATUS_LABELS) as PostIdeaStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {POST_IDEA_STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="ml-auto text-xs text-slate-500" aria-live="polite">
          {filtered.length} de {ideas.length} {ideas.length === 1 ? 'ideia' : 'ideias'}
        </p>
      </section>

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Carregando ideias...</p>
      ) : !hasAny ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center space-y-3">
          <Sparkles className="mx-auto h-8 w-8 text-cyan-400" />
          <h2 className="text-lg font-bold text-white">
            Nenhuma ideia para {monthLabel(month)} ainda
          </h2>
          <p className="mx-auto max-w-md text-sm text-slate-400">
            Clique em "Gerar ideias do mês" e a Estrategista IA monta um lote com no mínimo 30
            ideias completas — tema, gancho, legenda, CTA, formato, redes e pilar — seguindo o
            contexto e as regras éticas da Maestria Conjugal.
          </p>
          <Button
            onClick={generate}
            disabled={generating}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            Gerar ideias do mês
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          Nenhuma ideia corresponde aos filtros atuais.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} onChanged={() => refresh(month)} />
          ))}
        </div>
      )}
    </div>
  )
}
