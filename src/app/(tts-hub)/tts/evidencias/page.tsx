import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Camera, Search, Box, ArrowUpRight, ArrowDownRight, PackageCheck } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function TTSEvidencePage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const mockEvidences = [
        { id: 1, type: 'entrada', label: 'Entrada de Mercadoria', invoice: 'NFe 1540', time: '10:45 AM', operator: 'Carlos M.' },
        { id: 2, type: 'saida', label: 'Expedição Logística', invoice: 'NFe 1541-1545', time: '14:20 PM', operator: 'Ana T.' },
        { id: 3, type: 'estoque_segregado', label: 'Auditoria de Estoque', invoice: '-', time: 'Ontem', operator: 'Carlos M.' },
    ]

    return (
        <div className="space-y-6 max-w-2xl mx-auto">
            {/* Mobile-first Header */}
            <div className="text-center space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-surface-900">Motor de Evidências</h1>
                <p className="text-sm text-surface-500">Registro operacional fotográfico para conformidade.</p>
            </div>

            {/* Botão de Ação Rápida (Mobile Friendly) */}
            <div className="bg-primary-50 rounded-2xl p-6 border border-primary-100 flex flex-col items-center justify-center gap-4 shadow-sm">
                <button className="h-20 w-20 bg-primary-600 hover:bg-primary-700 text-white rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-105 active:scale-95">
                    <Camera className="h-8 w-8" />
                </button>
                <div className="text-center">
                    <h3 className="font-semibold text-primary-900">Nova Evidência</h3>
                    <p className="text-sm text-primary-700 mt-1">Capture canhotos, paletes ou expedição</p>
                </div>
            </div>

            {/* Listagem de Evidências Recentes */}
            <div className="pt-4 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-surface-900">Últimos Registros</h2>
                    <button className="text-sm text-primary-600 font-medium">Ver todos</button>
                </div>

                <div className="space-y-3">
                    {mockEvidences.map((item) => (
                        <div key={item.id} className="flex items-center gap-4 bg-white p-4 rounded-xl border border-surface-200 shadow-xs">
                            <div className={`p-3 rounded-full flex-shrink-0 ${
                                item.type === 'entrada' ? 'bg-emerald-100 text-emerald-600' :
                                item.type === 'saida' ? 'bg-blue-100 text-blue-600' :
                                'bg-purple-100 text-purple-600'
                            }`}>
                                {item.type === 'entrada' ? <ArrowDownRight className="h-5 w-5" /> :
                                 item.type === 'saida' ? <ArrowUpRight className="h-5 w-5" /> :
                                 <PackageCheck className="h-5 w-5" />}
                            </div>
                            
                            <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-semibold text-surface-900 truncate">{item.label}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs font-medium bg-surface-100 text-surface-600 px-2 py-0.5 rounded-md">
                                        {item.invoice}
                                    </span>
                                    <span className="text-xs text-surface-500">• {item.operator}</span>
                                </div>
                            </div>

                            <div className="text-right">
                                <span className="text-xs text-surface-400">{item.time}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
