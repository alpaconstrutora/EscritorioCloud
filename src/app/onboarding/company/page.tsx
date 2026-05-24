'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Loader2, ArrowRight, Building2 } from 'lucide-react'

export default function OnboardingCompanyPage() {
    const [cnpj, setCnpj] = useState('')
    const [companyName, setCompanyName] = useState('')
    const [cnae, setCnae] = useState('')
    const [address, setAddress] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const router = useRouter()
    const supabase = createClient()

    async function handleSave(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Sessão expirada. Faça login novamente.')

            const { data: profile } = await supabase
                .from('user_profiles')
                .select('company_id')
                .eq('id', user.id)
                .single()

            if (!profile?.company_id) throw new Error('Empresa não encontrada.')

            const { error: updateError } = await supabase
                .from('companies')
                .update({
                    name: companyName,
                    cnpj: cnpj,
                    fiscal_address: address, // In real app, separate fields
                    onboarding_step: 'documents',
                    settings: { cnae_principal: cnae } // Store extra fields in JSONB
                })
                .eq('id', profile.company_id)

            if (updateError) throw updateError

            router.push('/onboarding/documents')
        } catch (err) {
            console.error(err)
            setError(err instanceof Error ? err.message : 'Erro ao salvar dados.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <Building2 size={24} />
                </div>
                <h1 className="text-2xl font-bold text-surface-900">Dados da Empresa</h1>
                <p className="mt-2 text-sm text-surface-500">
                    Insira as informações legais do seu negócio para o contrato.
                </p>
            </div>

            <form onSubmit={handleSave} className="space-y-5 rounded-2xl bg-white p-8 shadow-xl border border-surface-200">
                {error && (
                    <div className="rounded-lg bg-error-50 p-3 text-sm text-error border border-error/10">
                        {error}
                    </div>
                )}

                <div className="grid gap-5 md:grid-cols-2">
                    <div className="col-span-2">
                        <label className="mb-1 block text-xs font-medium text-surface-700">Razão Social (Nome da Empresa)</label>
                        <input
                            required
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="Ex: Minha Empresa LTDA"
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-surface-700">CNPJ</label>
                        <input
                            required
                            type="text"
                            value={cnpj}
                            onChange={(e) => setCnpj(e.target.value)}
                            placeholder="00.000.000/0000-00"
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-surface-700">CNAE Principal</label>
                        <input
                            required
                            type="text"
                            value={cnae}
                            onChange={(e) => setCnae(e.target.value)}
                            placeholder="Ex: 6201-5/00"
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>

                    <div className="col-span-2">
                        <label className="mb-1 block text-xs font-medium text-surface-700">Endereço Atual</label>
                        <input
                            required
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Rua, Número, Bairro, Cidade - UF"
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>
                </div>

                <div className="pt-4">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-70"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar e Continuar'}
                        {!loading && <ArrowRight size={16} />}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="mt-3 flex w-full justify-center text-xs font-medium text-surface-500 hover:text-surface-700"
                    >
                        Voltar
                    </button>
                </div>
            </form>
        </div>
    )
}
