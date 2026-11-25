import pb from '@/lib/pocketbase/client'
import { StrategyRecord, StageRecord, ChecklistItem, STAGES_ORDER } from '@/types/growth'

const DEFAULT_STAGES_TEMPLATES = [
  {
    order: 1,
    title: 'Posicionamento',
    description:
      'Definição da Proposta Única de Valor (PUV), tom de voz e mapa de diferenciação frente aos concorrentes do nicho.',
    checklist: [
      {
        id: '1-1',
        text: 'Mapear 3 concorrentes diretos e identificar brechas de posicionamento',
        completed: false,
      },
      {
        id: '1-2',
        text: 'Definir persona pagante e critérios de qualificação de leads',
        completed: false,
      },
      {
        id: '1-3',
        text: 'Escrever a PUV (Proposta Única de Valor) em 1 parágrafo',
        completed: false,
      },
      { id: '1-4', text: 'Ajustar bio e destaques das redes sociais principais', completed: false },
    ],
  },
  {
    order: 2,
    title: 'Planejamento',
    description:
      'Arquitetura dos pilares de autoridade, frequência de postagens e matriz de distribuição por rede.',
    checklist: [
      { id: '2-1', text: 'Definir 4 pilares temáticos semanais', completed: false },
      {
        id: '2-2',
        text: 'Estruturar calendário mensal com temas e objetivos de cada semana',
        completed: false,
      },
      { id: '2-3', text: 'Definir banco de ganchos (hooks) de alta retenção', completed: false },
    ],
  },
  {
    order: 3,
    title: 'Produção',
    description:
      'Gravação, redação de carrosséis e copywriting focado em retenção dos primeiros segundos.',
    checklist: [
      {
        id: '3-1',
        text: 'Roteirizar 10 ganchos visuais para Reels/Vídeos curtos',
        completed: false,
      },
      {
        id: '3-2',
        text: 'Escrever 4 carrosséis profundos com frameworks práticos',
        completed: false,
      },
      { id: '3-3', text: 'Editar e aprovar os vídeos da quinzena', completed: false },
      {
        id: '3-4',
        text: 'Preparar artes e carrosséis no tema noturno com alto contraste',
        completed: false,
      },
    ],
  },
  {
    order: 4,
    title: 'Distribuição',
    description:
      'Multiplicação de canais, adaptação de copy para LinkedIn e ativação de horários de alto tráfego.',
    checklist: [
      { id: '4-1', text: 'Agendar publicações da quinzena nas redes principais', completed: false },
      {
        id: '4-2',
        text: 'Configurar posts nativos em formato carrossel no LinkedIn',
        completed: false,
      },
      {
        id: '4-3',
        text: 'Reciclar conteúdos de topo de funil nos Stories e Grupos',
        completed: false,
      },
    ],
  },
  {
    order: 5,
    title: 'Crescimento',
    description:
      'Estratégia de viralização intencional, colaborações entre experts e amplificação via anúncios pontuais.',
    checklist: [
      { id: '5-1', text: 'Realizar colab com expert de audiência cruzada', completed: false },
      {
        id: '5-2',
        text: 'Impulsionar os 2 melhores posts orgânicos para novos públicos',
        completed: false,
      },
      {
        id: '5-3',
        text: 'Criar isca digital de alto valor para captura de contatos',
        completed: false,
      },
    ],
  },
  {
    order: 6,
    title: 'Conversão',
    description:
      'Transição suave para chamada de aplicação, direct e funil de vendas consultivo para a mentoria.',
    checklist: [
      { id: '6-1', text: 'Definir CTA específico para abertura de vagas', completed: false },
      {
        id: '6-2',
        text: 'Publicar sequência de stories com prova social e quebra de objeções',
        completed: false,
      },
      {
        id: '6-3',
        text: 'Realizar pitch direto direcionando para o formulário de aplicação',
        completed: false,
      },
    ],
  },
  {
    order: 7,
    title: 'Análise',
    description:
      'Revisão dos KPIs de alcance, taxa de salvamento, leads gerados e custo de aquisição.',
    checklist: [
      {
        id: '7-1',
        text: 'Tabular métricas de engajamento e taxa de salvamento por pilar',
        completed: false,
      },
      {
        id: '7-2',
        text: 'Calcular taxa de conversão de direct para formulário de mentoria',
        completed: false,
      },
      {
        id: '7-3',
        text: 'Documentar aprendizados e ajustar o plano para o próximo ciclo',
        completed: false,
      },
    ],
  },
]

