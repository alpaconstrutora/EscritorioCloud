import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Users, UserPlus, Shield, User } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function TTSTeamPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const mockTeam = [
        { id: 1, name: 'Marcos Lojista', role: 'Proprietário', email: 'marcos@ecommerce.com', badge: 'Admin' },
        { id: 2, name: 'Contabilidade Beta', role: 'Contador', email: 'fiscal@contabilbeta.com', badge: 'Auditor' },
        { id: 3, name: 'Carlos M.', role: 'Operador de Galpão', email: 'carlos.estoque@hub.com', badge: 'Operador' },
    ]

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-surface-900">Portal Multi-ator</h1>
                    <p className="text-sm text-surface-500">
                        Gerencie acessos do seu contador e equipe operacional.
                    </p>
                </div>
                <button className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-primary-700">
                    <UserPlus className="mr-2 h-4 w-4" /> Convidar Membro
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {mockTeam.map((member) => (
                    <div key={member.id} className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs flex flex-col items-center text-center">
                        <div className="h-16 w-16 rounded-full bg-surface-100 flex items-center justify-center text-surface-500 mb-4">
                            {member.badge === 'Admin' ? <Shield className="h-8 w-8 text-primary-600" /> : <User className="h-8 w-8" />}
                        </div>
                        <h3 className="text-base font-semibold text-surface-900">{member.name}</h3>
                        <p className="text-sm text-surface-500">{member.email}</p>
                        
                        <div className="mt-4 inline-flex items-center rounded-full bg-surface-100 px-3 py-1 text-xs font-medium text-surface-800">
                            {member.role} ({member.badge})
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
