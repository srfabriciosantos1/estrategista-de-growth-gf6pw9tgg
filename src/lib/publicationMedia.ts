import type { PublicationRecord } from '@/types/growth'

/** Mídia permitida: imagens JPG/PNG/WEBP (carrossel) ou 1 vídeo MP4. */
export const MEDIA_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MEDIA_VIDEO_TYPE = 'video/mp4'
export const MAX_IMAGES = 10
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024 // 50 MB
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB por imagem

export type PublicationMedia = PublicationRecord['media']

export const isVideoFile = (f: { type: string; name?: string }) =>
  f.type === MEDIA_VIDEO_TYPE || /\.(mp4)$/i.test(f.name || '')

/** Nome de arquivo já salvo no PocketBase é vídeo? (extensão .mp4) */
export const isSavedVideoFilename = (name: string) => /\.mp4$/i.test(name)

export const isImageFile = (f: { type: string; name?: string }) =>
  (MEDIA_IMAGE_TYPES as readonly string[]).includes(f.type) ||
  /\.(jpe?g|png|webp)$/i.test(f.name || '')

export interface MediaFileInput {
  file: File
  /** Prévia local (blob URL) — só existe para arquivos novos ainda não salvos. */
  previewUrl?: string
}

export interface MediaValidationResult {
  accepted: MediaFileInput[]
  error?: string
}

/**
 * Valida os arquivos selecionados contra o que já está anexado. Regras
 * (iguais às do Instagram): 1 vídeo OU 1..10 imagens — nunca os dois.
 * Retorna os aceitos ou uma mensagem de erro em português.
 */
export function validateMediaFiles(
  incoming: File[],
  existing: MediaFileInput[],
): MediaValidationResult {
  if (incoming.length === 0) return { accepted: [] }
  const hasVideoAttached = existing.some((m) => isVideoFile(m.file))
  const first = incoming[0]
  const incomingHasVideo = isVideoFile(first)

  // O input de vídeo aceita só 1 arquivo; o de imagens pode trazer várias.
  if (!incomingHasVideo) {
    for (const f of incoming) {
      if (isVideoFile(f)) {
        return { accepted: [], error: 'Envie imagens ou um vídeo — não os dois no mesmo post.' }
      }
    }
  }
  if (incomingHasVideo && incoming.length > 1) {
    return { accepted: [], error: 'Envie apenas 1 vídeo por publicação.' }
  }
  if (incomingHasVideo && (hasVideoAttached || existing.length > 0)) {
    return {
      accepted: [],
      error: 'Esta publicação já tem mídia anexada. Remova antes de enviar um vídeo.',
    }
  }

  const accepted: MediaFileInput[] = []
  for (const f of incoming) {
    const video = isVideoFile(f)
    if (video) {
      if (f.type !== MEDIA_VIDEO_TYPE) {
        return {
          accepted: [],
          error: 'Formato de vídeo não suportado. Envie um arquivo MP4.',
        }
      }
      if (f.size > MAX_VIDEO_BYTES) {
        return {
          accepted: [],
          error: 'Vídeo muito grande (máximo 50 MB). Compacte ou encurte o clipe.',
        }
      }
      if (existing.length + accepted.length > 0) {
        return {
          accepted: [],
          error: 'Vídeo e imagens não podem ser combinados — remova a imagem antes.',
        }
      }
      accepted.push({ file: f, previewUrl: URL.createObjectURL(f) })
      continue
    }
    if (!isImageFile(f)) {
      return {
        accepted: [],
        error: 'Formato não suportado. Use imagens JPG, PNG ou WEBP (ou um vídeo MP4).',
      }
    }
    if (f.size > MAX_IMAGE_BYTES) {
      return {
        accepted: [],
        error: `Imagem "${f.name}" passa de 10 MB. Reduza a resolução ou comprima.`,
      }
    }
    if (existing.length + accepted.length >= MAX_IMAGES) {
      return {
        accepted: [],
        error: `Carrossel com no máximo ${MAX_IMAGES} imagens.`,
      }
    }
    accepted.push({ file: f, previewUrl: URL.createObjectURL(f) })
  }
  return { accepted }
}

/** URL pública da mídia salva no backend (usada pelo cron e pelo <img>). */
export function publicationFileUrl(recordId: string, filename: string): string {
  const base = import.meta.env.VITE_POCKETBASE_URL || ''
  return `${base}/api/files/publications/${recordId}/${encodeURIComponent(filename)}`
}

/** Nome de thumb PocketBase (ex.: 400x400) para imagens. */
export function publicationThumbUrl(recordId: string, filename: string, thumb = '400x400'): string {
  const base = import.meta.env.VITE_POCKETBASE_URL || ''
  return `${base}/api/files/publications/${recordId}/${encodeURIComponent(filename)}?thumb=${thumb}`
}

/** Mídia já salva (sem blob) vinda do registro, com URL pronta para <img> / download. */
export function savedMediaUrls(pub: PublicationRecord): string[] {
  const media = pub.media || []
  return media.map((f) => (typeof f === 'string' ? publicationFileUrl(pub.id, f) : String(f)))
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
  return `${bytes} B`
}
