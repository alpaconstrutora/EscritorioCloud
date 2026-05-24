'use client'

import { useCallback, useEffect, useState } from 'react'
import {
    Repeat,
    Plus,
    Trash2,
    Power,
    PowerOff,
    Loader2,
    X,
} from 'lucide-react'
import {
    getRecurringTransactions,
    deleteRecurringTransaction,
    updateRecurringTransaction,
    createRecurringTransaction,
} from '@/lib/actions/finance'
import { FinanceRecurring, TransactionType } from '@/lib/types'

export function RecurringManager() {
    const [isOpen, setIsOpen] = useState(false)
    const [loading, setLoading] = useState(true)
    const [recurring, setRecurring] = useState<FinanceRecurring[]>([])
    const [showAddForm, setShowAddForm] = useState(false)

    // New Recurring Form State
    const [type, setType] = useState<TransactionType>('expense')
    const [description, setDescription] = useState('')
    const [amount, setAmount] = useState('')
    const interval: 'monthly' | 'yearly' | 'weekly' = 'monthly'
    const [dayOfMonth, setDayOfMonth] = useState('1')
    const [isSaving, setIsSaving] = useState(false)

    const fetchData = useCallback(async () => {
        setLoading(true)
        const recData = await getRecurringTransactions()
        setRecurring(recData)
        setLoading(false)
    }, [])

    useEffect(() => {
        if (isOpen) {
            const timeout = setTimeout(() => {
                void fetchData()
            }, 0)
            return () => clearTimeout(timeout)
        }
    }, [fetchData, isOpen])

    async function handleToggleActive(item: FinanceRecurring) {
        await updateRecurringTransaction(item.id, { active: !item.active })
        fetchData()
    }

    async function handleDelete(id: string) {
        if (confirm('Tem certeza que deseja excluir esta recorrência?')) {
            await deleteRecurringTransaction(id)
            fetchData()
        }
    }

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault()
        setIsSaving(true)

        const nextDue = new Date()
        nextDue.setDate(parseInt(dayOfMonth))
        if (nextDue < new Date()) {
            nextDue.setMonth(nextDue.getMonth() + 1)
        }

        const res = await createRecurringTransaction({
            type,
            description,
            amount: parseFloat(amount),
            category_id: null,
            interval,
            day_of_month: parseInt(dayOfMonth),
            active: true,
            next_due_date: nextDue.toISOString().split('T')[0]
        })

        if (res.success) {
            setShowAddForm(false)
            setDescription('')
            setAmount('')
            fetchData()
        } else {
            alert('Erro ao criar recorrência')
        }
        setIsSaving(false)
    }

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="flex items-center gap-2 rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm font-medium text-surface-600 shadow-sm transition-all hover:bg-surface-50 active:scale-95"
            >
                <Repeat size={16} className="text-brand-500" />
                Gerenciar Recorrências
            </button>
        )
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-2xl animate-scale-in rounded-2xl bg-white shadow-xl flex flex-col max-h-[90dvh]">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-surface-100">
                    <div className="flex items-center gap-2">
                        <Repeat className="text-brand-600" size={20} />
                        <h3 className="font-bold text-surface-900 text-lg">Lançamentos Recorrentes</h3>
                    </div>
                    <button onClick={() => setIsOpen(false)} className="text-surface-400 hover:text-surface-600">
                        <X size={20} />
                    </button>
                </div>

                <div className="overflow-y-auto p-6 space-y-6">
                    {/* Add New Section */}
                    {!showAddForm ? (
                        <button
                            onClick={() => setShowAddForm(true)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-surface-200 py-4 text-sm font-medium text-surface-400 transition-all hover:border-brand-400 hover:text-brand-600 hover:bg-brand-50/30"
                        >
                            <Plus size={18} />
                            Adicionar Nova Recorrência
                        </button>
                    ) : (
                        <form onSubmit={handleCreate} className="rounded-2xl bg-surface-50 p-6 space-y-4 animate-slide-up border border-surface-200">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-sm font-bold text-surface-800">Nova Recorrência</h4>
                                <button type="button" onClick={() => setShowAddForm(false)} className="text-xs text-surface-400 hover:text-surface-600">Cancelar</button>
                            </div>

                            <div className="flex gap-2 p-1 bg-white rounded-lg border border-surface-200">
                                <button
                                    type="button"
                                    onClick={() => setType('expense')}
                                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${type === 'expense' ? 'bg-orange-600 text-white shadow-md' : 'text-surface-500'}`}
                                >
                                    Despesa
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setType('income')}
                                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${type === 'income' ? 'bg-blue-600 text-white shadow-md' : 'text-surface-500'}`}
                                >
                                    Receita
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-[10px] font-bold uppercase text-surface-500 mb-1">Descrição</label>
                                    <input
                                        required
                                        type="text"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none"
                                        placeholder="Ex: Assinatura Software, Aluguel..."
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-surface-500 mb-1">Valor</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 text-sm">R$</span>
                                        <input
                                            required
                                            type="number"
                                            step="0.01"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            className="w-full rounded-lg border border-surface-200 pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-surface-500 mb-1">Dia do Vencimento</label>
                                    <select
                                        value={dayOfMonth}
                                        onChange={(e) => setDayOfMonth(e.target.value)}
                                        className="w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none"
                                    >
                                        {[...Array(31)].map((_, i) => (
                                            <option key={i + 1} value={i + 1}>Todo dia {i + 1}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isSaving}
                                className={`w-full py-3 rounded-xl font-bold text-white shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${type === 'expense' ? 'bg-orange-600' : 'bg-blue-600'}`}
                            >
                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus size={18} />}
                                Criar Recorrência {type === 'expense' ? 'de Despesa' : 'de Receita'}
                            </button>
                        </form>
                    )}

                    {/* List Section */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase text-surface-400 tracking-wider">Ativos</h4>
                        {loading ? (
                            <div className="flex justify-center py-8">
                                <Loader2 className="animate-spin text-brand-500" />
                            </div>
                        ) : recurring.length === 0 ? (
                            <p className="text-center py-8 text-sm text-surface-400 italic">Nenhum lançamento recorrente configurado.</p>
                        ) : (
                            recurring.map(item => (
                                <div key={item.id} className="group flex items-center justify-between p-4 rounded-xl border border-surface-100 bg-white hover:border-brand-200 transition-all hover:shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.type === 'expense' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                                            <Repeat size={18} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-surface-900">{item.description}</p>
                                            <p className="text-xs text-surface-400">
                                                Todo dia {item.day_of_month} · R$ {item.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleToggleActive(item)}
                                            className={`p-2 rounded-lg transition-colors ${item.active ? 'text-success hover:bg-success/10' : 'text-surface-300 hover:bg-surface-100'}`}
                                            title={item.active ? 'Pausar' : 'Ativar'}
                                        >
                                            {item.active ? <Power size={18} /> : <PowerOff size={18} />}
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            className="p-2 text-surface-300 hover:text-error hover:bg-error/10 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Footer Tip */}
                <div className="p-4 bg-surface-50 rounded-b-2xl border-t border-surface-100">
                    <p className="text-[10px] text-surface-400 text-center uppercase tracking-widest font-bold">
                        O sistema gera os lançamentos automaticamente no dia selecionado.
                    </p>
                </div>
            </div>
        </div>
    )
}
