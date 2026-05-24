'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Loader2, ArrowRight } from 'lucide-react'

function OnboardingRegisterForm() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const [phone, setPhone] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [userAlreadyLoggedIn, setUserAlreadyLoggedIn] = useState(false)

    const router = useRouter()
    const searchParams = useSearchParams()
    const planId = searchParams.get('plan') || 'basic'
    const supabase = useMemo(() => createClient(), [])

    useEffect(() => {
        const checkUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                setUserAlreadyLoggedIn(true)
            }
        }
        checkUser()
    }, [supabase])

    async function handleRegister(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            let userEmail = email.trim()
            let fullName = name.trim()

            const { data: { user: existingUser } } = await supabase.auth.getUser()

            if (existingUser) {
                userEmail = existingUser.email || userEmail
                fullName = fullName || existingUser.user_metadata?.full_name || 'Usuario'
            } else {
                const { data: authData, error: authError } = await supabase.auth.signUp({
                    email: userEmail,
                    password,
                })
                if (authError) throw authError
                if (!authData.user) throw new Error('Erro ao criar usuario')

                userEmail = authData.user.email || userEmail
                fullName = fullName || authData.user.user_metadata?.full_name || 'Usuario'
            }

            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                throw new Error('Cadastro criado. Confirme seu email e faca login para continuar o onboarding.')
            }

            const { data: existingProfile } = await supabase
                .from('user_profiles')
                .select('company_id')
                .eq('id', user.id)
                .maybeSingle()

            if (existingProfile?.company_id) {
                await supabase
                    .from('companies')
                    .update({ plan_id: planId, onboarding_step: 'company_data' })
                    .eq('id', existingProfile.company_id)

                router.push('/onboarding/company')
                return
            }

            const { error: onboardingError } = await supabase.rpc('create_onboarding_owner_profile', {
                p_company_name: 'Nova Empresa',
                p_full_name: fullName,
                p_email: userEmail,
                p_plan_id: planId,
                p_cnpj: null,
            })

            if (onboardingError) throw onboardingError

            router.push('/onboarding/company')
        } catch (err) {
            console.error(err)
            let msg = err instanceof Error ? err.message : 'Ocorreu um erro no cadastro.'
            if (msg.includes('rate limit')) {
                msg = 'Bloqueio temporario do Supabase (muitas tentativas). Faca login com uma conta existente para continuar o teste.'
            } else if (msg.includes('already registered')) {
                msg = 'Este email ja possui cadastro. Faca login.'
            } else if (msg.includes('PROFILE_ALREADY_EXISTS')) {
                msg = 'Este usuario ja possui perfil cadastrado.'
            } else if (msg.includes('AUTH_REQUIRED')) {
                msg = 'Confirme seu email e faca login para continuar o onboarding.'
            }
            setError(msg)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="mx-auto max-w-md">
            <div className="mb-8 text-center">
                <h1 className="text-2xl font-bold text-surface-900">
                    {userAlreadyLoggedIn ? 'Continuar Inscricao' : 'Crie sua conta'}
                </h1>
                <p className="mt-2 text-sm text-surface-500">
                    {userAlreadyLoggedIn
                        ? 'Voce ja esta logado. Clique abaixo para prosseguir com este plano.'
                        : 'Preencha seus dados para iniciar o processo de abertura.'}
                </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl border border-surface-200">
                {error && (
                    <div className="rounded-lg bg-error-50 p-3 text-sm text-error border border-error/10">
                        {error}
                        {error.includes('Faca login') && (
                            <Link href="/login" className="mt-2 block w-full rounded-lg bg-white px-3 py-2 text-center text-xs font-bold text-surface-900 shadow-sm border border-surface-200 hover:bg-surface-50">
                                Ir para Login
                            </Link>
                        )}
                    </div>
                )}

                {!userAlreadyLoggedIn && (
                    <>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-surface-700">Nome Completo</label>
                            <input
                                required
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full rounded-xl border border-surface-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-surface-700">Email</label>
                            <input
                                required
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full rounded-xl border border-surface-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-surface-700">Senha</label>
                            <input
                                required
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-surface-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-surface-700">WhatsApp / Telefone</label>
                            <input
                                required
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="w-full rounded-xl border border-surface-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                            />
                        </div>
                    </>
                )}

                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-70"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (userAlreadyLoggedIn ? 'Continuar como Logado' : 'Criar Conta e Continuar')}
                        {!loading && <ArrowRight size={16} />}
                    </button>
                </div>
            </form>

            <p className="mt-6 text-center text-xs text-surface-400">
                Ja tem uma conta? <Link href="/login" className="font-medium text-brand-600 hover:underline">Fazer login</Link>
            </p>
        </div>
    )
}

export default function OnboardingRegisterPage() {
    return (
        <Suspense>
            <OnboardingRegisterForm />
        </Suspense>
    )
}
