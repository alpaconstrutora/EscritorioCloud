'use client'

import { useState } from 'react'
import { Sparkles, Bot, Loader2, RefreshCw } from 'lucide-react'
import { generateMonthlyReport } from '@/lib/actions/ai-finance'

interface Props {
    month: number
    year: number
}

export function AiReport({ month, year }: Props) {
    const [loading, setLoading] = useState(false)
    const [report, setReport] = useState<{
        summary: string
        insights: string[]
        status: 'real' | 'mock'
    } | null>(null)

    async function handleGenerate() {
        setLoading(true)
        try {
            const data = await generateMonthlyReport(month, year)
            setReport(data)
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    if (!report && !loading) {
        return (
            <div className="rounded-2xl bg-gradient-to-br from-brand-900 to-brand-800 p-8 text-center text-white shadow-xl">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
                    <Sparkles className="h-8 w-8 text-brand-300" />
                </div>
                <h3 className="mb-2 text-xl font-bold">Análise Financeira Inteligente</h3>
                <p className="mb-6 text-brand-100/80">
                    Nossa IA analisa suas transações para encontrar padrões de gastos e oportunidades de economia.
                </p>
                <button
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-900 shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                    <Bot size={18} />
                    Gerar Relatório Financeiro
                </button>
            </div>
        )
    }

    return (
        <div className="relative overflow-hidden rounded-2xl border border-surface-200 bg-white p-6 shadow-sm transition-all sm:p-8">
            {/* Header */}
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                        <Bot size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-surface-900">Relatório do CFO Virtual</h3>
                        <p className="text-xs text-surface-500">
                            Análise de {month}/{year}
                        </p>
                    </div>
                </div>
                {loading ? (
                    <div className="flex items-center gap-2 text-xs font-medium text-brand-600">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analisando...
                    </div>
                ) : (
                    <button
                        onClick={handleGenerate}
                        className="rounded-lg p-2 text-surface-400 hover:bg-surface-50 hover:text-brand-600"
                        title="Regerar análise"
                    >
                        <RefreshCw size={18} />
                    </button>
                )}
            </div>

            {/* Content */}
            {loading ? (
                <div className="space-y-4 animate-pulse">
                    <div className="h-4 w-3/4 rounded bg-surface-100"></div>
                    <div className="h-4 w-full rounded bg-surface-100"></div>
                    <div className="h-4 w-5/6 rounded bg-surface-100"></div>
                </div>
            ) : (
                <div className="space-y-6 animate-fade-in">
                    <div className="prose prose-sm text-surface-600">
                        <p className="text-base leading-relaxed">{report?.summary}</p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {report?.insights.map((insight, idx) => (
                            <div
                                key={idx}
                                className="rounded-xl border border-surface-100 bg-surface-50/50 p-4 text-sm text-surface-700 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                            >
                                {insight}
                            </div>
                        ))}
                    </div>

                    {report?.status === 'mock' && (
                        <div className="mt-4 flex justify-center">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-100 px-3 py-1 text-[10px] font-medium text-surface-500">
                                🧪 Modo Simulação (Adicione sua API Key para ativar a IA Real)
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
