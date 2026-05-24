// ============================================
// Escritório Cloud — Core Types
// ============================================

export interface Company {
    id: string
    name: string
    cnpj: string | null
    fiscal_address: string | null
    legal_docs: Record<string, unknown>
    settings: Record<string, unknown>
    created_at: string
    updated_at: string
}

export interface UserProfile {
    id: string
    company_id: string
    full_name: string
    email: string
    role: 'owner' | 'admin' | 'member'
    avatar_url: string | null
    created_at: string
    updated_at: string
}

export type CorrespondenceStatus = 'unread' | 'read' | 'archived' | 'forwarded' | 'action_required'
export type CorrespondenceCategory = 'general' | 'fiscal' | 'legal' | 'financial' | 'personal'

export interface Correspondence {
    id: string
    company_id: string
    subject: string | null
    sender: string | null
    status: CorrespondenceStatus
    category: CorrespondenceCategory
    file_url: string | null
    file_name: string | null
    file_size: number | null
    action_taken: string | null
    forwarded_to_email: string | null
    notes: string | null
    received_at: string
    created_at: string
    updated_at: string
}

export type DocumentCategory = 'fiscal' | 'contracts' | 'receipts' | 'legal' | 'general'

export interface Document {
    id: string
    company_id: string
    uploaded_by: string | null
    title: string
    description: string | null
    category: DocumentCategory
    file_url: string
    file_name: string
    file_type: string | null
    file_size: number | null
    version: number
    metadata: Record<string, unknown>
    created_at: string
    updated_at: string
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskSource = 'manual' | 'correspondence' | 'document' | 'ai'

export interface Task {
    id: string
    company_id: string
    assigned_to: string | null
    created_by: string | null
    title: string
    description: string | null
    status: TaskStatus
    priority: TaskPriority
    source_type: TaskSource | null
    source_id: string | null
    due_date: string | null
    completed_at: string | null
    created_at: string
    updated_at: string
}

export interface AIMessage {
    role: 'user' | 'assistant' | 'system'
    content: string
    timestamp: string
    tool_calls?: Array<{
        name: string
        args: Record<string, unknown>
        result?: unknown
    }>
}

export interface AIConversation {
    id: string
    company_id: string
    user_id: string
    title: string
    messages: AIMessage[]
    created_at: string
    updated_at: string
}

export type NotificationType = 'info' | 'warning' | 'success' | 'error'

export interface Notification {
    id: string
    company_id: string
    user_id: string
    title: string
    message: string | null
    type: NotificationType
    read: boolean
    action_url: string | null
    created_at: string
}

// Dashboard aggregates
export interface DashboardData {
    unreadCorrespondences: number
    pendingTasks: number
    recentCorrespondences: Correspondence[]
    urgentTasks: Task[]
    recentDocuments: Document[]
}

// Finance Module Types
export type TransactionType = 'income' | 'expense'
export type TransactionStatus = 'pending' | 'paid' | 'cancelled' | 'overdue'

export interface FinanceCategory {
    id: string
    company_id: string
    name: string
    type: TransactionType
    color: string
    created_at: string
}

export interface FinanceTransaction {
    id: string
    company_id: string
    description: string
    amount: number
    type: TransactionType
    status: TransactionStatus
    category_id: string | null
    category?: FinanceCategory // Joined
    due_date: string
    paid_at: string | null
    attachment_url: string | null
    notes: string | null
    created_by: string | null
    created_at: string
    updated_at: string
}

export interface FinanceRecurring {
    id: string
    company_id: string
    description: string
    amount: number
    type: TransactionType
    category_id: string | null
    interval: 'monthly' | 'yearly' | 'weekly'
    day_of_month: number
    active: boolean
    last_generated_at: string | null
    next_due_date: string
    created_at: string
    updated_at: string
    category?: FinanceCategory | null
}
