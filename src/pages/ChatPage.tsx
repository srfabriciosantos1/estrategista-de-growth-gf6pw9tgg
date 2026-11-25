import React, { useState, useEffect, useRef } from 'react'
import pb from '@/lib/pocketbase/client'
import { streamAgentChat, displayableMessages, DisplayMessage, AgentMessage } from '@/lib/skipAi'
import { listStrategies } from '@/services/strategies'
import { StrategyRecord } from '@/types/growth'
import {
  Bot,
  Send,
  Sparkles,
  Layers,
  User,
  RefreshCw,
  MessageSquare,
  Plus,
  Compass,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'

export default function ChatPage() {
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<
    Array<{ id: string; title?: string; updated: string }>
  >([])

  // Garante que o valor carregado da API seja sempre um array antes de renderizar.
  const conversationList = Array.isArray(conversations) ? conversations : []
  const [userStrategies, setUserStrategies] = useState<StrategyRecord[]>([])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isStreaming])

  // Load user's strategies & conversations
  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      const strats = await listStrategies()
      setUserStrategies(strats)

      const token = pb.authStore.token
      if (!token) return

      const res = await fetch(
        `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/agent/conversations`,
        {
          headers: { Authorization: token },
        },
      )
      if (res.ok) {
        const data = await res.json()
        // A API deve devolver um array; envelopa/normaliza caso contrário.
        const convList = Array.isArray(data)
          ? data
          : Array.isArray(data?.conversations)
            ? data.conversations
            : Array.isArray(data?.items)
              ? data.items
              : []
        setConversations(convList.filter((c: any) => c && typeof c.id === 'string'))
      }
    } catch (err) {
      console.error('Error loading chat meta:', err)
    }
  }

  const loadConversationHistory = async (convId: string) => {
    try {
      setConversationId(convId)
      const token = pb.authStore.token
      if (!token) return

      const res = await fetch(
        `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/agent/conversations/${convId}/messages`,
        {
          headers: { Authorization: token },
        },
      )
      if (res.ok) {
        const data = await res.json()
        // Normaliza: a API devolve { messages: [...] }, mas aceita também array
        // cru ou envelopado em items/conversations — nunca passa objeto direto.
        const rawMsgs = (
          Array.isArray(data)
            ? data
            : Array.isArray(data?.messages)
              ? data.messages
              : Array.isArray(data?.items)
                ? data.items
                : []
        ) as AgentMessage[]
        const filtered = displayableMessages(Array.isArray(rawMsgs) ? rawMsgs : [])
        setMessages(filtered)
      }
    } catch {
      toast.error('Erro ao carregar mensagens anteriores.')
    }
  }

  const startNewConversation = () => {
    setConversationId(null)
    setMessages([])
  }

  const handleSend = async (messageToSend?: string) => {
    const text = (messageToSend || inputMessage).trim()
    if (!text || isStreaming) return

    setInputMessage('')
    const userMsg: DisplayMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: text,
      created: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMsg])
    setIsStreaming(true)

    const abortController = new AbortController()
    abortControllerRef.current = abortController

    // Temporary placeholder for assistant streaming response
    const assistantMsgId = `assistant-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        created: new Date().toISOString(),
      },
    ])

    try {
      const token = pb.authStore.token
      const res = await fetch(`${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/agent/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token || '',
        },
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId,
          stream: true,
        }),
        signal: abortController.signal,
      })

      const result = await streamAgentChat(res, {
        onChunk: (_delta, full) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, content: full } : m)),
          )
        },
        signal: abortController.signal,
      })

      // Update confirmed conversation id
      const resolvedConvId = res.headers.get('X-Conversation-Id') || result.conversation_id
      if (resolvedConvId) {
        setConversationId(resolvedConvId)
        // refresh conversations list
        loadInitialData()
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return

      console.error('Agent chat error:', err)
      // Fallback or friendly error message
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content:
                  m.content ||
                  'Desculpe, ocorreu uma instabilidade temporária ao conectar com a Estrategista IA. Por favor, tente novamente em instantes.',
              }
            : m,
        ),
      )
    } finally {
      setIsStreaming(false)
      abortControllerRef.current = null
    }
  }

  const quickPrompts = [
    'Como refinar o gancho (hook) da minha oferta na etapa de Produção?',
    'Quais os 4 pilares de conteúdo recomendados para o meu nicho?',
    'Analise minha estratégia atual e sugira próximos passos nas 7 etapas.',
    'Como transformar um carrossel do Instagram em artigo para LinkedIn?',
  ]

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col md:flex-row gap-4 py-1">
      {/* Sidebar: Threads & Context (hidden on small mobile or collapsible) */}
      <div className="w-full md:w-72 flex flex-col gap-3 shrink-0">
        <Button
          onClick={startNewConversation}
          className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.3)]"
        >
          <Plus className="w-4 h-4" />
          Nova Conversa
        </Button>

        {/* Strategies context pill */}
        {userStrategies.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
            <span className="text-slate-400 font-semibold block mb-1 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Sua Estratégia Ativa
            </span>
            <p className="font-bold text-white truncate">{userStrategies[0].name}</p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              Expert: {userStrategies[0].expert} ({userStrategies[0].current_stage})
            </p>
          </div>
        )}

        {/* History of conversations */}
        <div className="flex-1 overflow-y-auto rounded-xl bg-slate-900/60 border border-slate-800 p-2 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1 block">
            Conversas Recentes
          </span>
          {conversationList.length === 0 ? (
            <p className="text-xs text-slate-500 p-2">Nenhum histórico salvo ainda.</p>
          ) : (
            conversationList.map((c) => (
              <button
                key={c.id}
                onClick={() => loadConversationHistory(c.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-all flex items-center gap-2 truncate ${
                  conversationId === c.id
                    ? 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-medium'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{c.title || 'Conversa Estratégica'}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl overflow-hidden shadow-2xl relative">
        {/* Chat Top Banner */}
        <div className="px-4 py-3 border-b border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.3)]">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-white">Estrategista IA</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
                  Agente Nativo Skip Cloud
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Especialista nas 7 Etapas, PUV, copy de autoridade e análise de crescimento
              </p>
            </div>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 max-w-md mx-auto my-auto">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-slate-950 shadow-[0_0_25px_rgba(168,85,247,0.4)]">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-white">
                  Olá! Sou sua Estrategista de Growth.
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Conheço a metodologia das 7 Etapas e tenho acesso às suas estratégias salvas. Como
                  posso ajudar a destravar seu posicionamento hoje?
                </p>
              </div>

              {/* Quick Prompt Buttons */}
              <div className="w-full space-y-2 pt-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Sugestões de perguntas:
                </span>
                {quickPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(prompt)}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-cyan-500/40 text-xs text-slate-300 hover:text-white transition-all flex items-center justify-between group"
                  >
                    <span>{prompt}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.role === 'user'
              return (
                <div
                  key={m.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0 mt-1">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-cyan-500 text-slate-950 font-medium rounded-tr-none shadow-[0_0_15px_rgba(6,182,212,0.25)]'
                        : 'bg-slate-950/80 border border-slate-800 text-slate-100 rounded-tl-none shadow-md'
                    }`}
                  >
                    {m.content}
                    {isStreaming && m.role === 'assistant' && !m.content && (
                      <span className="inline-flex items-center gap-1 text-slate-400 italic">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        Consultando estratégias e etapas...
                      </span>
                    )}
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Dock */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/70">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              rows={1}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder="Pergunte sobre as 7 etapas, ganchos de conteúdo, métricas ou sua oferta..."
              className="flex-1 min-h-[44px] max-h-32 bg-slate-900 border-slate-800 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 resize-none py-2.5"
            />
            <Button
              type="submit"
              disabled={isStreaming || !inputMessage.trim()}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold h-11 px-4 shrink-0 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
