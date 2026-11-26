import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import {
  listPublications,
  createPublication,
  updatePublication,
  deletePublication,
  syncPendingPublications,
} from '@/services/publications'
import { listStrategies } from '@/services/strategies'
import {
  PublicationRecord,
  PublishNetworkResult,
  StrategyRecord,
  SocialNetwork,
} from '@/types/growth'
import { StatusPill } from '@/components/StatusPill'
import {
  NETWORKS,
  NETWORK_LABELS,
  NETWORK_STYLES,
  MANUAL_NETWORKS as MANUAL_LIST,
} from '@/lib/networks'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import {
  CalendarDays,
  PlusCircle,
  Clock,
  Trash2,
  CheckCircle,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Send,
  Share2,
  Hand,
  Copy,
  FlaskConical,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { updatePostIdea } from '@/services/postIdeas'
import { PublicationMediaPicker } from '@/components/publications/PublicationMediaPicker'
import { PublicationDetailDialog } from '@/components/publications/PublicationDetailDialog'
import { MediaThumbStrip, MediaBadge } from '@/components/publications/MediaThumbStrip'
import { publicationFileUrl, type MediaFileInput } from '@/lib/publicationMedia'

export interface PostIdeaPrefill {
  caption: string
  networks?: SocialNetwork[]
  title?: string
  ideaId?: string
}

/** Formato da publicação no diálogo de nova publicação. */
type PublicationFormMode = 'create' | 'republish'

/**
 * Baixa a mídia já salva de uma publicação e devolve como File, pronta para
 * ser reanexada em uma nova publicação (republicação). Nada é movido ou
 * alterado no registro original — a cópia usa arquivos novos.
 */
async function fetchSavedMediaAsFiles(
  recordId: string,
  filenames: string[],
): Promise<MediaFileInput[]> {
  const items: MediaFileInput[] = []
  for (const name of filenames) {
    try {
      const res = await fetch(publicationFileUrl(recordId, name))
      if (!res.ok) throw new Error(String(res.status))
      const blob = await res.blob()
      items.push({ file: new File([blob], name, { type: blob.type }) })
    } catch {
      // Falha ao baixar um arquivo: segue com o restante em vez de falhar tudo.
    }
  }
  return items
}

export default function SchedulePage() {
  const location = useLocation()
  const [publications, setPublications] = useState<PublicationRecord[]>([])
  const [strategies, setStrategies] = useState<StrategyRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)

  // New publication modal
  const [modalOpen, setModalOpen] = useState(false)
  const [caption, setCaption] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('10:00')
  const [selectedNetworks, setSelectedNetworks] = useState<SocialNetwork[]>([
    'instagram',
    'linkedin',
  ])
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>('')
  const [mediaFiles, setMediaFiles] = useState<MediaFileInput[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Ideia enviada pela tela "Ideias de Post" via router state: abre o diálogo
  // já preenchido com a legenda (gancho + legenda + CTA), redes e tema.
  const prefillIdea = useMemo(() => {
    const state = location.state as { prefill?: PostIdeaPrefill } | null
    return state?.prefill ?? null
  }, [location.state])
  const prefillAppliedRef = useRef(false)
  useEffect(() => {
    if (prefillIdea && !prefillAppliedRef.current) {
      prefillAppliedRef.current = true
      setCaption(prefillIdea.caption)
      if (prefillIdea.networks?.length) {
        setSelectedNetworks(prefillIdea.networks)
      }
      setModalOpen(true)
    }
  }, [prefillIdea])

  // Redes manuais escolhidas (TikTok/YouTube/X): geram o lembrete no formulário
  // e, no backend, nunca tentam publicação via API — viram 'pronta' + aviso.
  // Detalhe: publicação aberta na visão integral. Republicar: abre o mesmo
  // diálogo de criação, pré-preenchido como cópia (legenda + mídia + redes),
  // para o usuário só escolher nova data/hora.
  const [detailPub, setDetailPub] = useState<PublicationRecord | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formMode, setFormMode] = useState<PublicationFormMode>('create')

  const openDetail = (pub: PublicationRecord) => {
    setDetailPub(pub)
    setDetailOpen(true)
  }

  const handleRepublish = (pub: PublicationRecord) => {
    setDetailOpen(false)
    setFormMode('republish')
    setCaption(pub.caption)
    setSelectedNetworks(pub.networks.length > 0 ? pub.networks : selectedNetworks)
    setSelectedStrategyId(pub.strategy_id || '')
    setMediaFiles([]) // a mídia é copiada via republishMedia (arquivos salvos)
    setRepublishMedia(pub.media || [])
    setRepublishSourceId(pub.id)
    const next = new Date()
    next.setDate(next.getDate() + 1)
    setScheduledDate(next.toISOString().split('T')[0])
    setScheduledTime('10:00')
    setModalOpen(true)
  }

  // Mídia já salva da publicação original, copiada ao republicar: filenames
  // (o createPublication anexa os arquivos baixados do registro original).
  const [republishMedia, setRepublishMedia] = useState<string[]>([])
  const [republishSourceId, setRepublishSourceId] = useState<string | null>(null)

  const selectedManual = selectedNetworks.filter((n) => MANUAL_LIST.includes(n))
  const hasManualSelection = selectedManual.length > 0
  const manualLabels = selectedManual.map((n) => NETWORK_LABELS[n]).join(', ')

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [pubs, strats] = await Promise.all([listPublications(), listStrategies()])
      setPublications(pubs)
      setStrategies(strats)
    } catch {
      toast.error('Erro ao carregar publicações.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    // Set default tomorrow date
    const tom = new Date()
    tom.setDate(tom.getDate() + 1)
    setScheduledDate(tom.toISOString().split('T')[0])
  }, [])

  const handleSync = async () => {
    setIsSyncing(true)
    try {
      const count = await syncPendingPublications()
      if (count > 0) {
        toast.success(
          `${count} publicação(ões) agora com status 'pronta para publicar' e notificadas!`,
        )
      } else {
        toast.info('Nenhuma publicação pendente para transição imediata.')
      }
      await loadData()
    } catch {
      toast.error('Erro ao verificar agenda.')
    } finally {
      setIsSyncing(false)
    }
  }

  const toggleNetwork = (net: SocialNetwork) => {
    if (selectedNetworks.includes(net)) {
      if (selectedNetworks.length === 1) {
        toast.error('Selecione pelo menos uma rede social.')
        return
      }
      setSelectedNetworks(selectedNetworks.filter((n) => n !== net))
    } else {
      setSelectedNetworks([...selectedNetworks, net])
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!caption.trim() || !scheduledDate || !scheduledTime) {
      toast.error('Preencha legenda, data e hora da publicação.')
      return
    }

    const isoString = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString()

    setIsSubmitting(true)
    try {
      // Republicação: a mídia da publicação original (já salva no PocketBase)
      // é baixada e reanexada — a original não é alterada, nada é movido.
      let copyMedia: MediaFileInput[] = []
      if (formMode === 'republish' && republishSourceId && republishMedia.length > 0) {
        copyMedia = await fetchSavedMediaAsFiles(republishSourceId, republishMedia)
      }

      // Após a publicação automática (cron), o status pode vir 'publicada',
      // 'parcial' ou 'pronta' dependendo das redes conectadas.
      const created = await createPublication({
        caption: caption.trim(),
        scheduled_date: isoString,
        networks: selectedNetworks,
        strategy_id: selectedStrategyId || undefined,
        media: [...mediaFiles, ...copyMedia],
      })

      // Publicação criada a partir de uma ideia: marca a ideia como 'agendada'.
      if (prefillIdea?.ideaId) {
        try {
          await updatePostIdea(prefillIdea.ideaId, { status: 'agendada' })
        } catch {
          /* a publicação já foi criada; falha aqui não desfaz o agendamento */
        }
      }

      if (created.status === 'pronta') {
        toast.info(
          "Publicação agendada, mas o horário já passou e nenhuma rede está conectada: o post ficou 'pronto para publicar' manualmente.",
        )
      } else {
        toast.success(
          'Publicação agendada! Na hora marcada ela será publicada automaticamente nas redes conectadas.',
        )
      }

      setModalOpen(false)
      setCaption('')
      setMediaFiles([])
      setRepublishMedia([])
      setRepublishSourceId(null)
      setFormMode('create')
      loadData()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao agendar publicação.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleMarkAsPublished = async (pub: PublicationRecord) => {
    try {
      // Marcação manual: publica "fora do app" (ex.: o usuário subiu à mão).
      // Grava o resultado por rede e notifica — status 'publicada' sem
      // publish_results preenchido nunca é um estado válido.
      const results: Partial<Record<SocialNetwork, PublishNetworkResult>> = {}
      for (const net of pub.networks) {
        results[net] = { status: 'publicada', manual: true }
      }
      await updatePublication(pub.id, {
        status: 'publicada',
        publish_results: results,
        notified: true,
      })
      toast.success('Publicação marcada como publicada na rede!')
      loadData()
    } catch {
      toast.error('Erro ao atualizar status.')
    }
  }

  // Exclusão: confirmada em um AlertDialog (window.confirm é bloqueado em
  // previews em iframe e retornava false em silêncio — o botão "não fazia nada").
  const [deleteTarget, setDeleteTarget] = useState<PublicationRecord | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deletePublication(deleteTarget.id)
      toast.success('Publicação removida da agenda.')
      setDeleteTarget(null)
      loadData()
    } catch {
      toast.error('Erro ao excluir publicação.')
    } finally {
      setIsDeleting(false)
    }
  }

  const renderNetworkIcon = (net: string) => {
    const Icon = NETWORK_ICONS[net]
    if (!Icon) return null
    return <Icon className={`w-3.5 h-3.5 ${NETWORK_STYLES[net as SocialNetwork].icon}`} />
  }

  return (
    <div className="space-y-6 py-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <CalendarDays className="w-7 h-7 text-emerald-400" />
            Agenda de Publicações
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Planeje suas postagens multicanal. Na hora marcada, elas são publicadas automaticamente
            nas redes que você conectou em Relatórios → Conexões de Redes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSync}
            disabled={isSyncing}
            className="border-slate-800 bg-slate-900/60 text-slate-300 hover:text-white hover:bg-slate-800 text-xs flex items-center gap-1.5"
            title="Verificar horários programados agora"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            Sincronizar Status
          </Button>

          <Button
            onClick={() => {
              setFormMode('create')
              setRepublishMedia([])
              setRepublishSourceId(null)
              setModalOpen(true)
            }}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_0_20px_rgba(16,185,129,0.4)]"
          >
            <PlusCircle className="w-4 h-4 mr-1.5" />
            Agendar Publicação
          </Button>
        </div>
      </div>

      {/* Info notice bar */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md flex items-start gap-3 text-xs text-slate-300">
        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Fluxo do Agendamento:</strong> Na data/hora marcada, o app
          publica automaticamente nas redes{' '}
          <span className="text-cyan-300 font-semibold">conectadas</span> (Instagram, Facebook e
          LinkedIn em Relatórios → Conexões de Redes) e notifica o resultado. Rede sem conexão: o
          post fica <span className="text-emerald-400 font-semibold">'pronto para publicar'</span>{' '}
          manualmente e você é avisado.
        </div>
      </div>

      {/* Publications List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-slate-900/40 border border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : publications.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/30 border border-slate-800/80 space-y-3">
          <CalendarDays className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-semibold text-white">Nenhuma publicação agendada</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Cadastre um post com data, hora e redes sociais para testar o gatilho automático de
            notificação.
          </p>
          <Button
            onClick={() => {
              setFormMode('create')
              setRepublishMedia([])
              setRepublishSourceId(null)
              setModalOpen(true)
            }}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
          >
            Agendar Primeiro Post
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {publications.map((pub) => {
            const pubDate = new Date(pub.scheduled_date)
            const isReady = pub.status === 'pronta'
            const isPublished = pub.status === 'publicada'
            const media = pub.media || []
            const hasVideoMedia = media.some((f) => /\.mp4$/i.test(f))
            const hasManualNet = pub.networks.some((n) => MANUAL_LIST.includes(n))
            // Publicação de teste automático: nunca deve se confundir com post real.
            const isTest = pub.test === true

            return (
              <Card
                key={pub.id}
                className={`bg-slate-900/70 border-slate-800/80 hover:border-slate-700 transition-all ${
                  isReady
                    ? 'border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.15)] bg-emerald-950/10'
                    : ''
                }`}
              >
                <CardContent className="p-4 relative flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Card inteiro clicável — botão em overlay (stretched-link):
                      abre a visão integral da publicação. Ações reais (baixar
                      mídia, marcar, excluir) ficam acima dele com z-10. */}
                  <button
                    type="button"
                    onClick={() => openDetail(pub)}
                    aria-label={`Ver detalhes completos da publicação de ${pubDate.toLocaleDateString(
                      'pt-BR',
                    )} (status: ${pub.status})`}
                    className="absolute inset-0 z-0 h-full w-full cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  />
                  {/* Left Column: Date badge and Caption */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0 pointer-events-none">
                    <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center shrink-0 w-16">
                      <span className="block text-[10px] font-bold text-slate-400 uppercase">
                        {pubDate.toLocaleDateString('pt-BR', { month: 'short' })}
                      </span>
                      <span className="block text-lg font-extrabold text-white leading-tight">
                        {pubDate.getDate()}
                      </span>
                      <span className="block text-[10px] font-mono text-cyan-400">
                        {pubDate.toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusPill
                          status={pub.status}
                          hint={
                            isReady && pub.networks.some((n) => MANUAL_LIST.includes(n))
                              ? `Publicar manualmente na rede: ${pub.networks
                                  .filter((n) => MANUAL_LIST.includes(n))
                                  .map((n) => NETWORK_LABELS[n])
                                  .join(', ')}`
                              : undefined
                          }
                        />
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                          {pub.networks.map((net) => (
                            <span key={net}>{renderNetworkIcon(net)}</span>
                          ))}
                        </div>
                        {isTest && (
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
                      </div>

                      <p className="text-xs sm:text-sm text-slate-200 line-clamp-2 leading-relaxed">
                        {pub.caption}
                      </p>

                      {media.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap pt-0.5">
                          <MediaThumbStrip recordId={pub.id} filenames={media} />
                          <MediaBadge count={media.length} hasVideo={hasVideoMedia} />
                        </div>
                      )}

                      {pub.publish_results && Object.keys(pub.publish_results).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {Object.entries(pub.publish_results).map(([net, res]) => (
                            <span
                              key={net}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                                res.status === 'publicada'
                                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                              }`}
                              title={
                                res.error ||
                                res.warning ||
                                (res.post_id ? `ID: ${res.post_id}` : '')
                              }
                            >
                              {renderNetworkIcon(net as SocialNetwork)}
                              {res.status === 'publicada'
                                ? res.warning
                                  ? 'Publicada (com aviso)'
                                  : 'Publicada'
                                : res.error
                                  ? res.error.length > 40
                                    ? `${res.error.slice(0, 40)}…`
                                    : res.error
                                  : 'Falhou'}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Actions */}
                  <div className="relative z-10 flex items-center justify-end gap-2 shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-slate-800">
                    {isReady && (
                      <Button
                        size="sm"
                        onClick={() => handleMarkAsPublished(pub)}
                        className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-[0_0_12px_rgba(16,185,129,0.3)]"
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                        Marcar como Publicado
                      </Button>
                    )}

                    {!isReady && !isPublished && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          updatePublication(pub.id, { status: 'pronta' }).then(() => {
                            toast.success("Status antecipado para 'pronta para publicar'!")
                            loadData()
                          })
                        }}
                        className="border-slate-800 bg-slate-950 text-slate-300 hover:text-white text-xs"
                      >
                        Antecipar p/ Pronta
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(pub)}
                      className="text-slate-500 hover:text-rose-400"
                      aria-label={`Excluir publicação de ${pubDate.toLocaleDateString('pt-BR')}`}
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* New/republish Publication Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-emerald-400" />
              {formMode === 'republish' ? 'Republicar Publicação' : 'Agendar Nova Publicação'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              {formMode === 'republish' ? (
                <>
                  Cópia republicada: legenda, mídia e redes já preenchidas a partir da publicação
                  original — escolha a nova data e hora e confirme. A original permanece intacta.
                </>
              ) : (
                <>Escolha as redes de destino, a data e hora e redija a legenda da publicação.</>
              )}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300 font-medium">Redes Sociais</Label>
              <div className="flex flex-wrap gap-2">
                {NETWORKS.map((net) => {
                  const st = NETWORK_STYLES[net]
                  const selected = selectedNetworks.includes(net)
                  const Icon = NETWORK_ICONS[net]
                  return (
                    <button
                      key={net}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleNetwork(net)}
                      className={`flex-1 min-w-[calc(33.333%-0.5rem)] py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                        selected
                          ? `${st.selectedBg} ${st.selectedBorder} ${st.selectedText} ${st.glow}`
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${selected ? '' : st.icon}`} />
                      {NETWORK_LABELS[net]}
                    </button>
                  )
                })}
              </div>
              {hasManualSelection && (
                <p className="text-[11px] text-amber-300/90 flex items-center gap-1.5 pt-0.5">
                  <Hand className="w-3.5 h-3.5 shrink-0" />
                  {manualLabels} não publicam via API: na hora marcada, a publicação fica{' '}
                  <span className="font-semibold">'pronta para publicar'</span> com lembrete para
                  você publicar manualmente na rede.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pub-date" className="text-xs text-slate-300">
                  Data de Publicação
                </Label>
                <Input
                  id="pub-date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="bg-slate-900 border-slate-800 text-slate-100 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pub-time" className="text-xs text-slate-300">
                  Horário (24h)
                </Label>
                <Input
                  id="pub-time"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="bg-slate-900 border-slate-800 text-slate-100 text-xs"
                  required
                />
              </div>
            </div>

            {strategies.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">
                  Vincular a uma Estratégia (Opcional)
                </Label>
                <Select value={selectedStrategyId} onValueChange={setSelectedStrategyId}>
                  <SelectTrigger className="bg-slate-900 border-slate-800 text-xs text-slate-200">
                    <SelectValue placeholder="Selecione uma estratégia..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-950 border-slate-800 text-slate-200">
                    <SelectItem value="">Nenhuma estratégia específica</SelectItem>
                    {strategies.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.expert})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="pub-caption" className="text-xs text-slate-300">
                Texto / Legenda do Post
              </Label>
              <Textarea
                id="pub-caption"
                rows={4}
                placeholder="Escreva a legenda com o gancho nos primeiros segundos e CTA no final..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="bg-slate-900 border-slate-800 text-slate-100 text-xs resize-none"
                required
              />
            </div>

            <PublicationMediaPicker value={mediaFiles} onChange={setMediaFiles} />
            {formMode === 'republish' && republishMedia.length > 0 && (
              <p className="text-[11px] text-cyan-300/90 flex items-center gap-1.5 -mt-2">
                <Copy className="w-3.5 h-3.5 shrink-0" />
                {republishMedia.length} arquivo(s) de mídia da publicação original serão copiados
                junto (imagem/vídeo/carrossel).
              </p>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                {isSubmitting
                  ? formMode === 'republish'
                    ? 'Republicando...'
                    : 'Agendando...'
                  : formMode === 'republish'
                    ? 'Republicar Publicação'
                    : 'Confirmar Agendamento'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Visão detalhada: legenda integral, mídia completa, redes, resultado
          por rede e notificações relacionadas. */}
      <PublicationDetailDialog
        open={detailOpen}
        publication={detailPub}
        onOpenChange={setDetailOpen}
        onRepublish={handleRepublish}
      />

      {/* Confirmação de exclusão: foca o Cancelar, ignora clique fora. */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent className="bg-slate-950 border-slate-800 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Excluir publicação?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              A publicação
              {deleteTarget
                ? ` de ${new Date(deleteTarget.scheduled_date).toLocaleDateString('pt-BR')} às ${new Date(
                    deleteTarget.scheduled_date,
                  ).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                : ''}{' '}
              será removida da agenda permanentemente. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeleting}
              className="bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault() // mantém o diálogo aberto até a exclusão terminar
                handleDelete()
              }}
              className="bg-rose-600 text-white hover:bg-rose-500"
            >
              {isDeleting ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
