
import { memo } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Task, TaskPriority } from '@/lib/types'
import { AlertTriangle, Calendar } from 'lucide-react'

interface TaskCardProps {
    task: Task
    onClick?: () => void
}

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string }> = {
    low: { label: 'Baixa', color: 'bg-surface-200 text-surface-600' },
    medium: { label: 'Média', color: 'bg-blue-100 text-blue-700' },
    high: { label: 'Alta', color: 'bg-accent-100 text-accent-700' },
    urgent: { label: 'Urgente', color: 'bg-red-100 text-red-700' },
}

export const TaskCard = memo(function TaskCard({ task, onClick }: TaskCardProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    const priorityCfg = PRIORITY_CONFIG[task.priority]

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            onClick={onClick}
            className={`group relative flex cursor-grab flex-col gap-2 rounded-xl border border-surface-200 bg-white p-3 shadow-sm transition-all hover:border-brand-300 hover:shadow-md active:cursor-grabbing ${isDragging ? 'z-50 rotate-2 scale-105 shadow-xl ring-2 ring-brand-500/20' : ''
                }`}
        >
            <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-surface-900 line-clamp-2">
                    {task.title}
                </p>
                {task.priority === 'urgent' && (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
                )}
            </div>

            <div className="flex items-center gap-2 mt-1">
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${priorityCfg.color}`}>
                    {priorityCfg.label}
                </span>

                {task.due_date && (
                    <span className={`flex items-center gap-0.5 text-[10px] ${new Date(task.due_date) < new Date() ? 'text-red-500 font-medium' : 'text-surface-500'
                        }`}>
                        <Calendar size={10} />
                        {new Date(task.due_date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                    </span>
                )}
            </div>

            {task.source_type && task.source_type !== 'manual' && (
                <div className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="text-[10px] text-surface-400 bg-surface-100 px-1 rounded">
                        {task.source_type === 'correspondence' ? 'Mail' : 'AI'}
                    </span>
                </div>
            )}
        </div>
    )
})
