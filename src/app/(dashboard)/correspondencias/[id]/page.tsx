'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { Correspondence } from '@/lib/types'
import {
    ArrowLeft,
    Archive,
    Forward,
    ListTodo,
    Download,
    Loader2,
    Mail,
    Calendar,
    User,
    Tag,
} from 'lucide-react'

export default function CorrespondenceDetailPage() {
    const params = useParams()
    const router = useRouter()
    const [item, setItem] = useState<Correspondence | null>(null)
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState('')
    const [forwardEmail, setForwardEmail] = useState('')
    const [showForward, setShowForward] = useState(false)
    const supabase = createClient()

    const fetchItem = useCallback(async () => {
        const { data } = await supabase
            .from('correspondences')
            .select('*')
            .eq('id', params.id as string)
            .single()

        if (data) {
            setItem(data)
            // Mark as read
            if (data.status === 'unread') {
                await supabase
                    .from('correspondences')
                    .update({ status: 'read' })
                    .eq('id', data.id)
            }
        }
        setLoading(false)
    }, [params.id, supabase])

    useEffect(() => {
        const timeout = setTimeout(() => {
            void fetchItem()
        }, 0)
        return () => clearTimeout(timeout)
    }, [fetchItem])

    async function handleArchive() {
        if (!item) return
        setActionLoading('archive')
        await supabase
            .from('correspondences')
            .update({ status: 'archived', action_taken: 'archived' })
            .eq('id', item.id)
        setActionLoading('')
        router.push('/correspondencias')
    }

    async function handleForward() {
        if (!item || !forwardEmail) return
        setActionLoading('forward')
        await supabase
            .from('correspondences')
            .update({
                status: 'forwarded',
                forwarded_to_email: forwardEmail,
                action_taken: `forwarded to ${forwardEmail}`,
            })
            .eq('id', item.id)
        setActionLoading('')
        setShowForward(false)
        router.push('/correspondencias')
    }

    async function handleCreateTask() {
        if (!item) return
        setActionLoading('task')
        await supabase.from('tasks').insert({
            title: `Resolver: ${item.subject || 'Correspondência'}`,
            description: `Correspondência de ${item.sender || 'desconhecido'} recebida em ${new Date(item.received_at).toLocaleDateString('pt-BR')}`,
            priority: 'medium',
            source_type: 'correspondence',
            source_id: item.id,
        })
        await supabase
            .from('correspondences')
            .update({ status: 'action_required', action_taken: 'task_created' })
            .eq('id', item.id)
        setActionLoading('')
        router.push('/tarefas')
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
            </div>
        )
    }

    if (!item) {
        return (
            <div className="py-20 text-center">
                <p className="text-surface-500">Correspondência não encontrada</p>
            </div>
        )
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Back */}
            <button
                onClick={() => router.back()}
                className="flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700"
            >
                <ArrowLeft size={16} />
                Voltar
            </button>

            {/* Header Card */}
            <div className="glass-card p-4">
                <h2 className="text-lg font-bold text-surface-900 mb-3">
                    {item.subject || 'Sem assunto'}
                </h2>
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-surface-500">
                        <User size={14} />
                        <span>{item.sender || 'Remetente desconhecido'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-surface-500">
                        <Calendar size={14} />
                        <span>{new Date(item.received_at).toLocaleString('pt-BR')}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-surface-500">
                        <Tag size={14} />
                        <span className="capitalize">{item.category}</span>
                    </div>
                </div>
            </div>

            {/* Document Preview */}
            {item.file_url && (
                <div className="glass-card overflow-hidden">
                    <div className="flex items-center justify-between border-b border-surface-100 px-4 py-3">
                        <p className="text-xs font-medium text-surface-700">{item.file_name || 'Documento'}</p>
                        <a
                            href={item.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700"
                        >
                            <Download size={14} />
                            Download
                        </a>
                    </div>
                    <div className="flex items-center justify-center bg-surface-50 p-8">
                        <Mail className="h-12 w-12 text-surface-300" />
                    </div>
                </div>
            )}

            {/* Forward Modal */}
            {showForward && (
                <div className="glass-card p-4">
                    <h4 className="text-sm font-semibold text-surface-900 mb-2">Encaminhar para:</h4>
                    <div className="flex gap-2">
                        <input
                            type="email"
                            value={forwardEmail}
                            onChange={(e) => setForwardEmail(e.target.value)}
                            placeholder="email@exemplo.com"
                            className="flex-1 rounded-xl border border-surface-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                        <button
                            onClick={handleForward}
                            disabled={actionLoading === 'forward'}
                            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                            {actionLoading === 'forward' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enviar'}
                        </button>
                    </div>
                </div>
            )}

            {/* Actions */}
            <div className="grid grid-cols-3 gap-2">
                <button
                    onClick={handleArchive}
                    disabled={!!actionLoading}
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-white p-3 shadow-sm transition-all hover:shadow-md active:scale-95 disabled:opacity-60"
                >
                    {actionLoading === 'archive' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                    ) : (
                        <Archive className="h-5 w-5 text-surface-500" />
                    )}
                    <span className="text-[10px] font-medium text-surface-600">Arquivar</span>
                </button>
                <button
                    onClick={() => setShowForward(!showForward)}
                    disabled={!!actionLoading}
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-white p-3 shadow-sm transition-all hover:shadow-md active:scale-95 disabled:opacity-60"
                >
                    <Forward className="h-5 w-5 text-surface-500" />
                    <span className="text-[10px] font-medium text-surface-600">Encaminhar</span>
                </button>
                <button
                    onClick={handleCreateTask}
                    disabled={!!actionLoading}
                    className="flex flex-col items-center gap-1.5 rounded-xl bg-white p-3 shadow-sm transition-all hover:shadow-md active:scale-95 disabled:opacity-60"
                >
                    {actionLoading === 'task' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                    ) : (
                        <ListTodo className="h-5 w-5 text-surface-500" />
                    )}
                    <span className="text-[10px] font-medium text-surface-600">Criar tarefa</span>
                </button>
            </div>
        </div>
    )
}
