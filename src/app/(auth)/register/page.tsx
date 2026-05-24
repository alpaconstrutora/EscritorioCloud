'use client'

import { useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Building2, ArrowRight, Loader2 } from 'lucide-react'

export default function RegisterPage() {
    const [step, setStep] = useState(1)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [fullName, setFullName] = useState('')
    const [companyName, setCompanyName] = useState('')
    const [cnpj, setCnpj] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const router = useRouter()
    const supabase = useMemo(() => createClient(), [])

    async function handleRegister(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError('')

        // 1. Create auth user
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { full_name: fullName },
            },
        })

        if (authError || !authData.user) {
            let msg = authError?.message || 'Erro ao criar conta'
            if (msg.includes('rate limit')) {
                msg = 'Muitas tentativas. Aguarde alguns minutos ou use outro email.'
            } else if (msg.includes('already registered')) {
                msg = 'Este email já está cadastrado.'
            }
            setError(msg)
            setLoading(false)
            return
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            setError('Conta criada. Confirme seu email e faca login para continuar.')
            setLoading(false)
            return
        }

        const { error: profileError } = await supabase.rpc('create_onboarding_owner_profile', {
            p_company_name: companyName,
            p_full_name: fullName,
            p_email: email,
            p_plan_id: 'basic',
            p_cnpj: cnpj || null,
        })

        if (profileError) {
            setError('Erro ao criar perfil')
            setLoading(false)
            return
        }

        router.push('/')
        router.refresh()
    }

    return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-surface-50 px-4">
            {/* Logo */}
            <div className="mb-8 text-center animate-fade-in">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl gradient-brand shadow-lg">
                    <Building2 className="h-7 w-7 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-surface-900">Criar conta</h1>
                <p className="text-sm text-surface-500">Configure sua empresa em minutos</p>
            </div>

            {/* Progress */}
            <div className="mb-6 flex w-full max-w-sm items-center gap-2">
                <div className={`h-1 flex-1 rounded-full transition-all ${step >= 1 ? 'bg-brand-500' : 'bg-surface-200'}`} />
                <div className={`h-1 flex-1 rounded-full transition-all ${step >= 2 ? 'bg-brand-500' : 'bg-surface-200'}`} />
            </div>

            {/* Form */}
            <div className="w-full max-w-sm animate-slide-up">
                <div className="glass-card p-6">
                    <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setStep(2) } : handleRegister}>
                        {step === 1 && (
                            <div className="space-y-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">Nome completo</label>
                                    <input
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="Seu nome"
                                        required
                                        className="w-full rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">Email</label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="seu@email.com"
                                        required
                                        className="w-full rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">Senha</label>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Mínimo 6 caracteres"
                                        required
                                        minLength={6}
                                        className="w-full rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="space-y-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">Nome da empresa</label>
                                    <input
                                        type="text"
                                        value={companyName}
                                        onChange={(e) => setCompanyName(e.target.value)}
                                        placeholder="Nome fantasia ou razão social"
                                        required
                                        className="w-full rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-surface-600">CNPJ (opcional)</label>
                                    <input
                                        type="text"
                                        value={cnpj}
                                        onChange={(e) => setCnpj(e.target.value)}
                                        placeholder="00.000.000/0000-00"
                                        className="w-full rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                            </div>
                        )}

                        {error && (
                            <p className="mt-4 rounded-lg bg-error/10 px-3 py-2 text-xs text-error">{error}</p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg disabled:opacity-60"
                        >
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    {step === 1 ? 'Próximo' : 'Criar empresa'}
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    </form>

                    {step === 2 && (
                        <button
                            onClick={() => setStep(1)}
                            className="mt-3 w-full text-center text-xs text-surface-400 hover:text-surface-600"
                        >
                            ← Voltar
                        </button>
                    )}
                </div>

                <p className="mt-4 text-center text-xs text-surface-400">
                    Já tem conta?{' '}
                    <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
                        Entrar
                    </Link>
                </p>
            </div>
        </div>
    )
}
