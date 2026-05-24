'use server'

import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'

interface AiReportResponse {
    summary: string
    insights: string[]
    status: 'real' | 'mock'
}

export async function generateMonthlyReport(month: number, year: number): Promise<AiReportResponse> {
    const supabase = await createClient()

    // 1. Fetch Data
    const startDate = new Date(year, month - 1, 1).toISOString()
    const endDate = new Date(year, month, 0).toISOString()

    const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate)

    if (!transactions || transactions.length === 0) {
        return {
            summary: 'Não há dados suficientes neste mês para gerar uma análise.',
            insights: [],
            status: 'mock'
        }
    }

    // Calculate basic stats for context
    const income = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0)
    const expense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0)
    const balance = income - expense
    const topExpense = transactions
        .filter(t => t.type === 'expense')
        .sort((a, b) => Number(b.amount) - Number(a.amount))[0]

    // 2. Check for OpenAI Key
    const apiKey = process.env.OPENAI_API_KEY

    if (!apiKey || apiKey === 'your-openai-api-key') {
        // --- MOCK MODE ---
        await new Promise(resolve => setTimeout(resolve, 2000)) // Simulate thinking

        return {
            status: 'mock',
            summary: `Com base nos dados de ${month}/${year}, sua empresa teve um movimento total de ${income.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} em receitas. O saldo final foi de ${balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`,
            insights: [
                balance > 0
                    ? "✅ **Saúde Financeira**: Seu fluxo de caixa está positivo. Ótimo momento para criar uma reserva de emergência."
                    : "⚠️ **Atenção ao Caixa**: As despesas superaram as receitas. Revise custos fixos.",
                topExpense
                    ? `💰 **Maior Gasto**: Sua maior despesa única foi "${topExpense.description}" (${Number(topExpense.amount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}).`
                    : "🔍 **Gastos**: Não houve despesas significativas detectadas.",
                "📈 **Dica**: Tente categorizar 100% das transações para uma análise mais precisa no próximo mês."
            ]
        }
    }

    // --- REAL MODE (Future Proof) ---
    try {
        const openai = new OpenAI({ apiKey })

        const prompt = `
            Atue como um CFO experiente. Analise os seguintes dados financeiros de uma pequena empresa para o mês ${month}/${year}:
            - Receita Total: ${income}
            - Despesa Total: ${expense}
            - Saldo: ${balance}
            - Transações: ${JSON.stringify(transactions.map(t => ({ d: t.description, v: t.amount, t: t.type, c: t.category })))}

            Gere um JSON com:
            1. "summary": Um parágrafo executivo resumindo o mês (tom profissional mas acessível).
            2. "insights": Um array de 3 strings com bullet points (use emojis) sobre anomalias, tendências ou dicas de economia.
        `

        const completion = await openai.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            model: "gpt-4o-mini",
            response_format: { type: "json_object" },
        })

        const result = JSON.parse(completion.choices[0].message.content || '{}')

        return {
            status: 'real',
            summary: result.summary || "Análise concluída.",
            insights: result.insights || []
        }

    } catch (error) {
        console.error('OpenAI Error:', error)
        return {
            summary: 'Erro ao conectar com a inteligência artificial. Tente novamente mais tarde.',
            insights: [],
            status: 'mock'
        }
    }
}
