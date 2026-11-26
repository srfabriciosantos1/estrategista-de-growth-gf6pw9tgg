// Visão detalhada de uma publicação da Agenda: legenda integral, mídia
// completa (vídeo com player, todas as imagens do carrossel), redes, data/
// hora, resultado por rede (publish_results) e notificações relacionadas.
// Só leitura — a publicação original nunca é alterada aqui.
import { useEffect, useState } from 'react'
import { CalendarClock, Copy, Download, FlaskConical, ListChecks, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { StatusPill } from '@/components/StatusPill'
import { NETWORK_LABELS, MANUAL_NETWORKS as MANUAL_LIST } from '@/lib/networks'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import { PublicationRecord, PublishNetworkResult, SocialNetwork } from '@/types/growth'
import { publicationFileUrl, isSavedVideoFilename } from '@/lib/publicationMedia'
import { SafeImage } from '@/components/publications/MediaThumbStrip'
import { listNotifications } from '@/services/growthExtras'
import { NotificationRecord } from '@/types/growth'

interface PublicationDetailDialogProps {
  publication: PublicationRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Abre o formulário de nova publicação preenchido como cópia desta. */
  onRepublish: (publication: PublicationRecord) => void
}

function formatFullDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function resultLabel(res: PublishNetworkResult): string {
  if (res.status === 'publicada') {
    return res.manual ? 'Publicada manualmente' : 'Publicada'
  }
  return 'Falhou'
}

/**
 * Notificações relacionadas à publicação: o autopublish grava o texto do post
 * (primeiros ~45 caracteres) na mensagem — buscamos as de tipo 'publication'
 * do usuário e casamos por esse trecho. Sem casamento exato, mostramos nada
 * (não inventamos vínculo).
 */
function useRelatedNotifications(pub: PublicationRecord | null, open: boolean) {
  const [related, setRelated] = useState<NotificationRecord[]>([])
  useEffect(() => {
    setRelated([])
    if (!open || !pub) return
    const hint = pub.caption.trim().slice(0, 20)
    if (!hint) return
    let active = true
    listNotifications()
      .then((all) => {
        if (!active) return
        setRelated(all.filter((n) => n.type === 'publication' && n.message.includes(hint)))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [pub, open])
  return related
}

export function PublicationDetailDialog({
  publication: pub,
  open,
  onOpenChange,
  onRepublish,
}: PublicationDetailDialogProps) {
  const relatedNotifications = useRelatedNotifications(pub, open)

  if (!pub) return null
  const media = pub.media || []
  const results = pub.publish_results || {}
  const hasResults = Object.keys(results).length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-950 border-slate-800 text-slate-100 max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-emerald-400" />
            Detalhes da Publicação
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Conteúdo integral da publicação — legenda, mídia, redes e resultado de cada uma.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {/* Status + datas */}
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={pub.status} size="md" />
            {pub.test === true && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-300 text-[10px] font-bold uppercase tracking-wide"
                title={
                  pub.test_verified
                    ? 'Publicação de teste automático — fluxo verificado com sucesso.'
                    : 'Publicação de teste automático do fluxo de publicação — não é um post real.'
                }
              >
                <FlaskConical className="w-3 h-3" aria-hidden="true" />
                {pub.test_verified ? 'Teste verificado' : 'Teste'}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <CalendarClock className="w-3.5 h-3.5 text-cyan-400" />
              Agendada para {formatFullDate(pub.scheduled_date)}
            </span>
          </div>

          {/* Legenda integral */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Legenda (texto completo)
            </h3>
            <p className="whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-sm text-slate-100 leading-relaxed">
              {pub.caption}
            </p>
          </section>

          {/* Mídia completa */}
          {media.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Mídia anexada ({media.length}{' '}
                {isSavedVideoFilename(media[0])
                  ? 'vídeo'
                  : 'imagem' + (media.length > 1 ? 's' : '')}
                )
              </h3>
              {isSavedVideoFilename(media[0]) ? (
                <div className="space-y-2">
                  <video
                    src={publicationFileUrl(pub.id, media[0])}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full rounded-lg border border-slate-800 bg-black"
                    aria-label={`Player do vídeo anexado (${media[0]})`}
                  />
                  <a
                    href={publicationFileUrl(pub.id, media[0])}
                    download={media[0]}
                    className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Baixar vídeo
                  </a>
                </div>
              ) : (
                <ul
                  role="list"
                  className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                  aria-label={`Galeria com ${media.length} imagens`}
                >
                  {media.map((name, i) => (
                    <li key={name + i} className="space-y-1">
                      <SafeImage
                        src={publicationFileUrl(pub.id, name)}
                        alt={`Imagem ${i + 1} de ${media.length} da publicação`}
                        className="w-full h-32 object-cover rounded-lg border border-slate-800 bg-slate-900"
                      />
                      <a
                        href={publicationFileUrl(pub.id, name)}
                        download={name}
                        className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                        aria-label={`Baixar imagem ${i + 1}`}
                      >
                        <Download className="w-3 h-3" />
                        Imagem {i + 1}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Redes escolhidas */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Redes escolhidas
            </h3>
            <div className="flex flex-wrap gap-2">
              {pub.networks.map((net) => {
                const Icon = NETWORK_ICONS[net]
                const manual = MANUAL_LIST.includes(net)
                return (
                  <span
                    key={net}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-200"
                  >
                    {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                    {NETWORK_LABELS[net]}
                    {manual && <span className="text-amber-300 text-[10px]">(manual)</span>}
                  </span>
                )
              })}
            </div>
          </section>

          {/* Resultado por rede */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Resultado por rede
            </h3>
            {hasResults ? (
              <ul role="list" className="space-y-1.5">
                {Object.entries(results).map(([net, res]) => {
                  const ok = res.status === 'publicada'
                  const Icon = NETWORK_ICONS[net as SocialNetwork]
                  return (
                    <li
                      key={net}
                      className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                        ok
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : 'border-rose-500/30 bg-rose-500/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span className="text-slate-100">
                          {NETWORK_LABELS[net as SocialNetwork]}
                        </span>
                        <span className={`ml-auto ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {resultLabel(res)}
                        </span>
                      </div>
                      {res.warning && <p className="text-amber-300">Aviso: {res.warning}</p>}
                      {res.error && <p className="text-rose-300">Erro: {res.error}</p>}
                      {res.post_id && (
                        <p className="text-slate-500 font-mono text-[10px]">
                          ID do post: {res.post_id}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                Ainda sem resultado por rede — a publicação não passou pelo fluxo de publicação
                automática.
              </p>
            )}
          </section>

          {/* Notificações relacionadas */}
          {relatedNotifications.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Notificações relacionadas
              </h3>
              <ul role="list" className="space-y-1.5">
                {relatedNotifications.slice(0, 5).map((n) => (
                  <li
                    key={n.id}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-xs"
                  >
                    <p className="font-semibold text-slate-200">{n.title}</p>
                    <p className="text-slate-400 mt-0.5">{n.message}</p>
                    <p className="text-slate-600 text-[10px] mt-1">{formatFullDate(n.created)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <DialogFooter className="pt-2 flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4 mr-1.5" />
            Fechar
          </Button>
          <Button
            type="button"
            onClick={() => onRepublish(pub)}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(16,185,129,0.35)]"
          >
            <Copy className="w-4 h-4 mr-1.5" />
            Publicar novamente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
