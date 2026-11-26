import React, { useState } from 'react'
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  Compass,
  Layers,
  PlusCircle,
  CalendarDays,
  Bot,
  BarChart3,
  CreditCard,
  LogOut,
  LogIn,
  Menu,
  X,
  Sparkles,
  Lightbulb,
  User,
  ShieldCheck,
  Building2,
  GitBranch,
  LayoutDashboard,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NotificationsMenu } from '@/components/NotificationsMenu'

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, featured: true },
    { label: 'Minha Empresa', path: '/minha-empresa', icon: Building2 },
    { label: 'Growth System', path: '/minha-empresa/growth-system', icon: GitBranch },
    { label: 'Estratégias', path: '/estrategias', icon: Layers },
    { label: 'Nova Estratégia', path: '/nova-estrategia', icon: PlusCircle },
    { label: 'Agenda de Posts', path: '/agenda', icon: CalendarDays },
    { label: 'Ideias de Post', path: '/ideias-de-post', icon: Lightbulb },
    { label: 'Estrategista IA', path: '/chat', icon: Bot, badge: 'Nativo' },
    { label: 'Relatórios & Métricas', path: '/relatorios', icon: BarChart3 },
    { label: 'Planos', path: '/planos', icon: CreditCard },
  ]

  return (
    <div className="min-h-dvh flex flex-col bg-[#050811] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background ambient tech glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-600/10 rounded-full blur-[128px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-[128px]" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-emerald-600/10 rounded-full blur-[128px]" />
      </div>

      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 via-sky-500 to-indigo-500 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)] group-hover:shadow-[0_0_25px_rgba(6,182,212,0.7)] transition-all">
                <Compass className="w-5 h-5 text-slate-950" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
                  Estrategista de Growth
                </span>
                <span className="hidden sm:inline-block ml-2 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  v3
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            {user && (
              <nav aria-label="Principal" className="hidden md:flex items-center gap-1 ml-4">
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-slate-800/80 text-cyan-400 border border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                            : item.featured
                              ? 'text-cyan-300 hover:text-cyan-200 bg-cyan-500/10 border border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.2)] hover:bg-cyan-500/20'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  )
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <NotificationsMenu />

                <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-800">
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-cyan-400">
                    {user.name ? user.name[0].toUpperCase() : 'U'}
                  </div>
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-medium text-slate-200 truncate max-w-[120px]">
                      {user.name || 'Expert'}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate max-w-[120px]">
                      {user.email}
                    </p>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    signOut()
                    navigate('/')
                  }}
                  className="text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 h-8 px-2.5 text-xs rounded-lg"
                  title="Sair da conta"
                >
                  <LogOut className="w-4 h-4 mr-1 sm:mr-1.5" />
                  <span className="hidden sm:inline">Sair</span>
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="text-slate-300 hover:text-white hover:bg-slate-800 text-xs"
                >
                  <Link to="/login">Entrar</Link>
                </Button>
                <Button
                  size="sm"
                  asChild
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                >
                  <Link to="/login?tab=register">Criar Conta</Link>
                </Button>
              </div>
            )}

            {/* Mobile menu trigger */}
            {user && (
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden text-slate-300 hover:text-white"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            )}
          </div>
        </div>

        {/* Mobile dropdown nav */}
        {mobileMenuOpen && user && (
          <div className="md:hidden border-b border-slate-800 bg-slate-950/95 px-4 pt-2 pb-4 space-y-1">
            <div className="px-3 py-2 mb-2 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-cyan-400">
                {user.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-white">{user.name || 'Expert'}</p>
                <p className="text-[11px] text-slate-400">{user.email}</p>
              </div>
            </div>

            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-slate-800 text-cyan-400 border border-cyan-500/30'
                      : item.featured
                        ? 'text-cyan-300 bg-cyan-500/10 border border-cyan-500/30'
                        : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {/* Main Page Canvas */}
      <main className="flex-1 relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 relative z-10 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-semibold">Estrategista de Growth</span>
            <span>•</span>
            <span>Método de 7 Etapas para Posicionamento e Escala de Experts</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <Link to="/planos" className="hover:text-cyan-400 transition-colors">
              Planos Demo
            </Link>
            <Link to="/agenda" className="hover:text-cyan-400 transition-colors">
              Agenda
            </Link>
            <Link to="/chat" className="hover:text-cyan-400 transition-colors">
              Estrategista IA
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
