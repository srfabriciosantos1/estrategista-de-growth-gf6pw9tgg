import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { updatePostIdea, deletePostIdea } from '@/services/postIdeas'
import type { PostIdeaRecord, PostIdeaStatus } from '@/types/postIdeas'
import {
  POST_IDEA_STATUS_LABELS,
  POST_IDEA_STATUS_STYLES,
  POST_IDEA_PILLAR_LABELS,
  POST_IDEA_PILLAR_STYLES,
  POST_IDEA_FORMAT_LABELS,
  type PostIdeaPillar,
  type PostIdeaFormat,
} from '@/types/postIdeas'
import { NETWORK_LABELS, NETWORK_STYLES } from '@/lib/networks'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { CalendarDays, CheckCircle, XCircle, Pencil, Send, Trash2, Lightbulb } from 'lucide-react'

interface IdeaCardProps {
  idea: PostIdeaRecord
  onChanged: () => void
}

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${className}`}
    >
      {children}
    </span>
  )
}

export function IdeaCard({ idea, onChanged }: IdeaCardProps) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(idea.title)
  const [hook, setHook] = useState(idea.hook)
  const [caption, setCaption] = useState(idea.caption)
  const [cta, setCta] = useState(idea.cta)
  const [saving, setSaving] = useState(false)

  const isDescartada = idea.status === 'descartada'

  const saveEdit = async () => {
    if (!title.trim()) {
      toast.error('O tema da ideia não pode ficar vazio.')
      return
    }
    setSaving(true)
    try {
      await updatePostIdea(idea.id, {
        title: title.trim(),
        hook: hook.trim(),
        caption: caption.trim(),
        cta: cta.trim(),
      })
      toast.success('Ideia atualizada!')
      setEditing(false)
      onChanged()
    } catch {
      toast.error('Erro ao salvar a edição.')
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: PostIdeaStatus) => {
    try {
      await updatePostIdea(idea.id, { status })
      toast.success(`Ideia marcada como "${POST_IDEA_STATUS_LABELS[status]}".`)
      onChanged()
    } catch {
      toast.error('Erro ao atualizar o status.')
    }
  }

  const remove = async () => {
    if (!window.confirm('Excluir esta ideia definitivamente?')) return
    try {
      await deletePostIdea(idea.id)
      toast.success('Ideia excluída.')
      onChanged()
    } catch {
      toast.error('Erro ao excluir a ideia.')
    }
  }

  const schedule = () => {
    // Leva a ideia para o diálogo da Agenda via router state — a página da
    // Agenda preenche legenda, redes e título com o que vier aqui.
    navigate('/agenda', {
      state: {
        prefill: {
          caption: [idea.hook, idea.caption, idea.cta].filter(Boolean).join('\n\n'),
          networks: idea.networks,
          title: idea.title,
          ideaId: idea.id,
        },
      },
    })
  }

  return (
    <Card
      className={`bg-slate-900/70 border-slate-800/80 hover:border-slate-700 transition-all ${
        isDescartada ? 'opacity-50' : ''
      }`}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Pill className={POST_IDEA_STATUS_STYLES[idea.status]}>
                {POST_IDEA_STATUS_LABELS[idea.status]}
              </Pill>
              <Pill className={POST_IDEA_PILLAR_STYLES[idea.content_pillar]}>
                {POST_IDEA_PILLAR_LABELS[idea.content_pillar]}
              </Pill>
              <Pill className="bg-slate-500/15 text-slate-300 border-slate-500/30">
                {POST_IDEA_FORMAT_LABELS[idea.format]}
              </Pill>
              {idea.networks.map((net) => (
                <Pill
                  key={net}
                  className={`${NETWORK_STYLES[net].selectedBg} ${NETWORK_STYLES[net].selectedText} ${NETWORK_STYLES[net].selectedBorder}`}
                >
                  {(() => {
                    const Icon = NETWORK_ICONS[net]
                    return Icon ? <Icon className="w-3 h-3" /> : null
                  })()}
                  {NETWORK_LABELS[net]}
                </Pill>
              ))}
              {idea.suggested_day > 0 && (
                <Pill className="bg-cyan-500/10 text-cyan-300 border-cyan-500/30">
                  <CalendarDays className="w-3 h-3" />
                  Dia {idea.suggested_day}
                </Pill>
              )}
            </div>
            {editing ? (
              <div className="space-y-2 pt-1">
                <div className="space-y-1">
                  <Label htmlFor={`idea-title-${idea.id}`} className="text-xs text-slate-300">
                    Tema
                  </Label>
                  <Input
                    id={`idea-title-${idea.id}`}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-slate-100 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`idea-hook-${idea.id}`} className="text-xs text-slate-300">
                    Gancho
                  </Label>
                  <Input
                    id={`idea-hook-${idea.id}`}
                    value={hook}
                    onChange={(e) => setHook(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-slate-100 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`idea-caption-${idea.id}`} className="text-xs text-slate-300">
                    Legenda
                  </Label>
                  <Textarea
                    id={`idea-caption-${idea.id}`}
                    rows={5}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-slate-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`idea-cta-${idea.id}`} className="text-xs text-slate-300">
                    CTA
                  </Label>
                  <Input
                    id={`idea-cta-${idea.id}`}
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-slate-100 text-sm"
                  />
                </div>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-bold text-white leading-snug">{idea.title}</h3>
                {idea.hook && (
                  <p className="text-xs text-cyan-200/90 leading-relaxed">
                    <span className="font-semibold text-cyan-400">Gancho:</span> {idea.hook}
                  </p>
                )}
                {idea.caption && (
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-4 whitespace-pre-line">
                    {idea.caption}
                  </p>
                )}
                {idea.cta && (
                  <p className="text-xs text-emerald-300/90 leading-relaxed">
                    <span className="font-semibold">CTA:</span> {idea.cta}
                  </p>
                )}
                {idea.product && idea.product.toLowerCase() !== 'nenhum' && (
                  <p className="text-[11px] text-slate-400">
                    Produto da escada:{' '}
                    <span className="text-amber-300 font-medium">{idea.product}</span>
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-2.5 flex-wrap">
          {editing ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditing(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={saveEdit}
                disabled={saving}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Excluir ideia"
                onClick={remove}
                className="text-slate-500 hover:text-rose-400 h-8 w-8"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStatus(isDescartada ? 'sugerida' : 'descartada')}
                className="border-slate-800 bg-slate-950 text-slate-300 hover:text-white text-xs"
              >
                {isDescartada ? (
                  <>
                    <Lightbulb className="w-3.5 h-3.5 mr-1" />
                    Restaurar
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5 mr-1" />
                    Descartar
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStatus(idea.status === 'aprovada' ? 'sugerida' : 'aprovada')}
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:text-emerald-200 text-xs"
              >
                <CheckCircle className="w-3.5 h-3.5 mr-1" />
                {idea.status === 'aprovada' ? 'Desaprovar' : 'Aprovar'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditing(true)}
                className="text-slate-300 hover:text-white text-xs"
              >
                <Pencil className="w-3.5 h-3.5 mr-1" />
                Editar
              </Button>
              <Button
                size="sm"
                onClick={schedule}
                disabled={isDescartada}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                <Send className="w-3.5 h-3.5 mr-1" />
                Agendar
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
