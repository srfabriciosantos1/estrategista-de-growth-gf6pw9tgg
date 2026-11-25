import { useState } from 'react'
import { Pencil, ExternalLink, UserPlus } from 'lucide-react'
import type { SocialNetwork, SocialProfileRecord } from '@/types/growth'
import { upsertSocialProfile } from '@/services/growthExtras'
import { NETWORK_LABELS, NETWORK_STYLES, NETWORK_BUTTONS } from '@/lib/networks'
import { NETWORK_ICONS } from '@/lib/networkIcons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'

// Cartão de rede SEM integração (TikTok, YouTube, X): o perfil é cadastrado
// manualmente (nome + URL), igual ao fluxo pré-0.0.2 de Instagram/Facebook/LinkedIn.
export function ManualNetworkCard({
  network,
  profile,
  onSaved,
}: {
  network: SocialNetwork
  profile: SocialProfileRecord | undefined
  onSaved: () => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(profile?.username ?? '')
  const [url, setUrl] = useState(profile?.profile_url ?? '')
  const [isSaving, setIsSaving] = useState(false)

  const st = NETWORK_STYLES[network]
  const Icon = NETWORK_ICONS[network]
  const registered = Boolean(profile)

  const openDialog = () => {
    setName(profile?.username ?? '')
    setUrl(profile?.profile_url ?? '')
    setOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Informe o nome do perfil.')
      return
    }
    if (url.trim() && !/^https?:\/\//i.test(url.trim())) {
      toast.error('A URL do perfil deve começar com http:// ou https://.')
      return
    }
    setIsSaving(true)
    try {
      await upsertSocialProfile({
        network,
        username: name.trim(),
        profile_url: url.trim() || '',
      })
      toast.success(`Perfil de ${NETWORK_LABELS[network]} salvo!`)
      setOpen(false)
      onSaved()
    } catch {
      toast.error('Erro ao salvar o perfil.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg bg-slate-950 border border-slate-800`}>
            <Icon className={`w-4 h-4 ${st.icon}`} />
          </div>
          <p className="text-sm font-bold text-white">{NETWORK_LABELS[network]}</p>
        </div>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${
            registered
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-slate-800/60 text-slate-400 border-slate-700'
          }`}
        >
          {registered ? 'Perfil cadastrado' : 'Não cadastrado'}
        </span>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Sem integração automática: o perfil é cadastrado à mão e as publicações são feitas por você.
      </p>

      {registered && (
        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-0.5">
          <p className="text-xs font-semibold text-slate-200 truncate">{profile!.username}</p>
          {profile!.profile_url ? (
            <a
              href={profile!.profile_url}
              target="_blank"
              rel="noreferrer noopener"
              className="text-[11px] text-cyan-400 hover:text-cyan-300 truncate flex items-center gap-1"
            >
              {profile!.profile_url}
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          ) : (
            <span className="text-[11px] text-slate-500">Sem URL informada</span>
          )}
        </div>
      )}

      <Button
        size="sm"
        variant={registered ? 'outline' : 'default'}
        onClick={openDialog}
        className={`w-full text-xs font-bold ${
          registered
            ? 'border-slate-700 bg-slate-950 text-slate-200 hover:text-white'
            : `${NETWORK_BUTTONS[network]} text-slate-950`
        }`}
      >
        {registered ? (
          <>
            <Pencil className="w-3.5 h-3.5 mr-1.5" /> Editar perfil
          </>
        ) : (
          <>
            <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Cadastrar perfil
          </>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-slate-100 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Icon className={`w-4 h-4 ${st.icon}`} />
              Perfil de {NETWORK_LABELS[network]}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Cadastre manualmente o perfil que você acompanha nesta rede.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-3.5 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor={`mp-name-${network}`} className="text-xs text-slate-300">
                Nome do perfil / @handle
              </Label>
              <Input
                id={`mp-name-${network}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: @maestriaeducacao"
                className="bg-slate-900 border-slate-800 text-xs"
                autoComplete="off"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`mp-url-${network}`} className="text-xs text-slate-300">
                URL do perfil (opcional)
              </Label>
              <Input
                id={`mp-url-${network}`}
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="bg-slate-900 border-slate-800 text-xs"
                autoComplete="off"
              />
            </div>
            <DialogFooter className="pt-1">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className={`text-slate-950 font-bold text-xs ${NETWORK_BUTTONS[network]}`}
              >
                {isSaving ? 'Salvando...' : 'Salvar perfil'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
