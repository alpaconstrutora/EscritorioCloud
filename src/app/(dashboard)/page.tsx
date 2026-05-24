import { createClient } from '@/lib/supabase/server'
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Mail,
    ArrowRight,
} from 'lucide-react'
import Link from 'next/link'

export default async function DashboardPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    // Fetch dashboard data
    const [
        { count: unreadCount },
        { count: pendingTasksCount },
        { data: recentCorrespondences },
        { data: urgentTasks },
    ] = await Promise.all([
        supabase
            .from('correspondences')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'unread'),
        supabase
            .from('tasks')
            .select('*', { count: 'exact', head: true })
            .in('status', ['pending', 'in_progress']),
        supabase
            .from('correspondences')
            .select('*')
            .order('received_at', { ascending: false })
            .limit(5),
        supabase
            .from('tasks')
            .select('*')
            .in('status', ['pending', 'in_progress'])
            .in('priority', ['high', 'urgent'])
            .order('due_date', { ascending: true })
            .limit(5),
    ])

    // Fetch company status
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('company_id')
        .eq('id', user.id)
        .single()

    let companyStatus = 'active'
    if (profile?.company_id) {
        const { data: company } = await supabase
            .from('companies')
            .select('status')
            .eq('id', profile.company_id)
            .single()
        if (company) companyStatus = company.status
    }

    const alerts = [
        ...(unreadCount && unreadCount > 0
            ? [{ type: 'mail' as const, count: unreadCount, label: 'correspondências não lidas', href: '/correspondencias' }]
            : []),
        ...(pendingTasksCount && pendingTasksCount > 0
            ? [{ type: 'task' as const, count: pendingTasksCount, label: 'tarefas pendentes', href: '/tarefas' }]
            : []),
    ]

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Status Banner */}
            {['pending_approval', 'pending_docs'].includes(companyStatus) && (
                <div className="rounded-xl border border-warning-200 bg-warning-50 p-4 text-warning-900 shadow-sm">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 shrink-0 text-warning-600" />
                        <div>
                            <h3 className="font-bold text-sm">Empresa em Análise</h3>
                            <p className="mt-1 text-sm text-warning-800">
                                Seus documentos foram recebidos e nossa equipe está analisando.
                                Algumas funções podem estar limitadas até a aprovação final.
                            </p>
                            <Link href="/onboarding/success" className="mt-2 inline-block text-xs font-bold underline hover:no-underline">
                                Ver status do pedido
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* Welcome Section */}
            <section>
                <h2 className="text-lg font-bold text-surface-900">Centro de Comando</h2>
                <p className="text-xs text-surface-400">Visão geral da sua empresa</p>
            </section>

            {/* Alert Cards */}
            {alerts.length > 0 && (
                <section className="space-y-2">
                    {alerts.map((alert) => (
                        <Link
                            key={alert.type}
                            href={alert.href}
                            className="flex items-center gap-3 rounded-2xl border border-accent-200 bg-accent-50 p-4 transition-all hover:shadow-md active:scale-[0.98]"
                        >
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-100">
                                <AlertTriangle className="h-5 w-5 text-accent-600" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-surface-900">
                                    {alert.count} {alert.label}
                                </p>
                                <p className="text-xs text-surface-500">Toque para resolver</p>
                            </div>
                            <ArrowRight className="h-4 w-4 text-surface-400" />
                        </Link>
                    ))}
                </section>
            )}

            {/* Quick Stats */}
            <section className="grid grid-cols-3 gap-3">
                <div className="glass-card flex flex-col items-center p-4">
                    <Mail className="mb-1 h-5 w-5 text-brand-500" />
                    <span className="text-2xl font-bold text-surface-900">{unreadCount || 0}</span>
                    <span className="text-[10px] text-surface-400">Não lidas</span>
                </div>
                <div className="glass-card flex flex-col items-center p-4">
                    <Clock className="mb-1 h-5 w-5 text-accent-500" />
                    <span className="text-2xl font-bold text-surface-900">{pendingTasksCount || 0}</span>
                    <span className="text-[10px] text-surface-400">Pendentes</span>
                </div>
                <div className="glass-card flex flex-col items-center p-4">
                    <CheckCircle2 className="mb-1 h-5 w-5 text-success" />
                    <span className="text-2xl font-bold text-surface-900">0</span>
                    <span className="text-[10px] text-surface-400">Concluídas</span>
                </div>
            </section>

            {/* Recent Correspondences */}
            <section>
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-surface-800">Correspondências Recentes</h3>
                    <Link href="/correspondencias" className="text-xs font-medium text-brand-600">
                        Ver todas →
                    </Link>
                </div>
                {recentCorrespondences && recentCorrespondences.length > 0 ? (
                    <div className="space-y-2">
                        {recentCorrespondences.map((corr) => (
                            <Link
                                key={corr.id}
                                href={`/correspondencias/${corr.id}`}
                                className="glass-card flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm transition-all hover:shadow-md active:scale-[0.98]"
                            >
                                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${corr.status === 'unread' ? 'bg-brand-100' : 'bg-surface-100'
                                    }`}>
                                    <Mail className={`h-4 w-4 ${corr.status === 'unread' ? 'text-brand-600' : 'text-surface-400'
                                        }`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`text-sm truncate ${corr.status === 'unread' ? 'font-semibold text-surface-900' : 'text-surface-700'
                                        }`}>
                                        {corr.subject || 'Sem assunto'}
                                    </p>
                                    <p className="text-xs text-surface-400 truncate">
                                        {corr.sender || 'Remetente desconhecido'}
                                    </p>
                                </div>
                                {corr.status === 'unread' && (
                                    <span className="h-2 w-2 rounded-full bg-brand-500" />
                                )}
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-xl bg-white p-6 text-center shadow-sm">
                        <Mail className="mx-auto mb-2 h-8 w-8 text-surface-300" />
                        <p className="text-sm text-surface-400">Nenhuma correspondência ainda</p>
                    </div>
                )}
            </section>

            {/* Urgent Tasks */}
            <section>
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-surface-800">Tarefas Urgentes</h3>
                    <Link href="/tarefas" className="text-xs font-medium text-brand-600">
                        Ver todas →
                    </Link>
                </div>
                {urgentTasks && urgentTasks.length > 0 ? (
                    <div className="space-y-2">
                        {urgentTasks.map((task) => (
                            <div
                                key={task.id}
                                className="glass-card flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"
                            >
                                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${task.priority === 'urgent' ? 'bg-error/10' : 'bg-accent-100'
                                    }`}>
                                    <AlertTriangle className={`h-4 w-4 ${task.priority === 'urgent' ? 'text-error' : 'text-accent-600'
                                        }`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-surface-900 truncate">{task.title}</p>
                                    <p className="text-xs text-surface-400">
                                        {task.due_date
                                            ? `Vence: ${new Date(task.due_date).toLocaleDateString('pt-BR')}`
                                            : 'Sem prazo'}
                                    </p>
                                </div>
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${task.priority === 'urgent' ? 'badge-urgent' : 'badge-pending'
                                    }`}>
                                    {task.priority === 'urgent' ? 'Urgente' : 'Alta'}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-xl bg-white p-6 text-center shadow-sm">
                        <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-surface-300" />
                        <p className="text-sm text-surface-400">Nenhuma tarefa urgente</p>
                    </div>
                )}
            </section>
        </div>
    )
}
