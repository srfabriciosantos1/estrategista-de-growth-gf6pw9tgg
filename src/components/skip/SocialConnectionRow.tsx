import { useEffect } from 'react'
import {
  connect,
  disconnect,
  listConnectors,
  ConnectPopupBlockedError,
  type ConnectorStatus,
} from '../../lib/skipConnectors'

const statusText: Record<ConnectorStatus, string> = {
  connected: 'Conectado',
  expired: 'Conexão expirada',
  not_connected: 'Não conectado',
}

const statusStyles: Record<ConnectorStatus, string> = {
  connected: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  expired: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  not_connected: 'bg-slate-700/40 text-slate-400 border-slate-600/40',
}

const buttonStyles: Record<ConnectorStatus, string> = {
  connected: 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-500',
  expired: 'border-amber-500/50 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20',
  not_connected:
    'border-cyan-500/50 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 shadow-[0_0_12px_rgba(6,182,212,0.15)]',
}

const labelFor = (status: ConnectorStatus, name: string) =>
  status === 'connected' ? 'Desconectar' : status === 'expired' ? 'Reconectar' : 'Conectar'

/** One social network row: icon, live connector status, connect/reconnect/disconnect. */
export function SocialConnectionRow({
  toolkit,
  name,
  icon,
  hint,
  status,
  onStatus,
}: {
  toolkit: string
  name: string
  icon: React.ReactNode
  hint: string
  status: ConnectorStatus | null
  onStatus: (toolkit: string, status: ConnectorStatus) => void
}) {
  // Load the status on mount.
  useEffect(() => {
    let cancelled = false
    listConnectors()
      .then((all) => {
        const found = all.find((c) => c.toolkit === toolkit)
        if (!cancelled && found) onStatus(toolkit, found.status)
      })
      .catch(() => {
        // The row stays with status null (button disabled) until a retry.
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolkit])

  // Coming back from the provider's consent window refreshes the state.
  useEffect(() => {
    let cancelled = false
    const refresh = () => {
      listConnectors()
        .then((all) => {
          const found = all.find((c) => c.toolkit === toolkit)
          if (!cancelled && found) onStatus(toolkit, found.status)
        })
        .catch(() => {})
    }
    window.addEventListener('focus', refresh)
    return () => {
      cancelled = true
      window.removeEventListener('focus', refresh)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolkit])

  const toggle = async () => {
    if (!status) return
    try {
      if (status === 'connected') {
        await disconnect(toolkit)
        onStatus(toolkit, 'not_connected')
      } else {
        await connect(toolkit)
        onStatus(toolkit, 'connected')
      }
    } catch (e: unknown) {
      if (e instanceof ConnectPopupBlockedError) {
        // The browser blocked the consent window: offer it as a link.
        window.open(e.url, '_blank', 'noopener')
      }
    }
  }

  return (
    <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 shrink-0">{icon}</div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs font-bold text-white">{name}</p>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full border font-semibold ${
                status ? statusStyles[status] : 'bg-slate-800/60 text-slate-500 border-slate-700'
              }`}
            >
              {status ? statusText[status] : 'Verificando…'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">{hint}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={toggle}
        disabled={!status || status === null}
        aria-busy={false}
        className={`shrink-0 inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
          status ? buttonStyles[status] : ''
        }`}
      >
        {status ? labelFor(status, name) : '…'}
      </button>
    </div>
  )
}
