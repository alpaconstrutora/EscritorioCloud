import { createClient as createServerClient } from '@/lib/supabase/server'

type SearchContextResult = {
    document_id: string
    content: string
    similarity: number
}

// Tool definitions for the AI agent
export const TOOL_DEFINITIONS = [
    {
        type: 'function' as const,
        function: {
            name: 'create_task',
            description: 'Cria uma nova tarefa para a empresa do usuário',
            parameters: {
                type: 'object',
                properties: {
                    title: { type: 'string', description: 'Título da tarefa' },
                    description: { type: 'string', description: 'Descrição detalhada' },
                    priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'], description: 'Prioridade' },
                    due_date: { type: 'string', description: 'Data limite no formato YYYY-MM-DD (opcional)' },
                },
                required: ['title'],
            },
        },
    },
    {
        type: 'function' as const,
        function: {
            name: 'search_documents',
            description: 'Busca documentos no cofre da empresa por título ou categoria',
            parameters: {
                type: 'object',
                properties: {
                    query: { type: 'string', description: 'Termo de busca' },
                    category: { type: 'string', enum: ['fiscal', 'contracts', 'receipts', 'legal', 'general'], description: 'Categoria (opcional)' },
                },
                required: ['query'],
            },
        },
    },
    {
        type: 'function' as const,
        function: {
            name: 'list_correspondences',
            description: 'Lista correspondências recentes com filtro opcional por status',
            parameters: {
                type: 'object',
                properties: {
                    status: { type: 'string', enum: ['unread', 'read', 'archived', 'forwarded', 'action_required'], description: 'Status (opcional)' },
                    limit: { type: 'number', description: 'Quantidade máxima (padrão 10)' },
                },
            },
        },
    },
    {
        type: 'function' as const,
        function: {
            name: 'forward_correspondence',
            description: 'Encaminha uma correspondência para um email',
            parameters: {
                type: 'object',
                properties: {
                    correspondence_id: { type: 'string', description: 'ID da correspondência' },
                    email: { type: 'string', description: 'Email de destino' },
                },
                required: ['correspondence_id', 'email'],
            },
        },
    },
    {
        type: 'function' as const,
        function: {
            name: 'get_dashboard_summary',
            description: 'Retorna um resumo do dashboard: correspondências não lidas, tarefas pendentes, documentos recentes',
            parameters: {
                type: 'object',
                properties: {},
            },
        },
    },
]

// Tool executor
export async function executeTool(
    toolName: string,
    args: Record<string, unknown>
): Promise<string> {
    const supabase = await createServerClient()

    switch (toolName) {
        case 'create_task': {
            const { data, error } = await supabase.from('tasks').insert({
                title: args.title as string,
                description: (args.description as string) || null,
                priority: (args.priority as string) || 'medium',
                due_date: (args.due_date as string) || null,
                source_type: 'ai',
            }).select().single()

            if (error) return JSON.stringify({ success: false, error: error.message })
            return JSON.stringify({ success: true, task: { id: data.id, title: data.title } })
        }

        case 'search_documents': {
            const { searchContext } = await import('./rag')
            const profile = await supabase.from('user_profiles').select('company_id').eq('id', (await supabase.auth.getUser()).data.user?.id).single()

            if (!profile.data?.company_id) return JSON.stringify({ success: false, error: 'User company not found' })

            const context = await searchContext(args.query as string, profile.data.company_id)

            return JSON.stringify({
                success: true,
                documents: (context as SearchContextResult[]).map((c) => ({
                    id: c.document_id,
                    content: c.content,
                    similarity: c.similarity
                })),
                count: context.length
            })
        }

        case 'list_correspondences': {
            let query = supabase
                .from('correspondences')
                .select('id, subject, sender, status, category, received_at')
                .order('received_at', { ascending: false })
                .limit((args.limit as number) || 10)

            if (args.status) {
                query = query.eq('status', args.status)
            }

            const { data, error } = await query
            if (error) return JSON.stringify({ success: false, error: error.message })
            return JSON.stringify({ success: true, correspondences: data })
        }

        case 'forward_correspondence': {
            const { error } = await supabase
                .from('correspondences')
                .update({
                    status: 'forwarded',
                    forwarded_to_email: args.email as string,
                    action_taken: `forwarded to ${args.email}`,
                })
                .eq('id', args.correspondence_id as string)

            if (error) return JSON.stringify({ success: false, error: error.message })
            return JSON.stringify({ success: true, message: `Correspondência encaminhada para ${args.email}` })
        }

        case 'get_dashboard_summary': {
            const [
                { count: unread },
                { count: pendingTasks },
                { data: recentDocs },
            ] = await Promise.all([
                supabase.from('correspondences').select('*', { count: 'exact', head: true }).eq('status', 'unread'),
                supabase.from('tasks').select('*', { count: 'exact', head: true }).in('status', ['pending', 'in_progress']),
                supabase.from('documents').select('id, title, category').order('created_at', { ascending: false }).limit(5),
            ])

            return JSON.stringify({
                success: true,
                summary: {
                    unread_correspondences: unread || 0,
                    pending_tasks: pendingTasks || 0,
                    recent_documents: recentDocs || [],
                },
            })
        }

        default:
            return JSON.stringify({ success: false, error: `Tool desconhecida: ${toolName}` })
    }
}
