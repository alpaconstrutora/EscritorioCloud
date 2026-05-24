'use client'

import Link from 'next/link'
import { Check, ShieldCheck, Mail, Building2 } from 'lucide-react'

const plans = [
    {
        id: 'basic',
        name: 'Endereço Fiscal Básico',
        price: 'R$ 89,90',
        period: '/mês',
        description: 'Ideal para quem precisa apenas do endereço para regularizar o CNPJ.',
        features: [
            'Endereço fiscal em local prestigiado',
            'Gestão de correspondências (aviso por email)',
            'Sem fidelidade',
            'Ativação em 24h'
        ],
        highlight: false,
    },
    {
        id: 'premium',
        name: 'Escritório Virtual Completo',
        price: 'R$ 149,90',
        period: '/mês',
        description: 'Tenha um escritório completo com sala de reunião e atendimento telefônico.',
        features: [
            'Tudo do plano Básico',
            'Gestão completa de correspondências (scan)',
            '4h de sala de reunião/mês',
            'Número de telefone exclusivo',
            'Atendimento personalizado'
        ],
        highlight: true,
    }
]

export default function OnboardingPlansPage() {
    return (
        <div className="space-y-10">
            <div className="text-center">
                <h1 className="text-3xl font-bold tracking-tight text-surface-900 sm:text-4xl">
                    Escolha o plano ideal para sua empresa
                </h1>
                <p className="mt-4 text-lg text-surface-500">
                    Comece hoje mesmo a regularizar seu negócio com total segurança e agilidade.
                </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:gap-12 max-w-4xl mx-auto">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className={`relative rounded-2xl border bg-white p-8 shadow-xl transition-all hover:scale-[1.02] ${plan.highlight
                            ? 'border-brand-500 ring-4 ring-brand-500/10'
                            : 'border-surface-200'
                            }`}
                    >
                        {plan.highlight && (
                            <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-4 py-1 text-sm font-bold text-white shadow-lg shadow-brand-200">
                                Mais Popular
                            </span>
                        )}

                        <div className="mb-6">
                            <h3 className="text-lg font-semibold text-surface-900">{plan.name}</h3>
                            <div className="mt-4 flex items-baseline text-surface-900">
                                <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                                <span className="text-sm font-semibold text-surface-500">{plan.period}</span>
                            </div>
                            <p className="mt-4 text-sm text-surface-500">{plan.description}</p>
                        </div>

                        <ul className="mb-8 space-y-4">
                            {plan.features.map((feature) => (
                                <li key={feature} className="flex items-start gap-3">
                                    <div className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${plan.highlight ? 'bg-brand-100' : 'bg-surface-100'
                                        }`}>
                                        <Check size={12} className={plan.highlight ? 'text-brand-600' : 'text-surface-600'} />
                                    </div>
                                    <span className="text-sm text-surface-600">{feature}</span>
                                </li>
                            ))}
                        </ul>

                        <Link
                            href={`/onboarding/register?plan=${plan.id}`}
                            className={`flex w-full items-center justify-center rounded-xl py-3 text-sm font-bold transition-all active:scale-[0.98] ${plan.highlight
                                ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-lg shadow-brand-200'
                                : 'bg-surface-900 text-white hover:bg-surface-800'
                                }`}
                        >
                            Começar Agora
                        </Link>

                        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-surface-400">
                            <ShieldCheck size={14} />
                            <span>Garantia de 7 dias ou seu dinheiro de volta</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid gap-6 pt-10 sm:grid-cols-3 text-center">
                <div className="rounded-xl bg-white p-6 shadow-sm border border-surface-100">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                        <Building2 size={24} />
                    </div>
                    <h3 className="font-semibold text-surface-900">Endereço Prestigiado</h3>
                    <p className="mt-2 text-sm text-surface-500">Localização estratégica para valorizar a imagem da sua empresa.</p>
                </div>
                <div className="rounded-xl bg-white p-6 shadow-sm border border-surface-100">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                        <ShieldCheck size={24} />
                    </div>
                    <h3 className="font-semibold text-surface-900">100% Legalizado</h3>
                    <p className="mt-2 text-sm text-surface-500">Documentação completa e válida para registro na Junta Comercial e Receita.</p>
                </div>
                <div className="rounded-xl bg-white p-6 shadow-sm border border-surface-100">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                        <Mail size={24} />
                    </div>
                    <h3 className="font-semibold text-surface-900">Gestão Digital</h3>
                    <p className="mt-2 text-sm text-surface-500">Acesse suas correspondências digitalizadas de qualquer lugar do mundo.</p>
                </div>
            </div>
        </div>
    )
}
