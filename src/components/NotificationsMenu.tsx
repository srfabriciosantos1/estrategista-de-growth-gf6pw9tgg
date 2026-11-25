import React, { useState, useEffect } from 'react'
import { Bell, Check, ExternalLink, Sparkles, Calendar, Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  listNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '@/services/growthExtras'
import { NotificationRecord } from '@/types/growth'
import { Link } from 'react-router-dom'

export function NotificationsMenu() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchNotifs = async () => {
    try {
      const list = await listNotifications()
      setNotifications(list)
      setUnreadCount(list.filter((n) => !n.read).length)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchNotifs()
    const interval = setInterval(fetchNotifs, 10000)
    return () => clearInterval(interval)
  }, [])

  const handleMarkAsRead = async (id: string) => {
    await markNotificationAsRead(id)
    fetchNotifs()
  }

  const handleMarkAll = async () => {
    await markAllNotificationsAsRead()
    fetchNotifs()
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'publication':
        return <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
      case 'stage':
        return <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
      default:
        return <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-full"
          aria-label="Notificações do sistema"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500 text-[10px] font-bold text-slate-950 shadow-[0_0_8px_rgba(6,182,212,0.8)]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 md:w-96 bg-slate-950/95 border-slate-800/80 backdrop-blur-xl text-slate-200 p-0 shadow-2xl rounded-xl z-50"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-white">Notificações</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-[11px] font-medium border border-cyan-500/30">
                {unreadCount} novas
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAll}
              className="text-xs text-slate-400 hover:text-cyan-400 transition-colors flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Marcar todas como lidas
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-900">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Nenhuma notificação no momento.
            </div>
          ) : (
            notifications.slice(0, 10).map((n) => (
              <div
                key={n.id}
                className={`p-3.5 transition-colors flex gap-3 text-left ${
                  n.read ? 'opacity-60 bg-transparent' : 'bg-slate-900/40 hover:bg-slate-900/70'
                }`}
              >
                <div className="mt-0.5">{getIcon(n.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <p
                      className={`text-xs font-semibold truncate ${n.read ? 'text-slate-300' : 'text-cyan-300'}`}
                    >
                      {n.title}
                    </p>
                    {!n.read && (
                      <button
                        onClick={() => handleMarkAsRead(n.id)}
                        className="text-[10px] text-slate-400 hover:text-white"
                        title="Marcar como lida"
                      >
                        Lida
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{n.message}</p>
                  {n.link && (
                    <Link
                      to={n.link}
                      onClick={() => handleMarkAsRead(n.id)}
                      className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline mt-1.5"
                    >
                      <span>Acessar</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <DropdownMenuSeparator className="bg-slate-800/80 m-0" />
        <div className="p-2 text-center bg-slate-950/60 rounded-b-xl">
          <Link
            to="/relatorios"
            className="text-xs text-slate-400 hover:text-cyan-400 transition-colors py-1 block"
          >
            Ver central completa de relatórios e alertas
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
