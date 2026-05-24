import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle, XCircle, FileText, Download, Building2, MapPin, Mail, AlertTriangle } from 'lucide-react'
import { revalidatePath } from 'next/cache'
import { DeleteRegistrationButton } from '@/components/admin/DeleteRegistrationButton'

async function requireDeveloper() {
    const sb = await createClient()
    const { data: { user } } = await sb.auth.getUser()

    if (!user) {
        return { error: 'Sessao expirada' as const }
    }

    const { data: profile } = await sb
        .from('user_profiles')
        .select('role, company_id')
        .eq('id', user.id)
        .single()

    if (profile?.role !== 'developer') {
        return { error: 'Apenas desenvolvedores podem executar esta acao' as const }
    }

    return { sb, user, profile }
}

export default async function AdminCompanyReviewPage({ params }: { params: Promise<{ id: string }> }) {
    const supabase = await createClient()
    const { id } = await params

    // Auth Check
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: currentUserProfile } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (currentUserProfile?.role !== 'developer') redirect('/')

    // Fetch Company Details
    // DEBUG: Adding error logging to see why it fails
    const { data: company, error: companyError } = await supabase
        .from('companies')
        .select('*')
        .eq('id', id)
        .single()

    if (companyError || !company) {
        console.error('Error fetching company:', companyError)
        return (
            <div className="flex h-64 flex-col items-center justify-center text-center">
                <AlertTriangle className="mb-4 h-12 w-12 text-warning-500" />
                <h2 className="text-xl font-bold text-surface-900">Empresa não encontrada</h2>
                <p className="mt-2 text-sm text-surface-500">
                    Não foi possível carregar os dados da empresa. <br />
                    ID: {id} <br />
                    Erro: {companyError?.message || 'Nenhum dado retornado'}
                </p>
                <Link href="/admin" className="mt-6 rounded-xl bg-surface-900 px-6 py-2.5 text-sm font-bold text-white">
                    Voltar para Lista
                </Link>
            </div>
        )
    }

    // Fetch Owner Details
    const { data: owner } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('company_id', id)
        .eq('role', 'owner')
        .single()

    // Fetch Documents from Storage & Generate Signed URLs
    // Using try-catch to prevent page crash if storage fails
    interface FileObject {
        name: string
        id: string | null
        updated_at: string
        created_at: string
        last_accessed_at: string
        metadata: { size?: number } | null
        signedUrl?: string | null
    }

    let files: FileObject[] = []
    try {
        const { data: rawFiles } = await supabase.storage
            .from('documents')
            .list(`${id}/legal`)

        if (rawFiles) {
            files = await Promise.all(rawFiles.map(async (file) => {
                const { data } = await supabase.storage
                    .from('documents')
                    .createSignedUrl(`${id}/legal/${file.name}`, 3600)
                return {
                    ...file,
                    signedUrl: data?.signedUrl
                }
            }))
        }
    } catch (err) {
        console.error('Error fetching documents:', err)
    }

    // Server Action for Approval
    async function approveCompany() {
        'use server'
        const developer = await requireDeveloper()
        if ('error' in developer) redirect('/')

        const { sb, profile: adminProfile } = developer
        if (!adminProfile?.company_id) return

        // 2. Get Target Company Info
        const { data: targetCompany } = await sb.from('companies').select('name, plan_id').eq('id', id).single()
        if (!targetCompany) return

        // 3. Update Status
        await sb.from('companies').update({ status: 'active' }).eq('id', id)

        // 4. Create Finance Transaction (Revenue)
        const priceMap: Record<string, number> = {
            'basic': 89.90,
            'premium': 149.90
        }
        const amount = priceMap[targetCompany.plan_id || 'basic'] || 89.90
        const planName = targetCompany.plan_id === 'premium' ? 'Premium' : 'Básico'

        await sb.from('finance_transactions').insert({
            company_id: adminProfile.company_id,
            description: `Adesão Plano ${planName} - ${targetCompany.name}`,
            amount: amount,
            type: 'income',
            status: 'paid',
            due_date: new Date().toISOString().split('T')[0],
            paid_at: new Date().toISOString().split('T')[0],
            notes: 'Gerado automaticamente na aprovação do cadastro.'
        })

        revalidatePath('/admin')
        revalidatePath('/financeiro')
        redirect('/admin')
    }

    // Server Action for Rejection (Suspension)
    async function rejectCompany() {
        'use server'
        const developer = await requireDeveloper()
        if ('error' in developer) redirect('/')

        const { sb } = developer
        await sb.from('companies').update({ status: 'suspended' }).eq('id', id)
        revalidatePath('/admin')
        redirect('/admin')
    }

    // Server Action for Deletion
    async function deleteRegistration() {
        'use server'
        const sb = await createClient()

        try {
            const developer = await requireDeveloper()
            if ('error' in developer) return { error: developer.error }

            // 1. Auth & Role Check
            const { data: { user } } = await sb.auth.getUser()
            if (!user) return { error: 'Sessão expirada' }

            const { data: profile } = await sb.from('user_profiles').select('role').eq('id', user.id).single()
            if (profile?.role !== 'developer') return { error: 'Apenas desenvolvedores podem excluir' }

            // 1b. Safeguard: Don't delete the office itself
            const { data: companyBeingDeleted } = await sb.from('companies').select('name').eq('id', id).single()
            if (companyBeingDeleted?.name === 'Escritório Central') {
                return { error: 'Segurança: Você não pode excluir a própria empresa do escritório/desenvolvedor.' }
            }

            // 2. Get any profile ID linked to the company (to delete from Auth)
            // Start by looking for owner, but fall back to any linked profile
            const { data: ownerFound } = await sb.from('user_profiles')
                .select('id')
                .eq('company_id', id)
                .order('created_at', { ascending: true })
                .limit(1)
                .maybeSingle()

            // 3. Call the deletion function
            // We pass null for user_id if we didn't find any profile, 
            // the SQL function should handle this to at least delete the company.
            const { error: rpcError } = await sb.rpc('delete_registration_admin', {
                target_company_id: id,
                target_user_id: ownerFound?.id || null
            })

            if (rpcError) {
                console.error('Error deleting registration:', rpcError)
                return { error: rpcError.message }
            }

        } catch (err) {
            console.error('Unexpected error:', err)
            return { error: err instanceof Error ? err.message : 'Erro inesperado' }
        }

        revalidatePath('/admin')
        redirect('/admin')
    }

    return (
        <div className="mx-auto max-w-4xl space-y-8 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Link href="/admin" className="rounded-xl bg-white p-2 text-surface-500 shadow-sm border border-surface-200 hover:text-brand-600">
                    <ArrowLeft size={20} />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-surface-900">Revisão de Cadastro</h1>
                    <p className="text-sm text-surface-500">Analise os dados e documentos antes de aprovar.</p>
                </div>
                <div className="ml-auto">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold capitalize ${company.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                        company.status === 'suspended' ? 'bg-red-100 text-red-800' :
                            'bg-amber-100 text-amber-800'
                        }`}>
                        {company.status.replace('_', ' ')}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Left Column: Details */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Company Info */}
                    <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2 text-surface-900">
                            <Building2 className="text-brand-500" />
                            <h2 className="text-lg font-bold">Dados da Empresa</h2>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="text-xs text-surface-500">Razão Social</label>
                                <p className="font-medium text-surface-900">{company.name}</p>
                            </div>
                            <div>
                                <label className="text-xs text-surface-500">CNPJ</label>
                                <p className="font-medium text-surface-900">{company.cnpj || 'Não informado'}</p>
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-xs text-surface-500">Endereço Fiscal</label>
                                <div className="flex items-start gap-2">
                                    <MapPin size={16} className="mt-0.5 text-surface-400" />
                                    <p className="text-sm text-surface-900">{company.fiscal_address || 'Endereço não cadastrado'}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Owner Info */}
                    <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2 text-surface-900">
                            <Mail className="text-accent-500" />
                            <h2 className="text-lg font-bold">Dados do Responsável</h2>
                        </div>
                        {owner ? (
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="text-xs text-surface-500">Nome Completo</label>
                                    <p className="font-medium text-surface-900">{owner.full_name}</p>
                                </div>
                                <div>
                                    <label className="text-xs text-surface-500">Email</label>
                                    <p className="font-medium text-surface-900">{owner.email}</p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-surface-500">Responsável não encontrado.</p>
                        )}
                    </div>
                </div>

                {/* Right Column: Actions & Docs */}
                <div className="space-y-6">
                    {/* Actions Card */}
                    <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                        <h3 className="mb-4 font-bold text-surface-900">Ações</h3>
                        <div className="space-y-3">
                            <form action={approveCompany}>
                                <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-200 transition-transform hover:bg-emerald-700 active:scale-95">
                                    <CheckCircle size={18} />
                                    Aprovar Cadastro
                                </button>
                            </form>
                            <form action={rejectCompany}>
                                <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-surface-100 py-3 text-sm font-bold text-red-600 shadow-sm border border-surface-200 transition-colors hover:bg-red-50 hover:border-red-200">
                                    <XCircle size={18} />
                                    Rejeitar / Suspender
                                </button>
                            </form>

                            <DeleteRegistrationButton onDelete={deleteRegistration} />
                        </div>
                    </div>

                    {/* Documents List */}
                    <div className="rounded-2xl border border-surface-200 bg-white p-6 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="font-bold text-surface-900">Documentos ({files?.length || 0})</h3>
                            <span className="text-[10px] text-surface-400">Links válidos por 1h</span>
                        </div>
                        <div className="space-y-2">
                            {files && files.length > 0 ? (
                                files.map((file) => (
                                    <div key={file.id} className="flex items-center justify-between rounded-lg border border-surface-100 bg-surface-50 p-3 transition-colors hover:bg-surface-100">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm text-brand-600">
                                                <FileText size={16} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-surface-700" title={file.name}>
                                                    {file.name}
                                                </p>
                                                <p className="text-[10px] text-surface-400">
                                                    {((file.metadata?.size ?? 0) / 1024).toFixed(0)} KB • {new Date(file.created_at).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                        {file.signedUrl ? (
                                            <a
                                                href={file.signedUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-400 hover:bg-brand-50 hover:text-brand-600"
                                                title="Baixar Arquivo"
                                            >
                                                <Download size={16} />
                                            </a>
                                        ) : (
                                            <span className="text-[10px] text-error">Erro URL</span>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="py-4 text-center">
                                    <p className="text-xs text-surface-500">Nenhum documento encontrado.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
