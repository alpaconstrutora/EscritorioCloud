'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { CreditCard, QrCode, Lock, CheckCircle, Loader2, ArrowRight } from 'lucide-react'
import { createRecurringTransaction } from '@/lib/actions/finance'

export default function OnboardingCheckoutPage() {
    const [method, setMethod] = useState<'pix' | 'card'>('pix')
    const [loading, setLoading] = useState(false)
    const [companyPlan, setCompanyPlan] = useState<{ id: string, plan_id: string } | null>(null)
    const router = useRouter()
    const supabase = createClient()

    useEffect(() => {
        async function fetchPlan() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
            if (profile?.company_id) {
                const { data: company } = await supabase
                    .from('companies')
                    .select('id, plan_id')
                    .eq('id', profile.company_id)
                    .single()
                setCompanyPlan(company)
            }
        }
        fetchPlan()
    }, [supabase])

    const PLAN_DETAILS = {
        basic: { name: 'Endereço Fiscal Básico', price: 89.90 },
        premium: { name: 'Escritório Virtual Completo', price: 149.90 }
    }

    const currentPlan = companyPlan?.plan_id ? (PLAN_DETAILS[companyPlan.plan_id as keyof typeof PLAN_DETAILS] || PLAN_DETAILS.basic) : PLAN_DETAILS.basic

    async function handlePayment() {
        setLoading(true)
        // Simulate payment processing delay
        await new Promise(resolve => setTimeout(resolve, 2000))

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Sessão expirada')

            const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
            if (!profile?.company_id) throw new Error('Empresa não encontrada')

            // Update payment status and activate (or set to pending_approval)
            // For MVP, we proceed to 'pending_approval' (documents analysis) or 'active' (if instant)
            // Let's stick to 'pending_approval' as manual check is still needed for docs
            await supabase
                .from('companies')
                .update({
                    payment_status: 'paid',
                    payment_method: method,
                    onboarding_step: 'complete',
                    status: 'pending_approval'
                })
                .eq('id', profile.company_id)

            // CREATE RECURRING TRANSACTION AUTOMATICALLY
            const today = new Date()
            await createRecurringTransaction({
                description: `Assinatura - Plano ${currentPlan.name}`,
                amount: currentPlan.price,
                type: 'income',
                interval: 'monthly',
                day_of_month: today.getDate(),
                active: true,
                next_due_date: new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()).toISOString().split('T')[0]
            })

            router.push('/onboarding/success')
        } catch (err) {
            console.error(err)
            alert('Erro no processamento. Tente novamente.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="mx-auto max-w-4xl">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <Lock size={24} />
                </div>
                <h1 className="text-2xl font-bold text-surface-900">Pagamento Seguro</h1>
                <p className="mt-2 text-sm text-surface-500">
                    Escolha a forma de pagamento para ativar sua assinatura.
                </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
                {/* Order Summary */}
                <div className="space-y-6">
                    <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                        <h3 className="mb-4 font-bold text-surface-900">Resumo do Pedido</h3>
                        <div className="space-y-3 border-b border-surface-100 pb-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-surface-600">Plano {currentPlan.name}</span>
                                <span className="font-semibold text-surface-900">R$ {currentPlan.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-surface-600">Taxa de Adesão</span>
                                <span className="font-semibold text-success-600">Grátis</span>
                            </div>
                        </div>
                        <div className="flex justify-between pt-2 text-base font-bold text-surface-900">
                            <span>Total Hoje</span>
                            <span>R$ {currentPlan.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-surface-50 py-2 text-xs text-surface-500">
                            <Lock size={12} />
                            Pagamento processado em ambiente seguro (SSL)
                        </div>
                    </div>
                </div>

                {/* Payment Methods */}
                <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-xl">
                    <div className="mb-6 flex gap-3">
                        <button
                            onClick={() => setMethod('pix')}
                            className={`flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-all ${method === 'pix'
                                ? 'border-brand-500 bg-brand-50 text-brand-700'
                                : 'border-surface-100 bg-white text-surface-500 hover:border-brand-200'
                                }`}
                        >
                            <QrCode size={24} />
                            PIX (Instantâneo)
                        </button>
                        <button
                            onClick={() => setMethod('card')}
                            className={`flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-medium transition-all ${method === 'card'
                                ? 'border-brand-500 bg-brand-50 text-brand-700'
                                : 'border-surface-100 bg-white text-surface-500 hover:border-brand-200'
                                }`}
                        >
                            <CreditCard size={24} />
                            Cartão de Crédito
                        </button>
                    </div>

                    {method === 'pix' ? (
                        <div className="animate-fade-in text-center">
                            <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center bg-gray-100 rounded-xl border border-dashed border-gray-300">
                                <span className="text-xs text-gray-400">QR Code Mock</span>
                            </div>
                            <p className="mb-2 text-sm font-medium text-surface-900">Escaneie o QR Code acima</p>
                            <p className="mb-6 text-xs text-surface-500">Aprovação imediata.</p>
                            <button
                                onClick={handlePayment}
                                disabled={loading}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-70"
                            >
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Já fiz o pagamento'}
                                {!loading && <CheckCircle size={16} />}
                            </button>
                        </div>
                    ) : (
                        <div className="animate-fade-in space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-surface-700">Número do Cartão</label>
                                <input type="text" placeholder="0000 0000 0000 0000" className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-surface-700">Validade</label>
                                    <input type="text" placeholder="MM/AA" className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-surface-700">CVV</label>
                                    <input type="text" placeholder="123" className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium text-surface-700">Nome no Cartão</label>
                                <input type="text" placeholder="COMO NO CARTAO" className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20" />
                            </div>
                            <button
                                onClick={handlePayment}
                                disabled={loading}
                                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-70"
                            >
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : `Pagar R$ ${currentPlan.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                                {!loading && <ArrowRight size={16} />}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
