import React, { createContext, useContext, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'
import { syncPendingPublications } from '@/services/publications'

interface AuthContextType {
  user: RecordModel | null
  token: string | null
  isLoading: boolean
  signIn: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>
  signUp: (
    email: string,
    pass: string,
    name: string,
  ) => Promise<{ success: boolean; error?: string }>
  signOut: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<RecordModel | null>(pb.authStore.record)
  const [token, setToken] = useState<string | null>(pb.authStore.token)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Initial sync
    setUser(pb.authStore.record)
    setToken(pb.authStore.token)
    setIsLoading(false)

    // Subscribe to auth changes
    const unsubscribe = pb.authStore.onChange((tok, model) => {
      setToken(tok)
      setUser(model)
    })

    return () => {
      unsubscribe()
    }
  }, [])

  // Fallback de segurança (a cada 5 min): promove para 'pronta' somente posts
  // vencidos há mais de 5 minutos que o cron autopublish (cada 2 min) não
  // conseguiu processar. Nunca antecipa um post vencido há pouco tempo —
  // esse é trabalho do cron, que publica de verdade nas redes conectadas.
  useEffect(() => {
    if (!token) return
    syncPendingPublications().catch(() => {})
    const interval = setInterval(
      () => {
        syncPendingPublications().catch(() => {})
      },
      5 * 60 * 1000,
    )
    return () => clearInterval(interval)
  }, [token])

  async function signIn(email: string, pass: string) {
    try {
      const authData = await pb.collection('users').authWithPassword(email, pass)
      setUser(authData.record)
      setToken(authData.token)
      return { success: true }
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Falha ao autenticar. Verifique e-mail e senha.',
      }
    }
  }

  async function signUp(email: string, pass: string, name: string) {
    try {
      await pb.collection('users').create({
        email,
        password: pass,
        passwordConfirm: pass,
        name,
      })
      // Automatically log in after sign up
      return await signIn(email, pass)
    } catch (err: any) {
      return { success: false, error: err.message || 'Falha ao criar conta. Tente novamente.' }
    }
  }

  function signOut() {
    pb.authStore.clear()
    setUser(null)
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
