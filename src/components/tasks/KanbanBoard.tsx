
import { useEffect, useState } from 'react'
import {
    DndContext,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    defaultDropAnimationSideEffects,
    DragStartEvent,
    DragOverEvent,
    DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { Task, TaskStatus } from '@/lib/types'
import { KanbanColumn } from './KanbanColumn'
import { TaskCard } from './TaskCard'
import { Circle, Clock, CheckCircle2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface KanbanBoardProps {
    tasks: Task[]
    onTaskMove: (taskId: string, newStatus: TaskStatus, newOrder: number) => void
}

const COLUMNS: { id: TaskStatus; title: string; icon: LucideIcon; color: string }[] = [
    { id: 'pending', title: 'Pendente', icon: Circle, color: 'bg-surface-400' },
    { id: 'in_progress', title: 'Em Execução', icon: Clock, color: 'bg-blue-500' },
    { id: 'completed', title: 'Concluído', icon: CheckCircle2, color: 'bg-green-500' },
]

export function KanbanBoard({ tasks: initialTasks, onTaskMove }: KanbanBoardProps) {
    const [tasks, setTasks] = useState<Task[]>(initialTasks)
    const [activeId, setActiveId] = useState<string | null>(null)

    useEffect(() => {
        setTasks(initialTasks)
    }, [initialTasks])

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )

    function findContainer(id: string) {
        if (COLUMNS.some(c => c.id === id)) return id as TaskStatus
        const task = tasks.find(t => t.id === id)
        return task?.status
    }

    function handleDragStart(event: DragStartEvent) {
        setActiveId(event.active.id as string)
    }

    function handleDragOver(event: DragOverEvent) {
        const { active, over } = event
        if (!over) return

        const activeId = active.id as string
        const overId = over.id as string

        const activeContainer = findContainer(activeId)
        const overContainer = findContainer(overId)

        if (!activeContainer || !overContainer || activeContainer === overContainer) return

        // Moving between columns
        setTasks((prev) => {
            const overItems = prev.filter(t => t.status === overContainer)

            const overIndex = overItems.findIndex(t => t.id === overId)

            let newIndex: number
            if (COLUMNS.some(c => c.id === overId)) {
                newIndex = overItems.length + 1
            } else {
                const isBelowOverItem = over &&
                    active.rect.current.translated &&
                    active.rect.current.translated.top > over.rect.top + over.rect.height;

                const modifier = isBelowOverItem ? 1 : 0;
                newIndex = overIndex >= 0 ? overIndex + modifier : overItems.length + 1;
            }

            return prev.map(t => {
                if (t.id === activeId) {
                    return { ...t, status: overContainer, order: newIndex } // Optimistic update
                }
                return t
            })
        })
    }

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event
        const activeId = active.id as string
        const overId = over?.id as string

        const activeContainer = findContainer(activeId)
        const overContainer = findContainer(overId)

        if (activeContainer && overContainer) {
            const overIndex = tasks.findIndex(t => t.id === overId)

            // Determine new order index
            let newIndex: number;
            if (COLUMNS.some(c => c.id === overId)) {
                newIndex = 0 // Dropped on empty column header
            } else {
                // Calculate relative position? For now just append or use array index
                newIndex = overIndex
            }

            // Trigger server update
            onTaskMove(activeId, overContainer as TaskStatus, newIndex)
        }

        setActiveId(null)
    }

    const dropAnimation = {
        sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.5' } } }),
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="flex h-full gap-6 overflow-x-auto pb-4">
                {COLUMNS.map((col) => {
                    const columnTasks = tasks.filter(t => t.status === col.id)
                    return (
                        <KanbanColumn
                            key={col.id}
                            id={col.id}
                            title={col.title}
                            icon={col.icon}
                            color={col.color}
                            tasks={columnTasks}
                        />
                    )
                })}
            </div>

            <DragOverlay dropAnimation={dropAnimation}>
                {activeId ? (
                    <TaskCard task={tasks.find(t => t.id === activeId)!} />
                ) : null}
            </DragOverlay>
        </DndContext>
    )
}
