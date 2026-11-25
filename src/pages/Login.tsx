import React, { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  Compass,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Lock,
  Mail,
  User,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from 'sonner'

export default function Login() {
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login'
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab)

  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  // Login form state
  const [loginEmail, setLoginEmail] = useState('sr.fabriciosantos1@gmail.com')
  const [loginPassword, setLoginPassword] = useState('Skip@Pass')
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  // Register form state
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginEmail || !loginPassword) {
      toast.error('Informe e-mail e senha.')
      return
    }
    setIsLoggingIn(true)
    const res = await signIn(loginEmail, loginPassword)
    setIsLoggingIn(false)

    if (res.success) {
      toast.success('Bem-vindo de volta!')
      navigate('/estrategias')
    } else {
      toast.error(res.error || 'Erro ao entrar.')
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!regName || !regEmail || !regPassword) {
      toast.error('Preencha todos os campos para se cadastrar.')
      return
    }
    if (regPassword.length < 8) {
      toast.error('A senha deve conter pelo menos 8 caracteres.')
      return
    }
    setIsRegistering(true)
    const res = await signUp(regEmail, regPassword, regName)
    setIsRegistering(false)

    if (res.success) {
      toast.success('Conta criada com sucesso! Dados salvos por usuário.')
      navigate('/estrategias')
    } else {
      toast.error(res.error || 'Erro ao cadastrar.')
    }
  }

  return (
    <div className="py-6 flex flex-col items-center justify-center min-h-[calc(100vh-12rem)]">
      <div className="w-full max-w-md">
        {/* Glow & Title Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-indigo-600 mb-3 shadow-[0_0_30px_rgba(6,182,212,0.5)]">
            <Compass className="w-6 h-6 text-slate-950" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Estrategista de Growth</h1>
          <p className="text-xs text-slate-400 mt-1">
            Plataforma em 7 Etapas para Posicionamento e Escala de Experts
          </p>
        </div>

        <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-xl shadow-2xl">
          <CardHeader className="pb-4">
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as 'login' | 'register')}
              className="w-full"
            >
              <TabsList className="grid grid-cols-2 bg-slate-950/60 border border-slate-800 p-1">
                <TabsTrigger
                  value="login"
                  className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 text-xs font-semibold"
                >
                  Entrar
                </TabsTrigger>
                <TabsTrigger
                  value="register"
                  className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-300 text-xs font-semibold"
                >
                  Criar Conta
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          <CardContent>
            {activeTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-xs text-slate-300">
                    E-mail
                  </Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="pl-9 bg-slate-950/60 border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password" className="text-xs text-slate-300">
                      Senha
                    </Label>
                    <span className="text-[11px] text-cyan-400/80 hover:underline cursor-pointer">
                      Esqueci a senha
                    </span>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pl-9 bg-slate-950/60 border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-[11px] text-cyan-300 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Conta demonstração pré-carregada:</strong>
                    <br />
                    E-mail: <code className="text-white">sr.fabriciosantos1@gmail.com</code> |
                    Senha: <code className="text-white">Skip@Pass</code>
                  </span>
                </div>

                <Button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                >
                  {isLoggingIn ? 'Entrando...' : 'Acessar Plataforma'}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name" className="text-xs text-slate-300">
                    Seu Nome ou Nome do Expert
                  </Label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Input
                      id="reg-name"
                      type="text"
                      placeholder="Ex: Dra. Mariana Costa"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="pl-9 bg-slate-950/60 border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-email" className="text-xs text-slate-300">
                    E-mail de Acesso
                  </Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="expert@seuemail.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="pl-9 bg-slate-950/60 border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-password" className="text-xs text-slate-300">
                    Senha (mínimo 8 caracteres)
                  </Label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="pl-9 bg-slate-950/60 border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                  <div className="flex items-center gap-1.5 text-cyan-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Isolamento de dados por usuário
                  </div>
                  <p>
                    Suas estratégias, postagens agendadas, conversas com a IA e métricas ficam
                    exclusivamente na sua conta.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={isRegistering}
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                >
                  {isRegistering ? 'Criando conta...' : 'Cadastrar e Começar'}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Feature summary pills */}
        <div className="mt-6 grid grid-cols-2 gap-2 text-center text-[11px] text-slate-400">
          <div className="p-2 rounded-lg bg-slate-900/40 border border-slate-800/60">
            ✓ 7 Etapas Guiadas
          </div>
          <div className="p-2 rounded-lg bg-slate-900/40 border border-slate-800/60">
            ✓ Estrategista IA Nativo
          </div>
        </div>
      </div>
    </div>
  )
}
