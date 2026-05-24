'use client'

import { useState, useEffect } from 'react'
import { X, Loader2, Calendar, DollarSign, FileText, Upload, Paperclip } from 'lucide-react'
import { createTransaction, updateTransaction, getCategories } from '@/lib/actions/finance'
import { createClient } from '@/lib/supabase/client'
import { FinanceTransaction, FinanceCategory, TransactionType } from '@/lib/types'

type TransactionStatus = 'pending' | 'paid'

interface TransactionModalProps {
    isOpen: boolean
    onClose: () => void
    transactionToEdit?: FinanceTransaction | null
}

export function TransactionModal({ isOpen, onClose, transactionToEdit }: TransactionModalProps) {
    const [loading, setLoading] = useState(false)
    const [categories, setCategories] = useState<FinanceCategory[]>([])

    // Form State
    const [type, setType] = useState<TransactionType>('expense')
    const [description, setDescription] = useState('')
    const [amount, setAmount] = useState('')
    const [categoryId, setCategoryId] = useState('')
    const [date, setDate] = useState(new Date().toISOString().split('T')[0])
    const [status, setStatus] = useState<TransactionStatus>('paid') // Default to paid for quick entry
    const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null)
    const [uploading, setUploading] = useState(false)
    const supabase = createClient()

    useEffect(() => {
        if (isOpen) {
            fetchCategories()
            if (transactionToEdit) {
                setType(transactionToEdit.type)
                setDescription(transactionToEdit.description)
                setAmount(transactionToEdit.amount.toString())
                setCategoryId(transactionToEdit.category_id || '')
                setDate(transactionToEdit.due_date)
                setStatus(transactionToEdit.status as TransactionStatus)
                setAttachmentUrl(transactionToEdit.attachment_url || null)
            } else {
                // Reset form
                setDescription('')
                setAmount('')
                setCategoryId('')
                setDate(new Date().toISOString().split('T')[0])
                setStatus('paid')
                setAttachmentUrl(null)
            }
        }
    }, [isOpen, transactionToEdit])

    async function fetchCategories() {
        const cats = await getCategories()
        setCategories(cats)
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)

        const payload = {
            type,
            description,
            amount: parseFloat(amount.replace(',', '.')), // Handle PT-BR decimal
            category_id: categoryId || null,
            due_date: date,
            status,
            attachment_url: attachmentUrl,
            // If paid, set paid_at to same date (simple logic for now)
            paid_at: status === 'paid' ? date : null
        }

        try {
            if (transactionToEdit) {
                await updateTransaction(transactionToEdit.id, payload)
            } else {
                await createTransaction(payload)
            }
            onClose()
        } catch (error) {
            console.error(error)
            alert('Erro ao salvar transação')
        } finally {
            setLoading(false)
        }
    }

    async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        setUploading(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Unauthorized')

            const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
            if (!profile?.company_id) throw new Error('Profile incomplete')

            const fileName = `${profile.company_id}/finance/${Date.now()}-${file.name}`
            const { data, error } = await supabase.storage
                .from('scans') // Using scans bucket as it's already configured for multi-tenant
                .upload(fileName, file)

            if (error) throw error

            const { data: { publicUrl } } = supabase.storage.from('scans').getPublicUrl(data.path)
            setAttachmentUrl(publicUrl)
        } catch (error) {
            console.error(error)
            alert('Erro ao enviar arquivo')
        } finally {
            setUploading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
            <div className="w-full max-w-md animate-scale-in rounded-2xl bg-white p-6 shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-surface-900">
                        {transactionToEdit ? 'Editar Transação' : 'Nova Transação'}
                    </h3>
                    <button onClick={onClose} className="text-surface-400 hover:text-surface-600">
                        <X size={20} />
                    </button>
                </div>

                {/* Type Toggle */}
                <div className="mb-6 flex rounded-xl border border-surface-200 p-1">
                    <button
                        type="button"
                        onClick={() => setType('income')}
                        className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${type === 'income'
                            ? 'bg-blue-100 text-blue-700'
                            : 'text-surface-500 hover:bg-surface-50'
                            }`}
                    >
                        Receita
                    </button>
                    <button
                        type="button"
                        onClick={() => setType('expense')}
                        className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${type === 'expense'
                            ? 'bg-orange-100 text-orange-700'
                            : 'text-surface-500 hover:bg-surface-50'
                            }`}
                    >
                        Despesa
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Description */}
                    <div>
                        <label className="block text-xs font-medium text-surface-700 mb-1">Descrição</label>
                        <div className="relative">
                            <FileText className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                            <input
                                required
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full rounded-xl border border-surface-200 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                placeholder="Ex: Aluguel, Venda de Serviço..."
                            />
                        </div>
                    </div>

                    {/* Amount & Date Row */}
                    <div className="flex gap-3">
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-surface-700 mb-1">Valor (R$)</label>
                            <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                                <input
                                    required
                                    type="number"
                                    step="0.01"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="w-full rounded-xl border border-surface-200 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                    placeholder="0,00"
                                />
                            </div>
                        </div>
                        <div className="w-40">
                            <label className="block text-xs font-medium text-surface-700 mb-1">Data</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                                <input
                                    required
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-full rounded-xl border border-surface-200 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Category & Status Row */}
                    <div className="flex gap-3">
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-surface-700 mb-1">Categoria</label>
                            <select
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                className="w-full rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            >
                                <option value="">Sem categoria</option>
                                {categories
                                    .filter(c => c.type === type) // Show only relevant categories
                                    .map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                            </select>
                        </div>
                        <div className="w-40">
                            <label className="block text-xs font-medium text-surface-700 mb-1">Status</label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value as TransactionStatus)}
                                className="w-full rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            >
                                <option value="paid">{type === 'expense' ? 'Pago' : 'Recebido'}</option>
                                <option value="pending">Pendente</option>
                            </select>
                        </div>
                    </div>

                    {/* Attachment */}
                    <div>
                        <label className="block text-xs font-medium text-surface-700 mb-1">Anexo (Recibo/Nota)</label>
                        {attachmentUrl ? (
                            <div className="flex items-center justify-between p-3 rounded-xl border border-brand-100 bg-brand-50/30">
                                <div className="flex items-center gap-2 overflow-hidden">
                                    <Paperclip size={14} className="text-brand-600 shrink-0" />
                                    <span className="text-xs text-brand-700 truncate font-medium">Arquivo anexado</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setAttachmentUrl(null)}
                                    className="text-xs text-error font-medium hover:underline"
                                >
                                    Remover
                                </button>
                            </div>
                        ) : (
                            <label className="flex cursor-pointer items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-surface-200 hover:border-brand-300 hover:bg-surface-50 transition-all">
                                {uploading ? (
                                    <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                                ) : (
                                    <Upload size={14} className="text-surface-400" />
                                )}
                                <span className="text-xs text-surface-500 font-medium">
                                    {uploading ? 'Enviando...' : 'Anexar comprovante'}
                                </span>
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={handleFileUpload}
                                    disabled={uploading}
                                />
                            </label>
                        )}
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-95 ${type === 'income'
                            ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                            : 'bg-orange-600 hover:bg-orange-700 shadow-orange-200'
                            }`}
                    >
                        {loading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <span>{transactionToEdit ? 'Salvar Edição' : 'Confirmar Lançamento'}</span>
                        )}
                    </button>
                </form>
            </div>
        </div>
    )
}
