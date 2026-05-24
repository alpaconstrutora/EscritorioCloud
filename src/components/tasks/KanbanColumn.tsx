
import { memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { Task } from '@/lib/types'
import { TaskCard } from './TaskCard'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'

interface KanbanColumnProps {
    id: string
    title: string
    tasks: Task[]
    icon: React.ElementType
    color: string
}

export const KanbanColumn = memo(function KanbanColumn({ id, title, tasks, icon: Icon, color }: KanbanColumnProps) {
    const { setNodeRef, isOver } = useDroppable({ id })

    return (
        <div className="flex h-full w-80 min-w-80 flex-col rounded-2xl bg-surface-50">
            {/* Header */}
            <div className={`flex items-center gap-2 border-b border-surface-200 px-4 py-3 ${isOver ? 'bg-surface-100' : ''}`}>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color} bg-opacity-20`}>
                    <Icon size={16} className={color.replace('bg-', 'text-')} />
                </div>
                <h3 className="text-sm font-semibold text-surface-700">{title}</h3>
                <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-surface-200 text-[10px] font-medium text-surface-600">
                    {tasks.length}
                </span>
            </div>

            {/* Droppable Area */}
            <div
                ref={setNodeRef}
                className="flex-1 space-y-3 overflow-y-auto p-3"
            >
                <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                    {tasks.map((task) => (
                        <TaskCard key={task.id} task={task} />
                    ))}
                </SortableContext>

                {tasks.length === 0 && (
                    <div className="flex h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed border-surface-200 bg-surface-50/50 p-4 text-center">
                        <p className="text-xs text-surface-400">Arraste tarefas aqui</p>
                    </div>
                )}
            </div>
        </div>
    )
})
