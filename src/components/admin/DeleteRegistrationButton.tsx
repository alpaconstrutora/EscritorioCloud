'use client'

import { Trash2, Loader2 } from 'lucide-react'
import { useState } from 'react'

interface DeleteRegistrationButtonProps {
    onDelete: () => Promise<{ error?: string } | void>
}

export function DeleteRegistrationButton({ onDelete }: DeleteRegistrationButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false)

    async function handleAction() {
        if (!confirm('⚠️ ATENÇÃO: Esta ação é IRREVERSÍVEL.\n\nA empresa, todos os seus dados e o usuário serão EXCLUÍDOS permanentemente.\n\nDeseja continuar?')) {
            return
        }

        setIsDeleting(true)
        try {
            const result = await onDelete()
            if (result?.error) {
                alert(`Erro: ${result.error}\n\nVerifique se rodou a migration 032 no Supabase.`)
                setIsDeleting(false)
            }
            // If success, the redirect will trigger automatically
        } catch (error) {
            // Next.js redirect throws an error, but we should only catch REAL errors
            if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
                throw error
            }
            console.error(error)
            alert('Erro ao excluir cadastro.')
            setIsDeleting(false)
        }
    }

    return (
        <div className="pt-2 border-t border-surface-100">
            <button
                onClick={handleAction}
                disabled={isDeleting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-sm font-bold text-error hover:bg-error/5 transition-colors disabled:opacity-50"
            >
                {isDeleting ? (
                    <Loader2 size={18} className="animate-spin" />
                ) : (
                    <Trash2 size={18} />
                )}
                {isDeleting ? 'Excluindo...' : 'Excluir Cadastro'}
            </button>
            <p className="mt-2 text-[10px] text-center text-surface-400">
                ⚠️ Ação irreversível. Remove empresa e usuário permanentemente.
            </p>
        </div>
    )
}