export async function listStrategies(
  search?: string,
  stageFilter?: string,
  statusFilter?: string,
): Promise<StrategyRecord[]> {
  const filters: string[] = []
  if (search && search.trim()) {
    const s = search.trim().replace(/"/g, '\\"')
    filters.push(`(name ~ "${s}" || expert ~ "${s}" || niche ~ "${s}")`)
  }
  if (stageFilter && stageFilter !== 'todas') {
    filters.push(`current_stage = "${stageFilter}"`)
  }
  if (statusFilter && statusFilter !== 'todos') {
    filters.push(`status = "${statusFilter}"`)
  }

  const filterStr = filters.join(' && ')
  const records = await pb.collection('strategies').getFullList({
    filter: filterStr || undefined,
    sort: '-updated',
  })

  return records as unknown as StrategyRecord[]
}

export async function getStrategyById(id: string): Promise<StrategyRecord> {
  const record = await pb.collection('strategies').getOne(id)
  return record as unknown as StrategyRecord
}

export async function createStrategy(data: {
  name: string
  expert: string
  niche: string
  offer: string
  objective: string
  company_arm?: string
  company_product?: string
  positioning_notes?: string
}): Promise<StrategyRecord> {
  const userId = pb.authStore.model?.id
  if (!userId) throw new Error('Usuário não autenticado')

  const record = await pb.collection('strategies').create({
    user_id: userId,
    name: data.name,
    expert: data.expert,
    niche: data.niche,
    offer: data.offer,
    objective: data.objective,
    current_stage: 'Posicionamento',
    status: 'em_andamento',
    progress: 0,
  })

  // Automatically initialize all 7 stages
  for (const t of DEFAULT_STAGES_TEMPLATES) {
    await pb.collection('stages').create({
      user_id: userId,
      strategy_id: record.id,
      order: t.order,
      title: t.title,
      description: t.description,
      completed: false,
      notes: '',
      checklist: t.checklist,
    })
  }

  // Create initial notification
  await pb
    .collection('notifications')
    .create({
      user_id: userId,
      title: 'Nova Estratégia criada!',
      message: `A estratégia "${data.name}" para o expert ${data.expert} foi criada. Comece pela Etapa 1: Posicionamento.`,
      type: 'strategy',
      read: false,
      link: `/estrategias/${record.id}`,
    })
    .catch(() => {})

  return record as unknown as StrategyRecord
}

export async function updateStrategy(
  id: string,
  data: Partial<StrategyRecord>,
): Promise<StrategyRecord> {
  const record = await pb.collection('strategies').update(id, data)
  return record as unknown as StrategyRecord
}

export async function deleteStrategy(id: string): Promise<boolean> {
  await pb.collection('strategies').delete(id)
  return true
}

export async function getStagesByStrategy(strategyId: string): Promise<StageRecord[]> {
  const records = await pb.collection('stages').getFullList({
    filter: `strategy_id = "${strategyId}"`,
    sort: 'order',
  })

  return records.map((r) => {
    let checklist: ChecklistItem[] = []
    if (typeof r.checklist === 'string') {
      try {
        checklist = JSON.parse(r.checklist)
      } catch {
        checklist = []
      }
    } else if (Array.isArray(r.checklist)) {
      checklist = r.checklist
    }
    return {
      ...r,
      checklist,
    } as unknown as StageRecord
  })
}

export async function updateStage(
  stageId: string,
  data: {
    notes?: string
    completed?: boolean
    checklist?: ChecklistItem[]
  },
  strategyId: string,
): Promise<StageRecord> {
  const updated = await pb.collection('stages').update(stageId, {
    ...data,
    checklist: data.checklist ? JSON.stringify(data.checklist) : undefined,
  })

  // Recalculate strategy progress across the 7 stages
  const allStages = await getStagesByStrategy(strategyId)
  const completedCount = allStages.filter((s) => s.completed).length
  const progressPercent = Math.round((completedCount / 7) * 100)

  // Determine current active stage (first incomplete, or last if all complete)
  const firstIncomplete = allStages.find((s) => !s.completed)
  const currentStageName = firstIncomplete ? (firstIncomplete.title as any) : STAGES_ORDER[6]
  const isFinished = completedCount === 7

  await pb.collection('strategies').update(strategyId, {
    progress: progressPercent,
    current_stage: currentStageName,
    status: isFinished ? 'concluida' : 'em_andamento',
  })

  if (data.completed) {
    const userId = pb.authStore.model?.id
    if (userId) {
      await pb
        .collection('notifications')
        .create({
          user_id: userId,
          title: `Etapa "${updated.title}" concluída!`,
          message: `Progresso da estratégia atualizado para ${progressPercent}%. Próximo passo definido!`,
          type: 'stage',
          read: false,
          link: `/estrategias/${strategyId}`,
        })
        .catch(() => {})
    }
  }

  return updated as unknown as StageRecord
}
