'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, ArrowRight, Loader2, CheckCircle } from 'lucide-react'

const AUTH_UNAVAILABLE_MESSAGE =
    'Não foi possível conectar ao serviço de autenticação. Verifique sua internet ou a URL do Supabase.'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [magicLinkSent, setMagicLinkSent] = useState(false)
    const [mode, setMode] = useState<'password' | 'magic'>('password')
    const router = useRouter()
    const supabase = createClient()

    async function ensureAuthServiceAvailable() {
        const response = await fetch('/api/auth/health', { cache: 'no-store' })
        if (!response.ok) {
            throw new Error('AUTH_UNAVAILABLE')
        }
    }

    async function handlePasswordLogin(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            await ensureAuthServiceAvailable()
            const { error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) {
                setError(error.message)
                return
            }

            const searchParams = new URLSearchParams(window.location.search)
            const returnTo = searchParams.get('returnTo') || '/'
            router.push(returnTo)
            router.refresh()
        } catch {
            setError(AUTH_UNAVAILABLE_MESSAGE)
        } finally {
            setLoading(false)
        }
    }

    async function handleMagicLink(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            await ensureAuthServiceAvailable()
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
            })

            if (error) {
                setError(error.message)
            } else {
                setMagicLinkSent(true)
            }
        } catch {
            setError(AUTH_UNAVAILABLE_MESSAGE)
        } finally {
            setLoading(false)
        }
    }

    if (magicLinkSent) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-surface-50 px-4">
                <div className="w-full max-w-sm animate-scale-in text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100">
                        <CheckCircle className="h-8 w-8 text-brand-600" />
                    </div>
                    <h2 className="mb-2 text-xl font-bold text-surface-900">Verifique seu email</h2>
                    <p className="text-sm text-surface-500">
                        Enviamos um link de acesso para <strong>{email}</strong>
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-surface-50 px-4">
            {/* Logo */}
            <div className="mb-8 text-center animate-fade-in">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl gradient-brand shadow-lg">
                    <Mail className="h-7 w-7 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-surface-900">Escritório Cloud</h1>
                <p className="text-sm text-surface-500">Gestão empresarial para PJs</p>
            </div>

            {/* Form */}
            <div className="w-full max-w-sm animate-slide-up">
                <div className="glass-card p-6">
                    {/* Mode toggle */}
                    <div className="mb-6 flex rounded-xl bg-surface-100 p-1">
                        <button
                            onClick={() => setMode('password')}
                            className={`flex-1 rounded-lg py-2 text-xs font-medium transition-all ${mode === 'password'
                                ? 'bg-white text-surface-900 shadow-sm'
                                : 'text-surface-500'
                                }`}
                        >
                            Senha
                        </button>
                        <button
                            onClick={() => setMode('magic')}
                            className={`flex-1 rounded-lg py-2 text-xs font-medium transition-all ${mode === 'magic'
                                ? 'bg-white text-surface-900 shadow-sm'
                                : 'text-surface-500'
                                }`}
                        >
                            Magic Link
                        </button>
                    </div>

                    <form onSubmit={mode === 'password' ? handlePasswordLogin : handleMagicLink}>
                        <div className="mb-4">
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

                        {mode === 'password' && (
                            <div className="mb-6">
                                <label className="mb-1.5 block text-xs font-medium text-surface-600">Senha</label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    className="w-full rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                />
                            </div>
                        )}

                        {error && (
                            <p className="mb-4 rounded-lg bg-error/10 px-3 py-2 text-xs text-error">{error}</p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
                        >
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    {mode === 'password' ? 'Entrar' : 'Enviar link'}
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    </form>
                </div>

                <p className="mt-4 text-center text-xs text-surface-400">
                    Não tem conta?{' '}
                    <Link href="/register" className="font-medium text-brand-600 hover:text-brand-700">
                        Cadastre-se
                    </Link>
                </p>
            </div>
        </div>
    )
}
