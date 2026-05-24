import { Suspense } from 'react'
import { Metadata } from 'next'
import { getTransactions, getFinanceStats, getFinancialOverview, getCategoryStats } from '@/lib/actions/finance'
import { FinanceStats } from '@/components/finance/FinanceStats'
import { TransactionList } from '@/components/finance/TransactionList'
import { RecurringManager } from '@/components/finance/RecurringManager'
import { FinancePageClient } from '@/components/finance/FinancePageClient'
import { AiReport } from '@/components/finance/AiReport'
import { FinanceCharts } from '@/components/finance/FinanceCharts'
import { Loader2, ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import Link from 'next/link'

export const metadata: Metadata = {
    title: 'Financeiro | Escritório Cloud',
    description: 'Gestão financeira da sua empresa',
}

export const dynamic = 'force-dynamic'

interface Props {
    searchParams: Promise<{ month?: string; year?: string }>
}

export default async function FinancePage({ searchParams }: Props) {
    const params = await searchParams;
    const today = new Date()
    const currentMonth = params.month ? parseInt(params.month) : today.getMonth() + 1
    const currentYear = params.year ? parseInt(params.year) : today.getFullYear()

    // Function to get previous/next month links
    const getMonthLink = (offset: number) => {
        let newMonth = currentMonth + offset
        let newYear = currentYear

        if (newMonth > 12) {
            newMonth = 1
            newYear++
        } else if (newMonth < 1) {
            newMonth = 12
            newYear--
        }

        return `/financeiro?month=${newMonth}&year=${newYear}`
    }

    const monthName = new Date(currentYear, currentMonth - 1).toLocaleString('pt-BR', { month: 'long' })
    const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1)

    // Data Fetching
    const [stats, transactions, overviewData, categoryData] = await Promise.all([
        getFinanceStats(currentMonth, currentYear),
        getTransactions({ month: currentMonth, year: currentYear }),
        getFinancialOverview(),
        getCategoryStats(currentMonth, currentYear)
    ])

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-surface-900">Financeiro</h1>
                    <p className="text-sm text-surface-500">Fluxo de caixa e controle de despesas.</p>
                </div>
                <div className="flex items-center gap-2">
                    <RecurringManager />
                    <FinancePageClient />
                </div>
            </div>

            {/* Month Navigator */}
            <div className="flex items-center justify-between rounded-xl bg-white p-2 shadow-sm border border-surface-200 sm:justify-center sm:gap-6">
                <Link
                    href={getMonthLink(-1)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-surface-400 hover:bg-surface-50 hover:text-surface-700 transition-colors"
                >
                    <ChevronLeft size={20} />
                </Link>

                <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-brand-600" />
                    <span className="text-sm font-bold text-surface-700 w-32 text-center capitalize">
                        {capitalizedMonth} {currentYear}
                    </span>
                </div>

                <Link
                    href={getMonthLink(1)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-surface-400 hover:bg-surface-50 hover:text-surface-700 transition-colors"
                >
                    <ChevronRight size={20} />
                </Link>
            </div>

            {/* Stats Cards */}
            <FinanceStats
                income={stats.income}
                expense={stats.expense}
                balance={stats.balance}
            />

            {/* Charts Section (New) */}
            <FinanceCharts
                overviewData={overviewData}
                categoryData={categoryData}
            />

            {/* AI Report */}
            <AiReport month={currentMonth} year={currentYear} />

            {/* Transactions List */}
            <div>
                <h2 className="mb-4 text-lg font-bold text-surface-800">Lançamentos</h2>
                <Suspense fallback={
                    <div className="flex justify-center p-12">
                        <Loader2 className="animate-spin text-brand-500" />
                    </div>
                }>
                    <TransactionList transactions={transactions} />
                </Suspense>
            </div>
        </div>
    )
}
