'use server'

import { createClient } from '@/lib/supabase/server'
import { FinanceTransaction, FinanceCategory, TransactionType, FinanceRecurring } from '@/lib/types'
import { revalidatePath } from 'next/cache'

// FILTER TYPES
export type TransactionFilter = {
    month?: number // 1-12
    year?: number
    type?: TransactionType | 'all'
}

// === TRANSACTIONS ===

export async function getTransactions(filter?: TransactionFilter) {
    const supabase = await createClient()

    let query = supabase
        .from('finance_transactions')
        .select(`
            *,
            category:finance_categories(*)
        `)
        .order('due_date', { ascending: false })

    if (filter?.month && filter?.year) {
        // Construct date range for the month
        const startDate = `${filter.year}-${String(filter.month).padStart(2, '0')}-01`
        // Calculate end date (last day of month)
        const endDate = new Date(filter.year, filter.month, 0).toISOString().split('T')[0]

        query = query.gte('due_date', startDate).lte('due_date', endDate)
    }

    if (filter?.type && filter.type !== 'all') {
        query = query.eq('type', filter.type)
    }

    const { data, error } = await query

    if (error) {
        console.error('Error fetching transactions:', error)
        return []
    }

    return data as FinanceTransaction[]
}

export async function createTransaction(data: Partial<FinanceTransaction>) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Unauthorized' }

    // Get company_id
    const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
    if (!profile) return { error: 'Profile not found' }

    const { error } = await supabase.from('finance_transactions').insert({
        ...data,
        company_id: profile.company_id,
        created_by: user.id
    })

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

export async function updateTransaction(id: string, data: Partial<FinanceTransaction>) {
    const supabase = await createClient()
    const { error } = await supabase.from('finance_transactions').update(data).eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

// === RECURRING TRANSACTIONS ===

export async function getRecurringTransactions() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
        .from('finance_recurring')
        .select(`
            *,
            category:finance_categories(*)
        `)
        .order('description')

    if (error) {
        console.error('Error fetching recurring:', error)
        return []
    }

    return data as FinanceRecurring[]
}

export async function createRecurringTransaction(data: Partial<FinanceRecurring>) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Unauthorized' }

    const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
    if (!profile) return { error: 'Profile not found' }

    const { error } = await supabase.from('finance_recurring').insert({
        ...data,
        company_id: profile.company_id,
        created_by: user.id
    })

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

export async function updateRecurringTransaction(id: string, data: Partial<FinanceRecurring>) {
    const supabase = await createClient()
    const { error } = await supabase.from('finance_recurring').update(data).eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

export async function deleteRecurringTransaction(id: string) {
    const supabase = await createClient()
    const { error } = await supabase.from('finance_recurring').delete().eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

export async function deleteTransaction(id: string) {
    const supabase = await createClient()
    const { error } = await supabase.from('finance_transactions').delete().eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

// === CATEGORIES ===

export async function getCategories() {
    const supabase = await createClient()
    const { data, error } = await supabase.from('finance_categories').select('*').order('name')

    if (error) return []
    return data as FinanceCategory[]
}

export async function createCategory(name: string, type: TransactionType, color?: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Unauthorized' }

    // Get company_id
    const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()

    if (!profile) return { error: 'Profile not found' }

    const { error } = await supabase.from('finance_categories').insert({
        company_id: profile.company_id,
        name,
        type,
        color: color || 'bg-gray-100 text-gray-800'
    })

    if (error) return { error: error.message }

    revalidatePath('/financeiro')
    return { success: true }
}

// === STATS ===

export async function getFinanceStats(month: number, year: number) {
    const transactions = await getTransactions({ month, year, type: 'all' })

    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0)

    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0)

    return {
        income,
        expense,
        balance: income - expense
    }
}

export async function getFinancialOverview() {
    const supabase = await createClient()
    const today = new Date()
    const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1)

    // Get transactions for last 6 months
    const { data: transactions } = await supabase
        .from('finance_transactions')
        .select('*')
        .gte('due_date', sixMonthsAgo.toISOString().split('T')[0])
        .lte('due_date', today.toISOString().split('T')[0])
        .order('due_date', { ascending: true })

    if (!transactions) return []

    // Group by Month (YYYY-MM)
    const monthlyStats = new Map<string, { month: string, income: number, expense: number }>()

    // Initialize last 6 months to ensure even empty months show up
    for (let i = 0; i < 6; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const monthLabel = d.toLocaleString('pt-BR', { month: 'short' }).toUpperCase()
        monthlyStats.set(key, { month: monthLabel, income: 0, expense: 0 })
    }

    transactions.forEach(t => {
        const date = new Date(t.due_date)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

        if (monthlyStats.has(key)) {
            const entry = monthlyStats.get(key)!
            if (t.type === 'income') entry.income += Number(t.amount)
            if (t.type === 'expense') entry.expense += Number(t.amount)
        }
    })

    // Convert Map to Array and sort by date key
    return Array.from(monthlyStats.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([, val]) => val)
}

export async function getCategoryStats(month: number, year: number) {
    const transactions = await getTransactions({ month, year, type: 'all' })
    const stats = new Map<string, number>()

    transactions.forEach(t => {
        const categoryName = t.category?.name || 'Outros'
        const current = stats.get(categoryName) || 0
        stats.set(categoryName, current + Number(t.amount))
    })

    return Array.from(stats.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
}
