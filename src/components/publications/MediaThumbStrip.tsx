// Padrões visuais de mídia do app: thumbnail de imagem, vídeo com badge de
// duração e contador "+N" de carrossel — tema escuro noturno com pílulas.
import { useState } from 'react'
import { Play, FileVideo, ImageOff } from 'lucide-react'
import { publicationThumbUrl } from '@/lib/publicationMedia'
import { cn } from '@/lib/utils'

interface MediaThumbStripProps {
  recordId: string
  filenames: string[]
  /** Tamanho da miniatura (thumb PocketBase para imagens). */
  thumb?: string
  className?: string
  /** Quantas miniaturas mostrar antes de virar "+N". */
  max?: number
}

/**
 * Tira de miniaturas: mostra até `max` imagens e, se houver mais, a última
 * vira "+N". Vídeo (extensão .mp4) ganha uma miniatura com badge de play —
 * PocketBase não gera thumb de vídeo, então mostramos o ícone.
 */
export function MediaThumbStrip({
  recordId,
  filenames,
  thumb = '400x400',
  className,
  max = 3,
}: MediaThumbStripProps) {
  const shown = filenames.slice(0, max)
  const extra = filenames.length - shown.length
  if (filenames.length === 0) return null

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      {shown.map((name, i) => {
        const isVideo = /\.mp4$/i.test(name)
        const isLastShownWithMore = i === shown.length - 1 && extra > 0
        return (
          <div
            key={name + i}
            className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-700 bg-slate-950 shrink-0"
          >
            {isVideo ? (
              <div className="w-full h-full flex items-center justify-center bg-slate-900">
                <FileVideo className="w-5 h-5 text-cyan-400" />
              </div>
            ) : (
              <img
                src={publicationThumbUrl(recordId, name, thumb)}
                alt=""
                width={56}
                height={56}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            )}
            {isVideo && (
              <span className="absolute inset-0 flex items-center justify-center">
                <Play className="w-4 h-4 text-white drop-shadow" aria-hidden="true" />
              </span>
            )}
            {isLastShownWithMore && (
              <span className="absolute inset-0 bg-slate-950/75 flex items-center justify-center text-[11px] font-bold text-white">
                +{extra}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

interface MediaBadgeProps {
  count: number
  hasVideo: boolean
}

/** Pílula "Vídeo" ou "3 fotos" que acompanha o status do post. */
export function MediaBadge({ count, hasVideo }: MediaBadgeProps) {
  if (count === 0) return null
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-[10px] font-semibold uppercase tracking-wide">
      {hasVideo ? <FileVideo className="w-3 h-3" /> : <Play className="w-3 h-3" />}
      {hasVideo ? 'Vídeo' : `${count} foto${count > 1 ? 's' : ''}`}
    </span>
  )
}

/**
 * Imagem com fallback: se o backend não tiver mais o arquivo (ou o PocketBase
 * não gerar o thumb), mostra um ícone em vez de quebrar o layout.
 */
export function SafeImage({
  src,
  alt,
  className,
}: {
  src: string
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div
        className={cn('flex items-center justify-center bg-slate-900 text-slate-600', className)}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-4 h-4" />
      </div>
    )
  }
  return (
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} />
  )
}
