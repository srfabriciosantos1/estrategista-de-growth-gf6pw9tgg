import type { SocialNetwork } from '@/types/growth'

/**
 * Ideia de post gerada pela IA (agente nativo 'estrategista-growth') e salva
 * na coleção post_ideas — uma linha por ideia, sempre por usuário.
 */
export type PostIdeaStatus = 'sugerida' | 'aprovada' | 'descartada' | 'agendada'

export type PostIdeaFormat =
  | 'reels'
  | 'carrossel'
  | 'story'
  | 'live'
  | 'youtube'
  | 'tiktok'
  | 'post'

export type PostIdeaPillar = 'autoridade' | 'conexao' | 'conversao' | 'prova_social' | 'educacao'

export interface PostIdeaRecord {
  id: string
  user_id: string
  /** Mês de referência no formato 'YYYY-MM'. */
  reference_month: string
  title: string
  /** Gancho magnético (primeira frase que prende). */
  hook: string
  /** Legenda completa pronta para colar. */
  caption: string
  cta: string
  format: PostIdeaFormat
  networks: SocialNetwork[]
  content_pillar: PostIdeaPillar
  /** Produto da escada relacionado (Desafio 33D, Curso MAPA, Jornada...). */
  product: string
  status: PostIdeaStatus
  /** Dia sugerido do mês (1–31); 0 = sem dia definido. */
  suggested_day: number
  /** Ordem dentro do lote gerado. */
  idea_order: number
  created: string
  updated: string
}

export const POST_IDEA_STATUS_LABELS: Record<PostIdeaStatus, string> = {
  sugerida: 'Sugerida',
  aprovada: 'Aprovada',
  descartada: 'Descartada',
  agendada: 'Agendada',
}

export const POST_IDEA_STATUS_STYLES: Record<PostIdeaStatus, string> = {
  sugerida: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  aprovada: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  descartada: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  agendada: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
}

export const POST_IDEA_PILLAR_LABELS: Record<PostIdeaPillar, string> = {
  autoridade: 'Autoridade',
  conexao: 'Conexão',
  conversao: 'Conversão',
  prova_social: 'Prova Social',
  educacao: 'Educação',
}

export const POST_IDEA_PILLAR_STYLES: Record<PostIdeaPillar, string> = {
  autoridade: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  conexao: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  conversao: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  prova_social: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  educacao: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
}

export const POST_IDEA_FORMAT_LABELS: Record<PostIdeaFormat, string> = {
  reels: 'Reels',
  carrossel: 'Carrossel',
  story: 'Story',
  live: 'Live',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  post: 'Post',
}
