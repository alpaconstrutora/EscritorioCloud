'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Task, TaskStatus, TaskPriority } from '@/lib/types'
import {
    ListTodo,
    Plus,
    X,
    Loader2,
} from 'lucide-react'
import { KanbanBoard } from '@/components/tasks/KanbanBoard'

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string }> = {
    low: { label: 'Baixa', color: 'bg-surface-200 text-surface-600' },
    medium: { label: 'Média', color: 'bg-blue-100 text-blue-700' },
    high: { label: 'Alta', color: 'bg-accent-100 text-accent-700' },
    urgent: { label: 'Urgente', color: 'bg-red-100 text-red-700' },
}

const STATUS_FILTERS: { value: string; label: string }[] = [
    { value: 'active', label: 'Ativas' },
    { value: 'completed', label: 'Concluídas' },
    { value: 'all', label: 'Todas' },
]

export default function TarefasPage() {
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState('active')
    const [showCreate, setShowCreate] = useState(false)
    const [newTitle, setNewTitle] = useState('')
    const [newPriority, setNewPriority] = useState<TaskPriority>('medium')
    const [newDueDate, setNewDueDate] = useState('')
    const [creating, setCreating] = useState(false)
    const [companyId, setCompanyId] = useState<string | null>(null)
    const [userId, setUserId] = useState<string | null>(null)
    const supabase = useMemo(() => createClient(), [])

    const fetchTasks = useCallback(async () => {
        let query = supabase
            .from('tasks')
            .select('*')
            .order('created_at', { ascending: false })

        if (filter === 'active') {
            query = query.in('status', ['pending', 'in_progress'])
        } else if (filter === 'completed') {
            query = query.eq('status', 'completed')
        }

        const { data } = await query
        setTasks(data || [])
        setLoading(false)
    }, [filter, supabase])

    useEffect(() => {
        async function loadUser() {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                setUserId(user.id)
                // Get company_id from profile
                const { data: profile } = await supabase
                    .from('user_profiles')
                    .select('company_id')
                    .eq('id', user.id)
                    .single()

                if (profile) setCompanyId(profile.company_id)
            }
        }
        loadUser()
        fetchTasks()
    }, [fetchTasks, supabase])

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault()
        if (!newTitle.trim() || !companyId || !userId) return
        setCreating(true)

        try {
            const { error } = await supabase.from('tasks').insert({
                title: newTitle,
                priority: newPriority,
                due_date: newDueDate || null,
                source_type: 'manual',
                company_id: companyId,
                created_by: userId,
                status: 'pending' // Explicit default
            })

            if (error) {
                console.error('Error creating task:', error)
                alert('Erro ao criar tarefa: ' + error.message)
                return
            }

            setNewTitle('')
            setNewDueDate('')
            setNewPriority('medium')
            setShowCreate(false)
            fetchTasks()
        } catch (err) {
            console.error('Unexpected error:', err)
        } finally {
            setCreating(false)
        }
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-surface-900">Tarefas</h2>
                    <p className="text-xs text-surface-400">Gerencie suas pendências</p>
                </div>
                <button
                    onClick={() => setShowCreate(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95"
                >
                    <Plus size={14} />
                    Nova
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-1 rounded-xl bg-surface-100 p-1">
                {STATUS_FILTERS.map((f) => (
                    <button
                        key={f.value}
                        onClick={() => setFilter(f.value)}
                        className={`flex-1 rounded-lg py-2 text-xs font-medium transition-all ${filter === f.value
                            ? 'bg-white text-surface-900 shadow-sm'
                            : 'text-surface-500 hover:text-surface-700'
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Create Modal */}
            {showCreate && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="w-full max-w-sm animate-scale-in rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-surface-900">Nova Tarefa</h3>
                            <button onClick={() => setShowCreate(false)} className="text-surface-400 hover:text-surface-600">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-surface-600">Título</label>
                                <input
                                    type="text"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    placeholder="O que precisa ser feito?"
                                    required
                                    className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">Prioridade</label>
                                    <select
                                        value={newPriority}
                                        onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                                        className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                                    >
                                        <option value="low">🟢 Baixa</option>
                                        <option value="medium">🔵 Média</option>
                                        <option value="high">🟡 Alta</option>
                                        <option value="urgent">🔴 Urgente</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">Prazo</label>
                                    <input
                                        type="date"
                                        value={newDueDate}
                                        onChange={(e) => setNewDueDate(e.target.value)}
                                        className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={creating}
                                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                            >
                                {creating ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : 'Criar tarefa'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Kanban Board */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                </div>
            ) : tasks.length === 0 ? (
                <div className="rounded-xl bg-white p-8 text-center shadow-sm">
                    <ListTodo className="mx-auto mb-3 h-10 w-10 text-surface-300" />
                    <p className="text-sm font-medium text-surface-500">
                        {filter === 'completed' ? 'Nenhuma tarefa concluída' : 'Nenhuma tarefa pendente'}
                    </p>
                    <p className="text-xs text-surface-400">
                        {filter === 'active' ? 'Crie uma nova tarefa para começar' : ''}
                    </p>
                </div>
            ) : (
                <div className="h-[calc(100vh-12rem)] min-h-[500px]">
                    <KanbanBoard
                        tasks={tasks}
                        onTaskMove={async (taskId: string, newStatus: TaskStatus, newOrder: number) => {
                            // Optimistic update locally
            setTasks(prev => prev.map(t =>
                t.id === taskId
                    ? { ...t, status: newStatus, order: newOrder }
                    : t
            ))

                            // Server update
                            await supabase
                                .from('tasks')
                                .update({ status: newStatus, order: newOrder })
                                .eq('id', taskId)

                            // Silent refetch to sync
                            fetchTasks()
                        }}
                    />
                </div>
            )}
        </div>
    )
}
