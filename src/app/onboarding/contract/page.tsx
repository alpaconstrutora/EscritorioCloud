'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { FileSignature, ArrowRight, Loader2 } from 'lucide-react'

const CONTRACT_TEXT = `
CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE ENDEREÇO FISCAL E GESTÃO DE CORRESPONDÊNCIAS

Pelo presente instrumento particular, de um lado ESCRITÓRIO CLOUD LTDA, doravante denominada CONTRATADA, e de outro lado a empresa identificada no cadastro eletrônico, doravante denominada CONTRATANTE, celebram o presente contrato mediante as seguintes cláusulas:

CLÁUSULA PRIMEIRA - DO OBJETO
1.1. O objeto deste contrato é a cessão de direito de uso de endereço fiscal situado na sede da CONTRATADA para fins de registro nos órgãos públicos (Junta Comercial, Receita Federal, Prefeitura).
1.2. Inclui-se também a gestão, recebimento e digitalização de correspondências simples.

CLÁUSULA SEGUNDA - DAS OBRIGAÇÕES
2.1. A CONTRATANTE compromete-se a manter seus dados cadastrais atualizados e a não utilizar o endereço para fins ilícitos.
2.2. A CONTRATADA compromete-se a notificar o recebimento de correspondências em até 24h úteis.

CLÁUSULA TERCEIRA - DO PREÇO
3.1. Pela prestação dos serviços, a CONTRATANTE pagará o valor mensal correspondente ao plano escolhido no momento do cadastro.
3.2. O inadimplemento superior a 30 dias poderá acarretar na suspensão dos serviços e comunicação aos órgãos competentes.

CLÁUSULA QUARTA - DA VIGÊNCIA E RESCISÃO
4.1. O contrato tem prazo indeterminado, iniciando-se na data do aceite eletrônico.
4.2. Pode ser rescindido por qualquer das partes mediante aviso prévio de 30 dias.

CLÁUSULA QUINTA - DO ACEITE ELETRÔNICO
5.1. O aceite eletrônico deste contrato via plataforma web possui plena validade jurídica e substitui a assinatura física, conforme Medida Provisória nº 2.200-2/2001.

São Paulo, ${new Date().toLocaleDateString('pt-BR')}.
`

export default function OnboardingContractPage() {
    const [accepted, setAccepted] = useState(false)
    const [loading, setLoading] = useState(false)
    const router = useRouter()
    const supabase = createClient()

    async function handleSign() {
        setLoading(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Sessão expirada')

            const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
            if (!profile?.company_id) throw new Error('Empresa não encontrada')

            // Update terms acceptance
            await supabase
                .from('companies')
                .update({
                    terms_accepted_at: new Date().toISOString(),
                    onboarding_step: 'payment'
                })
                .eq('id', profile.company_id)

            router.push('/onboarding/checkout')
        } catch (err) {
            console.error(err)
            alert('Erro ao assinar contrato. Tente novamente.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                    <FileSignature size={24} />
                </div>
                <h1 className="text-2xl font-bold text-surface-900">Assinatura Digital</h1>
                <p className="mt-2 text-sm text-surface-500">
                    Leia e aceite os termos para formalizar a contratação.
                </p>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-xl border border-surface-200">
                <div className="mb-6 h-64 overflow-y-auto rounded-xl border border-surface-100 bg-surface-50 p-4 text-xs leading-relaxed text-surface-600 shadow-inner">
                    <pre className="whitespace-pre-wrap font-sans">{CONTRACT_TEXT}</pre>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-brand-50/50 p-4">
                    <input
                        type="checkbox"
                        id="terms"
                        checked={accepted}
                        onChange={(e) => setAccepted(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-brand-300 text-brand-600 focus:ring-brand-500"
                    />
                    <label htmlFor="terms" className="text-sm text-surface-700 cursor-pointer select-none">
                        Declaro que li e concordo com os termos do <strong>Contrato de Prestação de Serviços</strong> e autorizo o uso do endereço fiscal conforme as cláusulas acima.
                    </label>
                </div>

                <div className="pt-6">
                    <button
                        onClick={handleSign}
                        disabled={!accepted || loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Assinar Digitalmente e Ir para Pagamento'}
                        {!loading && <ArrowRight size={16} />}
                    </button>
                    <p className="mt-4 text-center text-[10px] text-surface-400">
                        IP Registrado: {typeof window !== 'undefined' ? '192.168.x.x (Simulado)' : ''} • Carimbo de Tempo: {new Date().toLocaleString()}
                    </p>
                </div>
            </div>
        </div>
    )
}
