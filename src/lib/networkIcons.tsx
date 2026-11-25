import {
  Instagram,
  Facebook,
  Linkedin,
  Youtube,
  Twitter,
  Music2,
  type LucideIcon,
} from 'lucide-react'

/**
 * Ícone por rede social. Lucide não tem marca oficial do TikTok nem do X
 * atual: TikTok usa Music2 (nota musical, assinatura do TikTok) e X usa
 * Twitter (pássaro) como aproximação — ambos legíveis no tema noturno.
 */
export const NETWORK_ICONS: Record<string, LucideIcon> = {
  instagram: Instagram,
  facebook: Facebook,
  linkedin: Linkedin,
  tiktok: Music2,
  youtube: Youtube,
  x: Twitter,
}
