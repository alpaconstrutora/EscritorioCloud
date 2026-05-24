import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Activity, AlertTriangle, FileText, CheckCircle2 } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function TTSDashboardPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    // This would ideally come from the database
    const mockData = {
        interstatePercentage: 45.2,
        docsExpiring: 1,
        evidencesLast7Days: 12,
        status: 'compliant' // 'compliant', 'warning', 'danger'
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-surface-900">Compliance TTS</h1>
                    <p className="text-sm text-surface-500">
                        Hub Logístico & Fiscal para E-commerce
                    </p>
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* KPI 1: Percentual Interestadual */}
                <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-surface-500">Venda Interestadual</h3>
                        <Activity className="h-5 w-5 text-primary-600" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-surface-900">{mockData.interstatePercentage}%</span>
                        <span className="text-sm text-emerald-600 font-medium">No alvo</span>
                    </div>
                    <div className="mt-4 h-2 w-full bg-surface-100 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-primary-500 rounded-full" 
                            style={{ width: `${mockData.interstatePercentage}%` }}
                        />
                    </div>
                    <p className="mt-2 text-xs text-surface-400">Mínimo exigido: 30%</p>
                </div>

                {/* KPI 2: Documentos */}
                <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-surface-500">Documentos Fiscais</h3>
                        <FileText className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-surface-900">{mockData.docsExpiring}</span>
                        <span className="text-sm text-amber-600 font-medium">A vencer</span>
                    </div>
                    <p className="mt-4 text-sm text-surface-600">
                        O AVCB expira em 15 dias.
                    </p>
                </div>

                {/* KPI 3: Evidências */}
                <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-xs">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-surface-500">Trilha Operacional</h3>
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-surface-900">{mockData.evidencesLast7Days}</span>
                        <span className="text-sm text-surface-500 font-medium">registros (7d)</span>
                    </div>
                    <p className="mt-4 text-sm text-surface-600">
                        Operação segregada consistente.
                    </p>
                </div>
            </div>

            {/* Alertas */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                    <div>
                        <h3 className="text-sm font-semibold text-amber-800">Atenção Necessária</h3>
                        <div className="mt-1 text-sm text-amber-700">
                            <ul className="list-disc pl-4 space-y-1">
                                <li>Atualize o AVCB do galpão antes do dia 15.</li>
                                <li>O percentual interestadual está próximo do limite aceitável de tolerância (margem de segurança sugerida: 40%).</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
