import type { SocialNetwork } from '@/types/growth'

/**
 * Metadados de exibição por rede social. Uma única fonte para Agenda,
 * Relatórios e formulários — nunca hardcode espalhado pelas páginas.
 */
export const NETWORKS: SocialNetwork[] = [
  'instagram',
  'facebook',
  'linkedin',
  'tiktok',
  'youtube',
  'x',
]

export const NETWORK_LABELS: Record<SocialNetwork, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  x: 'X',
}

/** Classes Tailwind de cor da rede (ícone e estados selecionados). */
export const NETWORK_STYLES: Record<
  SocialNetwork,
  { icon: string; selectedBg: string; selectedBorder: string; selectedText: string; glow: string }
> = {
  instagram: {
    icon: 'text-pink-400',
    selectedBg: 'bg-pink-950/40',
    selectedBorder: 'border-pink-500/50',
    selectedText: 'text-pink-300',
    glow: 'shadow-[0_0_10px_rgba(236,72,153,0.2)]',
  },
  facebook: {
    icon: 'text-indigo-400',
    selectedBg: 'bg-indigo-950/40',
    selectedBorder: 'border-indigo-500/50',
    selectedText: 'text-indigo-300',
    glow: 'shadow-[0_0_10px_rgba(99,102,241,0.2)]',
  },
  linkedin: {
    icon: 'text-blue-400',
    selectedBg: 'bg-blue-950/40',
    selectedBorder: 'border-blue-500/50',
    selectedText: 'text-blue-300',
    glow: 'shadow-[0_0_10px_rgba(59,130,246,0.2)]',
  },
  tiktok: {
    icon: 'text-slate-200',
    selectedBg: 'bg-cyan-950/40',
    selectedBorder: 'border-cyan-400/50',
    selectedText: 'text-cyan-200',
    glow: 'shadow-[0_0_10px_rgba(34,211,238,0.2)]',
  },
  youtube: {
    icon: 'text-red-400',
    selectedBg: 'bg-red-950/40',
    selectedBorder: 'border-red-500/50',
    selectedText: 'text-red-300',
    glow: 'shadow-[0_0_10px_rgba(239,68,68,0.2)]',
  },
  x: {
    icon: 'text-white',
    selectedBg: 'bg-slate-800/60',
    selectedBorder: 'border-slate-400/50',
    selectedText: 'text-white',
    glow: 'shadow-[0_0_10px_rgba(226,232,240,0.15)]',
  },
}

/** Redes SEM conector nesta plataforma: publicação e métricas sempre manuais. */
export const MANUAL_NETWORKS: SocialNetwork[] = ['tiktok', 'youtube', 'x']

/** Estilos extras para cartões/botões de rede manual. */
export const NETWORK_BUTTONS: Record<SocialNetwork, string> = {
  instagram: 'bg-pink-500 hover:bg-pink-400',
  facebook: 'bg-indigo-500 hover:bg-indigo-400',
  linkedin: 'bg-blue-500 hover:bg-blue-400',
  tiktok: 'bg-cyan-500 hover:bg-cyan-400',
  youtube: 'bg-red-500 hover:bg-red-400',
  x: 'bg-slate-300 hover:bg-slate-200',
}
