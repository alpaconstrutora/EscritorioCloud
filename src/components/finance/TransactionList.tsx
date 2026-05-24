'use client'

import { useState } from 'react'
import { Edit2, Trash2, ArrowUpCircle, ArrowDownCircle, AlertCircle, CheckCircle2, Paperclip } from 'lucide-react'
import { FinanceTransaction } from '@/lib/types'
import { deleteTransaction } from '@/lib/actions/finance'
import { TransactionModal } from './TransactionModal'

interface TransactionListProps {
    transactions: FinanceTransaction[]
}

export function TransactionList({ transactions }: TransactionListProps) {
    const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    async function handleDelete(id: string) {
        if (!confirm('Tem certeza que deseja excluir esta transação?')) return

        setDeletingId(id)
        try {
            await deleteTransaction(id)
        } catch (error) {
            console.error(error)
            alert('Erro ao excluir')
        } finally {
            setDeletingId(null)
        }
    }

    function handleEdit(tx: FinanceTransaction) {
        setEditingTx(tx)
        setIsModalOpen(true)
    }

    if (transactions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-12 text-center shadow-sm border border-surface-200">
                <div className="mb-4 rounded-full bg-surface-100 p-4">
                    <AlertCircle className="h-8 w-8 text-surface-400" />
                </div>
                <h3 className="text-lg font-medium text-surface-900">Nenhuma transação encontrada</h3>
                <p className="text-sm text-surface-500">Nenhum lançamento para o período selecionado.</p>
            </div>
        )
    }

    return (
        <>
            <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="bg-surface-50">
                        <tr>
                            <th className="px-6 py-4 font-medium text-surface-500">Data</th>
                            <th className="px-6 py-4 font-medium text-surface-500">Descrição</th>
                            <th className="px-6 py-4 font-medium text-surface-500">Categoria</th>
                            <th className="px-6 py-4 font-medium text-surface-500">Valor</th>
                            <th className="px-6 py-4 font-medium text-surface-500">Status</th>
                            <th className="px-6 py-4 text-right font-medium text-surface-500">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-100">
                        {transactions.map((tx) => (
                            <tr key={tx.id} className="group transition-colors hover:bg-surface-50">
                                <td className="px-6 py-4 whitespace-nowrap text-surface-600">
                                    {new Date(tx.due_date).toLocaleDateString('pt-BR')}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${tx.type === 'income' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'
                                            }`}>
                                            {tx.type === 'income' ? <ArrowUpCircle size={16} /> : <ArrowDownCircle size={16} />}
                                        </div>
                                        <span className="font-medium text-surface-900">{tx.description}</span>
                                        {tx.attachment_url && (
                                            <a
                                                href={tx.attachment_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-brand-500 hover:text-brand-700 transition-colors"
                                                title="Ver Anexo"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <Paperclip size={14} />
                                            </a>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    {tx.category ? (
                                        <span className="inline-flex rounded-full bg-surface-100 px-2.5 py-0.5 text-xs font-medium text-surface-700">
                                            {tx.category.name}
                                        </span>
                                    ) : (
                                        <span className="text-surface-400">-</span>
                                    )}
                                </td>
                                <td className={`px-6 py-4 font-bold whitespace-nowrap ${tx.type === 'income' ? 'text-blue-600' : 'text-orange-600'
                                    }`}>
                                    {tx.type === 'expense' ? '- ' : '+ '}
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tx.amount)}
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${tx.status === 'paid'
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : tx.status === 'overdue'
                                            ? 'bg-red-100 text-red-700'
                                            : 'bg-amber-100 text-amber-700'
                                        }`}>
                                        {tx.status === 'paid' && <CheckCircle2 size={12} />}
                                        {tx.status === 'paid' ? 'Pago' : tx.status === 'overdue' ? 'Atrasado' : 'Pendente'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                                        <button
                                            onClick={() => handleEdit(tx)}
                                            className="rounded-lg p-2 text-surface-400 hover:bg-brand-50 hover:text-brand-600"
                                            title="Editar"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(tx.id)}
                                            disabled={deletingId === tx.id}
                                            className="rounded-lg p-2 text-surface-400 hover:bg-red-50 hover:text-red-600"
                                            title="Excluir"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal for Editing */}
            <TransactionModal
                isOpen={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingTx(null) }}
                transactionToEdit={editingTx}
            />
        </>
    )
}
