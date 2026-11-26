// Anexo de mídia no formulário da Agenda: imagens (carrossel até 10) ou
// 1 vídeo MP4 — exclusivos entre si, como no Instagram. Valida tipo/tamanho
// no cliente com mensagens em português; mostra prévia e permite remover.
import { useRef, useState } from 'react'
import { ImagePlus, Video, X, Loader2, Film } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  MAX_IMAGES,
  isVideoFile,
  validateMediaFiles,
  type MediaFileInput,
  formatBytes,
} from '@/lib/publicationMedia'
import { cn } from '@/lib/utils'

interface PublicationMediaPickerProps {
  value: MediaFileInput[]
  onChange: (next: MediaFileInput[]) => void
  disabled?: boolean
}

export function PublicationMediaPicker({ value, onChange, disabled }: PublicationMediaPickerProps) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const hasVideo = value.some((m) => isVideoFile(m.file))

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    setBusy(true)
    try {
      const { accepted, error: err } = validateMediaFiles(Array.from(list), value)
      if (err) {
        setError(err)
        return
      }
      if (accepted.length > 0) {
        onChange([...value, ...accepted])
        setError(null)
      }
    } finally {
      setBusy(false)
      // Permite escolher o mesmo arquivo de novo depois de remover.
      if (imageInput.current) imageInput.current.value = ''
      if (videoInput.current) videoInput.current.value = ''
    }
  }

  const removeAt = (idx: number) => {
    const item = value[idx]
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    onChange(value.filter((_, i) => i !== idx))
    setError(null)
  }

  return (
    <div className="space-y-2">
      <Label className="text-slate-300">Mídia (opcional)</Label>
      <p className="text-[11px] text-slate-500">
        Imagens JPG/PNG/WEBP (até {MAX_IMAGES}, carrossel){' '}
        <span className="text-slate-600">ou</span> 1 vídeo MP4 — não os dois, como no Instagram.
      </p>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || busy || hasVideo || value.length >= MAX_IMAGES}
          onClick={() => imageInput.current?.click()}
          className="border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white text-xs"
        >
          {busy ? (
            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5 mr-1.5" />
          )}
          Adicionar imagens
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || busy || value.length > 0}
          onClick={() => videoInput.current?.click()}
          className="border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white text-xs"
        >
          <Video className="w-3.5 h-3.5 mr-1.5" />
          Anexar vídeo
        </Button>
      </div>

      <input
        ref={imageInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={videoInput}
        type="file"
        accept="video/mp4"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {error && (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      )}

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Mídia anexada">
          {value.map((item, idx) => {
            const video = isVideoFile(item.file)
            return (
              <li
                key={item.file.name + idx}
                className={cn(
                  'relative group w-20 rounded-lg border overflow-hidden',
                  video ? 'h-28 border-cyan-500/40 bg-slate-950' : 'h-20 border-slate-700',
                )}
              >
                {item.previewUrl ? (
                  video ? (
                    <video
                      src={item.previewUrl}
                      className="w-full h-full object-cover"
                      muted
                      aria-label={`Prévia do vídeo ${item.file.name}`}
                    />
                  ) : (
                    <img
                      src={item.previewUrl}
                      alt={`Prévia de ${item.file.name}`}
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Film className="w-5 h-5 text-cyan-400" />
                  </div>
                )}
                <span className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-[9px] text-slate-300 px-1 py-0.5 truncate">
                  {formatBytes(item.file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-950/85 border border-slate-700 text-slate-300 hover:text-white hover:border-rose-400 flex items-center justify-center"
                  aria-label={`Remover ${item.file.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
