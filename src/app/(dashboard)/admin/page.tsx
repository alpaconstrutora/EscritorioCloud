import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Shield, CheckCircle, Clock, Building2, ExternalLink, XCircle } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) redirect('/login')

    // Verify role (Security Check)
    const { data: currentUserProfile } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (currentUserProfile?.role !== 'developer') {
        return (
            <div className="flex h-[80vh] flex-col items-center justify-center text-center">
                <Shield className="mb-4 h-16 w-16 text-surface-300" />
                <h1 className="text-2xl font-bold text-surface-900">Acesso Restrito</h1>
                <p className="mt-2 text-surface-500">Esta área é exclusiva para administradores da plataforma.</p>
                <Link href="/" className="mt-6 rounded-xl bg-surface-900 px-6 py-3 text-sm font-bold text-white shadow-lg transition-transform active:scale-95">
                    Voltar ao Dashboard
                </Link>
            </div>
        )
    }

    // Fetch Stats
    const { count: totalCompanies } = await supabase.from('companies').select('*', { count: 'exact', head: true })
    const { count: pendingCompanies } = await supabase.from('companies').select('*', { count: 'exact', head: true }).in('status', ['pending_approval', 'pending_docs'])
    const { count: activeCompanies } = await supabase.from('companies').select('*', { count: 'exact', head: true }).eq('status', 'active')
    const { count: suspendedCompanies } = await supabase.from('companies').select('*', { count: 'exact', head: true }).eq('status', 'suspended')

    // Fetch Pending Companies for Review
    const { data: pendingList } = await supabase
        .from('companies')
        .select('*')
        .in('status', ['pending_approval', 'pending_docs'])
        .order('created_at', { ascending: false })

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-surface-900">Painel do Super Admin</h1>
                <p className="text-sm text-surface-500">Gestão global da plataforma e aprovações.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-surface-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                            <Building2 size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-surface-500">Total de Empresas</p>
                            <p className="text-2xl font-bold text-surface-900">{totalCompanies || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-warning-200 bg-warning-50 p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-warning-600">
                            <Clock size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-warning-800">Pendentes Aprovação</p>
                            <p className="text-2xl font-bold text-warning-900">{pendingCompanies || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-success-200 bg-success-50 p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-success">
                            <CheckCircle size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-success-800">Empresas Ativas</p>
                            <p className="text-2xl font-bold text-success-900">{activeCompanies || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-error-200 bg-error-50 p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-error">
                            <XCircle size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-error-800">Rejeitadas / Suspensas</p>
                            <p className="text-2xl font-bold text-error-900">{suspendedCompanies || 0}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pending Approvals List */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-surface-800">Aguardando Análise</h2>
                </div>

                {pendingList && pendingList.length > 0 ? (
                    <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-surface-50 text-xs uppercase text-surface-500">
                                    <tr>
                                        <th className="px-6 py-4 font-semibold">Empresa</th>
                                        <th className="px-6 py-4 font-semibold">CNPJ</th>
                                        <th className="px-6 py-4 font-semibold">Plano</th>
                                        <th className="px-6 py-4 font-semibold">Status</th>
                                        <th className="px-6 py-4 font-semibold">Ação</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-surface-100">
                                    {pendingList.map((company) => (
                                        <tr key={company.id} className="hover:bg-surface-50/50">
                                            <td className="px-6 py-4 font-medium text-surface-900">
                                                {company.name}
                                                <div className="text-xs text-surface-400 font-normal">ID: {company.id.slice(0, 8)}...</div>
                                            </td>
                                            <td className="px-6 py-4 text-surface-600">{company.cnpj || '-'}</td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center rounded-full bg-surface-100 px-2.5 py-0.5 text-xs font-medium text-surface-700 capitalize">
                                                    {company.plan_id}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-100 px-2.5 py-0.5 text-xs font-medium text-warning-800">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-warning-500"></span>
                                                    Análise
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <Link
                                                    href={`/admin/companies/${company.id}`}
                                                    className="inline-flex items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 py-1.5 text-xs font-bold text-surface-700 hover:bg-surface-50 hover:text-brand-600"
                                                >
                                                    Revisar
                                                    <ExternalLink size={14} />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-xl border border-dashed border-surface-200 bg-surface-50 p-8 text-center">
                        <CheckCircle className="mx-auto mb-3 h-10 w-10 text-surface-300" />
                        <h3 className="text-sm font-bold text-surface-900">Tudo limpo!</h3>
                        <p className="text-xs text-surface-500">Não há empresas aguardando aprovação no momento.</p>
                    </div>
                )}
            </section>

            {/* All Companies List (For Verification) */}
            <section className="space-y-4 pt-8 border-t border-surface-200">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-surface-800">Todas as Empresas</h2>
                </div>

                <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-surface-50 text-xs uppercase text-surface-500">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Empresa</th>
                                    <th className="px-6 py-4 font-semibold">Status</th>
                                    <th className="px-6 py-4 font-semibold">Criada em</th>
                                    <th className="px-6 py-4 font-semibold">Ação</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {(await supabase.from('companies').select('*').order('created_at', { ascending: false })).data?.map((company) => (
                                    <tr key={company.id} className="hover:bg-surface-50/50">
                                        <td className="px-6 py-4 font-medium text-surface-900">
                                            {company.name}
                                            <div className="text-xs text-surface-400 font-normal">ID: {company.id.slice(0, 8)}...</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${company.status === 'active' ? 'bg-success-100 text-success-800' :
                                                company.status === 'suspended' ? 'bg-error-100 text-error-800' :
                                                    'bg-warning-100 text-warning-800'
                                                }`}>
                                                <span className={`h-1.5 w-1.5 rounded-full ${company.status === 'active' ? 'bg-success-500' :
                                                    company.status === 'suspended' ? 'bg-error-500' :
                                                        'bg-warning-500'
                                                    }`}></span>
                                                {company.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-surface-600">
                                            {new Date(company.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <Link
                                                href={`/admin/companies/${company.id}`}
                                                className="inline-flex items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 py-1.5 text-xs font-bold text-surface-700 hover:bg-surface-50 hover:text-brand-600"
                                            >
                                                Detalhes
                                                <ExternalLink size={14} />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </div>
    )
}
