'use client'

import React from 'react'
import Link from 'next/link'
import { CheckCircle2, MessageCircle, ArrowRight } from 'lucide-react'

export default function OnboardingSuccessPage() {
    return (
        <div className="mx-auto max-w-2xl text-center">
            <div className="mb-8 flex justify-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-success-50 text-success-600 shadow-lg shadow-success-100">
                    <CheckCircle2 size={48} />
                </div>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-surface-900 sm:text-4xl">
                Tudo Pronto! 🚀
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-lg text-surface-500">
                Contrato assinado e pagamento confirmado. Sua empresa foi registrada com sucesso no sistema.
            </p>

            <div className="mt-10 space-y-4">
                <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                    <h3 className="font-semibold text-surface-900">Status da Ativação</h3>
                    <ul className="mt-4 space-y-3 text-left text-sm text-surface-600">
                        <li className="flex items-center gap-3 text-success-700">
                            <CheckCircle2 size={18} />
                            <span className="line-through opacity-75">Cadastro e Documentação</span>
                        </li>
                        <li className="flex items-center gap-3 text-success-700">
                            <CheckCircle2 size={18} />
                            <span className="line-through opacity-75">Assinatura do Contrato</span>
                        </li>
                        <li className="flex items-center gap-3 text-success-700">
                            <CheckCircle2 size={18} />
                            <span className="line-through opacity-75">Pagamento da Mensalidade</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 animate-pulse">4</span>
                            <span className="font-bold text-brand-700">Aguardando Liberação Final (até 24h)</span>
                        </li>
                    </ul>
                    <div className="mt-4 rounded-lg bg-surface-50 p-3 text-xs text-surface-500">
                        Você receberá um email assim que seu Endereço Fiscal estiver validado na Receita Federal.
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <a
                        href="https://wa.me/5511999999999?text=Olá, finalizei meu cadastro e pagamento!"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white transition-colors hover:bg-[#128C7E] shadow-lg shadow-green-100"
                    >
                        <MessageCircle size={18} />
                        Falar no WhatsApp
                    </a>

                    <Link
                        href="/"
                        className="flex items-center justify-center gap-2 rounded-xl border border-surface-200 bg-white py-3 text-sm font-bold text-surface-700 transition-colors hover:bg-surface-50"
                    >
                        Acessar Dashboard
                        <ArrowRight size={16} />
                    </Link>
                </div>
            </div>
        </div>
    )
}
