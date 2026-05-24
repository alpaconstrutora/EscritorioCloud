'use client'

import { useState, useRef, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
    Bot,
    Send,
    Loader2,
    Sparkles,
    ListTodo,
    Search,
    Mail,
    BarChart3,
    User,
    Zap,
} from 'lucide-react'

interface Message {
    role: 'user' | 'assistant'
    content: string
    timestamp: string
    tool_calls?: Array<{
        name: string
        args: Record<string, unknown>
        result?: unknown
    }>
}

const QUICK_ACTIONS = [
    { label: 'Resumo geral', prompt: 'Me dê um resumo geral do meu dashboard', icon: BarChart3 },
    { label: 'Correspondências', prompt: 'Quais são minhas correspondências não lidas?', icon: Mail },
    { label: 'Buscar documentos', prompt: 'Busque meus documentos fiscais', icon: Search },
    { label: 'Criar tarefa', prompt: 'Crie uma tarefa para revisar os contratos pendentes', icon: ListTodo },
]

const TOOL_ICONS: Record<string, string> = {
    create_task: '✅',
    search_documents: '🔍',
    list_correspondences: '📨',
    forward_correspondence: '📤',
    get_dashboard_summary: '📊',
}

export default function AssistentePage() {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [conversationId, setConversationId] = useState<string | null>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const supabase = createClient()

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    // Create conversation on first message
    async function ensureConversation() {
        if (conversationId) return conversationId

        const { data } = await supabase
            .from('ai_conversations')
            .insert({ title: 'Nova conversa', messages: [] })
            .select()
            .single()

        if (data) {
            setConversationId(data.id)
            return data.id
        }
        return null
    }

    async function sendMessage(content: string) {
        if (!content.trim() || loading) return

        const userMessage: Message = {
            role: 'user',
            content,
            timestamp: new Date().toISOString(),
        }

        const newMessages = [...messages, userMessage]
        setMessages(newMessages)
        setInput('')
        setLoading(true)

        try {
            const convId = await ensureConversation()

            const res = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: newMessages.map(m => ({ role: m.role, content: m.content })),
                    conversationId: convId,
                }),
            })

            if (!res.ok) throw new Error('Failed')

            const data = await res.json()
            const assistantMessage: Message = {
                ...data.message,
                timestamp: new Date().toISOString(),
            }

            setMessages([...newMessages, assistantMessage])
        } catch {
            setMessages([
                ...newMessages,
                {
                    role: 'assistant',
                    content: 'Desculpe, tive um problema ao processar sua mensagem. Tente novamente.',
                    timestamp: new Date().toISOString(),
                },
            ])
        } finally {
            setLoading(false)
            inputRef.current?.focus()
        }
    }

    return (
        <div className="flex h-[calc(100dvh-8rem)] flex-col animate-fade-in -mx-4 -my-4">
            {/* Header */}
            <div className="border-b border-surface-100 bg-white px-4 py-3">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600">
                        <Bot size={16} className="text-white" />
                    </div>
                    <div>
                        <h2 className="text-sm font-semibold text-surface-900">Assistente IA</h2>
                        <p className="text-[10px] text-surface-400">Seu copiloto empresarial</p>
                    </div>
                    <div className="ml-auto flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" />
                        <span className="text-[10px] font-medium text-success">Online</span>
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
                {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50">
                            <Sparkles className="h-8 w-8 text-brand-500" />
                        </div>
                        <h3 className="mb-1 text-sm font-semibold text-surface-900">Como posso ajudar?</h3>
                        <p className="mb-6 text-xs text-surface-400 text-center max-w-[240px]">
                            Posso criar tarefas, buscar documentos, listar correspondências e muito mais
                        </p>
                        <div className="grid grid-cols-2 gap-2 w-full max-w-sm">
                            {QUICK_ACTIONS.map((action) => {
                                const Icon = action.icon
                                return (
                                    <button
                                        key={action.label}
                                        onClick={() => sendMessage(action.prompt)}
                                        className="flex items-center gap-2 rounded-xl border border-surface-200 bg-white p-3 text-left transition-all hover:shadow-md active:scale-95"
                                    >
                                        <Icon size={16} className="shrink-0 text-brand-500" />
                                        <span className="text-xs text-surface-700">{action.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                className={`flex gap-2 animate-slide-up ${msg.role === 'user' ? 'flex-row-reverse' : ''
                                    }`}
                                style={{ animationDelay: `${i * 50}ms` }}
                            >
                                {msg.role === 'assistant' && (
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100">
                                        <Bot size={14} className="text-brand-600" />
                                    </div>
                                )}
                                {msg.role === 'user' && (
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-200">
                                        <User size={14} className="text-surface-600" />
                                    </div>
                                )}
                                <div
                                    className={`max-w-[80%] rounded-2xl px-3 py-2 ${msg.role === 'user'
                                            ? 'bg-brand-600 text-white'
                                            : 'bg-white shadow-sm border border-surface-100'
                                        }`}
                                >
                                    <p className={`text-sm whitespace-pre-wrap ${msg.role === 'user' ? 'text-white' : 'text-surface-800'
                                        }`}>
                                        {msg.content}
                                    </p>
                                    {/* Tool call indicators */}
                                    {msg.tool_calls && msg.tool_calls.length > 0 && (
                                        <div className="mt-2 space-y-1 border-t border-surface-100 pt-2">
                                            {msg.tool_calls.map((tc, j) => (
                                                <div
                                                    key={j}
                                                    className="flex items-center gap-1.5 text-[10px] text-surface-400"
                                                >
                                                    <Zap size={10} className="text-accent-500" />
                                                    <span>{TOOL_ICONS[tc.name] || '⚙️'} {tc.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex items-center gap-2 animate-fade-in">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100">
                                    <Bot size={14} className="text-brand-600" />
                                </div>
                                <div className="rounded-2xl bg-white px-4 py-3 shadow-sm border border-surface-100">
                                    <div className="flex gap-1">
                                        <span className="h-2 w-2 rounded-full bg-surface-300" style={{ animation: 'pulse-dot 1.4s infinite 0ms' }} />
                                        <span className="h-2 w-2 rounded-full bg-surface-300" style={{ animation: 'pulse-dot 1.4s infinite 200ms' }} />
                                        <span className="h-2 w-2 rounded-full bg-surface-300" style={{ animation: 'pulse-dot 1.4s infinite 400ms' }} />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="border-t border-surface-100 bg-white px-4 py-3">
                <form
                    onSubmit={(e) => { e.preventDefault(); sendMessage(input) }}
                    className="flex items-center gap-2"
                >
                    <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Pergunte algo..."
                        disabled={loading}
                        className="flex-1 rounded-xl border border-surface-200 bg-surface-50 px-4 py-2.5 text-sm transition-all focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-60"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || loading}
                        className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95 disabled:opacity-40"
                    >
                        {loading ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Send size={16} />
                        )}
                    </button>
                </form>
            </div>
        </div>
    )
}
