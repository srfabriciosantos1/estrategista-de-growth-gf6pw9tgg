export type StageName =
  | 'Posicionamento'
  | 'Planejamento'
  | 'Produção'
  | 'Distribuição'
  | 'Crescimento'
  | 'Conversão'
  | 'Análise'

export const STAGES_ORDER: StageName[] = [
  'Posicionamento',
  'Planejamento',
  'Produção',
  'Distribuição',
  'Crescimento',
  'Conversão',
  'Análise',
]

export interface StrategyRecord {
  id: string
  user_id: string
  name: string
  expert: string
  niche: string
  offer: string
  objective: string
  current_stage: StageName
  status: 'em_andamento' | 'concluida' | 'pausada'
  progress: number
  company_arm?: string
  company_product?: string
  created: string
  updated: string
}

export interface ChecklistItem {
  id: string
  text: string
  completed: boolean
}

export interface StageRecord {
  id: string
  user_id: string
  strategy_id: string
  order: number
  title: string
  description: string
  checklist: ChecklistItem[]
  notes: string
  completed: boolean
  created: string
  updated: string
}

/**
 * Redes sociais suportadas. Instagram/Facebook/LinkedIn têm conector
 * (publicação automática); TikTok/YouTube/X são MANUAIS: perfil cadastrado
 * à mão e publicação feita pelo próprio usuário, sem integração.
 */
export type SocialNetwork = 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'youtube' | 'x'

/** Redes com conector (publicação automática). */
export const CONNECTED_NETWORKS: SocialNetwork[] = ['instagram', 'facebook', 'linkedin']

/** Redes manuais (perfil cadastrado à mão, publicação manual). */
export const MANUAL_NETWORKS: SocialNetwork[] = ['tiktok', 'youtube', 'x']

export const isManualNetwork = (n: SocialNetwork) => MANUAL_NETWORKS.includes(n)

export type PublicationStatus = 'agendada' | 'pronta' | 'publicada' | 'parcial'

/** Resultado da publicação automática por rede (campo publish_results, JSON). */
export interface PublishNetworkResult {
  status: 'publicada' | 'falha'
  post_id?: string
  error?: string
  /** Aviso de degradação (ex.: carrossel publicou só a 1ª imagem). */
  warning?: string
  /** Marcado quando a publicação foi feita manualmente pelo usuário. */
  manual?: boolean
}

export interface PublicationRecord {
  id: string
  user_id: string
  strategy_id?: string
  caption: string
  scheduled_date: string
  networks: SocialNetwork[]
  status: PublicationStatus
  image_url?: string
  /** Mídia anexada: nomes de arquivo no campo file 'media' do PocketBase. */
  media?: string[]
  notified?: boolean
  publish_results?: Partial<Record<SocialNetwork, PublishNetworkResult>> | null
  /** Publicação criada pelo self-test automático (diário) — não é um post real. */
  test?: boolean
  /** Quando o self-test confirmou o resultado da publicação de teste. */
  test_verified?: boolean
  created: string
  updated: string
}

export interface SocialProfileRecord {
  id: string
  user_id: string
  network: SocialNetwork
  username: string
  profile_url: string
  connector_toolkit?: string
  external_id?: string
  connected?: boolean
  created: string
  updated: string
}

export interface MetricRecord {
  id: string
  user_id: string
  network: SocialNetwork
  period: string
  followers: number
  reach: number
  engagement: number
  notes?: string
  created: string
  updated: string
}

export interface NotificationRecord {
  id: string
  user_id: string
  title: string
  message: string
  type: 'publication' | 'stage' | 'strategy' | 'system'
  read: boolean
  link?: string
  created: string
  updated: string
}

export interface SubscriptionRecord {
  id: string
  user_id: string
  plan: 'starter' | 'expert_pro' | 'growth_master'
  status: 'ativo' | 'pendente' | 'cancelado'
  price: number
  billing_cycle: string
  created: string
  updated: string
}

// ---------------------------------------------------------------------------
// Growth System (área Minha Empresa — dados do Projeto Maestria)
// ---------------------------------------------------------------------------

/** Classificação das decisões da Matriz (pílulas coloridas). */
export type DecisionClassification =
  | 'vigente'
  | 'substituida'
  | 'provisoria'
  | 'hipotese'
  | 'plano_futuro'
  | 'nao_validada'
  | 'pendencia'
  | 'descartada'

export const DECISION_CLASSIFICATIONS: DecisionClassification[] = [
  'vigente',
  'substituida',
  'provisoria',
  'hipotese',
  'plano_futuro',
  'nao_validada',
  'pendencia',
  'descartada',
]

export const DECISION_LABELS: Record<DecisionClassification, string> = {
  vigente: 'Vigente',
  substituida: 'Substituída',
  provisoria: 'Provisória',
  hipotese: 'Hipótese',
  plano_futuro: 'Plano Futuro',
  nao_validada: 'Não Validada',
  pendencia: 'Pendência',
  descartada: 'Descartada',
}

/** Estilo das pílulas por classificação (tema noturno). */
export const DECISION_PILL_STYLES: Record<DecisionClassification, string> = {
  vigente: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  substituida: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  provisoria: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  hipotese: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  plano_futuro: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  nao_validada: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  pendencia: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  descartada: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
}

/** Registro consultável da base de conhecimento (coleção company_knowledge). */
export interface GrowthKnowledge {
  id: string
  title: string
  theme: string
  category: string
  period: string
  content: string
  source: string
  confidence: string
  created: string
  updated: string
}

/** Registro da Matriz de Decisões (coleção decision_matrix). */
export interface DecisionRecord {
  id: string
  subject: string
  decision: string
  classification: DecisionClassification
  period: string
  context: string
  current_status: string
  growth_consequence: string
  source: string
  created: string
  updated: string
}

/** Item de Lacunas e Pendências (coleção growth_gaps). */
export interface GrowthGap {
  id: string
  title: string
  description: string
  kind: 'contradicao' | 'ausente' | 'confirmacao'
  resolved: boolean
  resolution_note: string
  created: string
  updated: string
}
