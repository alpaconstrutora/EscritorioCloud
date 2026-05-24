'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { TransactionModal } from '@/components/finance/TransactionModal'

export function FinancePageClient() {
    const [isModalOpen, setIsModalOpen] = useState(false)

    return (
        <>
            <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-200 transition-transform hover:bg-brand-700 active:scale-95"
            >
                <Plus size={18} />
                Nova Transação
            </button>

            <TransactionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        </>
    )
}
