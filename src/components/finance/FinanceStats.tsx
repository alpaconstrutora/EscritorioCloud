'use client'

import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react'

interface FinanceStatsProps {
    income: number
    expense: number
    balance: number
}

export function FinanceStats({ income, expense, balance }: FinanceStatsProps) {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Balance */}
            <div className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl transaction-colors ${balance >= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                        <DollarSign size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-surface-500">Saldo Atual</p>
                        <p className={`text-2xl font-bold ${balance >= 0 ? 'text-surface-900' : 'text-red-600'}`}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(balance)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Income */}
            <div className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                        <TrendingUp size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-surface-500">Receitas (Mês)</p>
                        <p className="text-2xl font-bold text-surface-900">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(income)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Expense */}
            <div className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                        <TrendingDown size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-surface-500">Despesas (Mês)</p>
                        <p className="text-2xl font-bold text-surface-900">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(expense)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
