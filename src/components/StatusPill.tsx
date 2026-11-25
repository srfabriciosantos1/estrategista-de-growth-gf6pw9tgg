import React from 'react'
import { cn } from '@/lib/utils'
import { CheckCircle2, Clock, PlayCircle, PauseCircle, AlertCircle } from 'lucide-react'

interface StatusPillProps {
  status:
    | 'em_andamento'
    | 'concluida'
    | 'pausada'
    | 'agendada'
    | 'pronta'
    | 'publicada'
    | 'ativo'
    | 'pendente'
    | 'cancelado'
    | string
  size?: 'sm' | 'md'
  className?: string
  /** Texto extra dentro da pílula (ex.: lembrete de publicação manual na rede). */
  hint?: string
}

export function StatusPill({ status, size = 'sm', className, hint }: StatusPillProps) {
  const configs: Record<
    string,
    { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    // Strategy statuses
    em_andamento: {
      label: 'Em Andamento',
      bg: 'bg-cyan-500/10',
      text: 'text-cyan-400',
      border: 'border-cyan-500/30',
      icon: <PlayCircle className="w-3 h-3" />,
    },
    concluida: {
      label: 'Concluída',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    pausada: {
      label: 'Pausada',
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      icon: <PauseCircle className="w-3 h-3" />,
    },
    // Publication statuses
    agendada: {
      label: 'Agendada',
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/30',
      icon: <Clock className="w-3 h-3" />,
    },
    pronta: {
      label: 'Pronta para publicar',
      bg: 'bg-emerald-500/20',
      text: 'text-emerald-300',
      border: 'border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.25)]',
      icon: <CheckCircle2 className="w-3 h-3 animate-pulse" />,
    },
    publicada: {
      label: 'Publicada',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    parcial: {
      label: 'Parcial',
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      icon: <AlertCircle className="w-3 h-3" />,
    },
    // Subscription statuses
    ativo: {
      label: 'Ativo',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    pendente: {
      label: 'Pendente',
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      icon: <AlertCircle className="w-3 h-3" />,
    },
    cancelado: {
      label: 'Cancelado',
      bg: 'bg-rose-500/10',
      text: 'text-rose-400',
      border: 'border-rose-500/30',
      icon: <AlertCircle className="w-3 h-3" />,
    },
  }

  const item = configs[status] || {
    label: status,
    bg: 'bg-slate-500/10',
    text: 'text-slate-300',
    border: 'border-slate-500/20',
    icon: null,
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide uppercase',
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3.5 py-1 text-xs',
        item.bg,
        item.text,
        item.border,
        className,
      )}
    >
      {item.icon}
      <span>{item.label}</span>
      {hint && (
        <span className="normal-case font-normal tracking-normal text-slate-300/90">— {hint}</span>
      )}
    </span>
  )
}
