import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { FileText, Upload, Clock, Plus, Filter, FileCheck } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function TTSDocumentsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const mockDocs = [
        { id: 1, type: 'AVCB', title: 'Auto de Vistoria do Corpo de Bombeiros', date: '2026-05-10', expiry: '2027-05-10', status: 'valid' },
        { id: 2, type: 'Contrato', title: 'Contrato de Operação Logística', date: '2026-01-15', expiry: '2026-12-31', status: 'valid' },
        { id: 3, type: 'Certidão', title: 'Certidão Negativa SEF/MG', date: '2026-04-20', expiry: '2026-05-20', status: 'warning' },
    ]

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-surface-900">Central Documental</h1>
                    <p className="text-sm text-surface-500">
                        Gestão de contratos e evidências regulatórias do hub.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button className="inline-flex items-center justify-center rounded-lg border border-surface-200 bg-white px-4 py-2 text-sm font-medium text-surface-700 shadow-xs hover:bg-surface-50">
                        <Filter className="mr-2 h-4 w-4" /> Filtros
                    </button>
                    <button className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-primary-700">
                        <Upload className="mr-2 h-4 w-4" /> Novo Documento
                    </button>
                </div>
            </div>

            {/* Lista de Documentos */}
            <div className="rounded-xl border border-surface-200 bg-white overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-surface-600">
                        <thead className="bg-surface-50 text-xs font-medium uppercase text-surface-500 border-b border-surface-200">
                            <tr>
                                <th className="px-6 py-4">Documento</th>
                                <th className="px-6 py-4">Tipo</th>
                                <th className="px-6 py-4">Upload</th>
                                <th className="px-6 py-4">Vencimento</th>
                                <th className="px-6 py-4">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-200">
                            {mockDocs.map((doc) => (
                                <tr key={doc.id} className="hover:bg-surface-50/50 transition-colors">
                                    <td className="px-6 py-4 font-medium text-surface-900 flex items-center gap-3">
                                        <div className={`p-2 rounded-lg ${doc.status === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-primary-100 text-primary-600'}`}>
                                            <FileCheck className="h-4 w-4" />
                                        </div>
                                        {doc.title}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center rounded-full bg-surface-100 px-2.5 py-0.5 text-xs font-medium text-surface-800">
                                            {doc.type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">{doc.date}</td>
                                    <td className="px-6 py-4">
                                        <div className={`flex items-center gap-1.5 ${doc.status === 'warning' ? 'text-amber-600 font-medium' : 'text-surface-600'}`}>
                                            {doc.status === 'warning' && <Clock className="h-4 w-4" />}
                                            {doc.expiry}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <button className="text-primary-600 hover:text-primary-800 font-medium text-sm">Visualizar</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
