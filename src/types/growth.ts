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
  notified?: boolean
  publish_results?: Partial<Record<SocialNetwork, PublishNetworkResult>> | null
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
