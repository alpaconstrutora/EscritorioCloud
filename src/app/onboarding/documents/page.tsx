'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ArrowRight, UploadCloud, FileText, CheckCircle } from 'lucide-react'

export default function OnboardingDocumentsPage() {
    const [uploading, setUploading] = useState(false)
    const [files, setFiles] = useState<{ contract: boolean; id: boolean }>({ contract: false, id: false })
    const [error, setError] = useState<string | null>(null)

    const router = useRouter()
    const supabase = createClient()

    async function handleUpload(e: React.ChangeEvent<HTMLInputElement>, type: 'contract' | 'id') {
        const file = e.target.files?.[0]
        if (!file) return

        setUploading(true)
        setError(null)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Sessão expirada.')

            const { data: profile } = await supabase
                .from('user_profiles')
                .select('company_id')
                .eq('id', user.id)
                .single()

            if (!profile?.company_id) throw new Error('Empresa não encontrada.')

            // Upload to 'documents' bucket (private)
            const filePath = `${profile.company_id}/legal/${type}_${Date.now()}_${file.name}`
            const { error: uploadError } = await supabase.storage
                .from('documents')
                .upload(filePath, file)

            if (uploadError) throw uploadError

            // Mock update UI state
            setFiles(prev => ({ ...prev, [type]: true }))
        } catch (err) {
            console.error(err)
            const msg = err instanceof Error ? err.message : JSON.stringify(err) || 'Erro desconhecido.'
            setError(`Erro: ${msg}`)
        } finally {
            setUploading(false)
        }
    }

    async function handleFinish() {
        if (!files.contract || !files.id) {
            setError('Por favor, envie todos os documentos obrigatórios.')
            return
        }

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: profile } = await supabase
                .from('user_profiles')
                .select('company_id')
                .eq('id', user.id)
                .single()

            if (!profile?.company_id) throw new Error('Empresa nÃ£o encontrada.')

            // Update status to pending_docs first, or proceed 
            await supabase
                .from('companies')
                .update({ onboarding_step: 'contract' })
                .eq('id', profile.company_id)

            router.push('/onboarding/contract')
        } catch (err) {
            console.error(err)
        }
    }

    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <FileText size={24} />
                </div>
                <h1 className="text-2xl font-bold text-surface-900">Documentação</h1>
                <p className="mt-2 text-sm text-surface-500">
                    Envie os documentos necessários para a formalização do contrato.
                </p>
            </div>

            <div className="space-y-6 rounded-2xl bg-white p-8 shadow-xl border border-surface-200">
                {error && (
                    <div className="rounded-lg bg-error-50 p-3 text-sm text-error border border-error/10">
                        {error}
                    </div>
                )}

                {/* Contrato Social */}
                <div className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${files.contract ? 'border-success bg-success-50' : 'border-surface-200 hover:border-brand-400'}`}>
                    {files.contract ? (
                        <div className="flex flex-col items-center text-success-700">
                            <CheckCircle size={32} className="mb-2" />
                            <span className="font-semibold">Contrato Social Enviado</span>
                        </div>
                    ) : (
                        <>
                            <UploadCloud size={32} className="mx-auto mb-3 text-surface-400" />
                            <h3 className="font-semibold text-surface-900">Contrato Social</h3>
                            <p className="mb-4 text-xs text-surface-500">PDF ou Imagem (Max 5MB)</p>
                            <label className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-surface-700 shadow-sm border border-surface-200 hover:bg-surface-50">
                                Selecionar Arquivo
                                <input type="file" className="hidden" onChange={(e) => handleUpload(e, 'contract')} disabled={uploading} />
                            </label>
                        </>
                    )}
                </div>

                {/* Documento Pessoal */}
                <div className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${files.id ? 'border-success bg-success-50' : 'border-surface-200 hover:border-brand-400'}`}>
                    {files.id ? (
                        <div className="flex flex-col items-center text-success-700">
                            <CheckCircle size={32} className="mb-2" />
                            <span className="font-semibold">Documento Pessoal Enviado</span>
                        </div>
                    ) : (
                        <>
                            <UploadCloud size={32} className="mx-auto mb-3 text-surface-400" />
                            <h3 className="font-semibold text-surface-900">Documento do Sócio (RG/CNH)</h3>
                            <p className="mb-4 text-xs text-surface-500">Frente e Verso (Max 5MB)</p>
                            <label className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-surface-700 shadow-sm border border-surface-200 hover:bg-surface-50">
                                Selecionar Arquivo
                                <input type="file" className="hidden" onChange={(e) => handleUpload(e, 'id')} disabled={uploading} />
                            </label>
                        </>
                    )}
                </div>

                <div className="pt-4">
                    <button
                        onClick={handleFinish}
                        disabled={!files.contract || !files.id}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Finalizar e Solicitar Aprovação
                        <ArrowRight size={16} />
                    </button>
                    {uploading && <p className="mt-2 text-center text-xs text-surface-500 animate-pulse">Enviando arquivo...</p>}
                </div>
            </div>
        </div>
    )
}
