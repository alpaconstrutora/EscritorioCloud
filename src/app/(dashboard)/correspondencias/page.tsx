'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Correspondence } from '@/lib/types'
import {
    Mail,
    Upload,
    Search,
    Archive,
    Forward,
    CheckCircle,
    AlertTriangle,
    X,
    Loader2,
} from 'lucide-react'
import Link from 'next/link'
import { notifyNewCorrespondence } from '@/lib/actions/correspondences'

const STATUS_CONFIG = {
    unread: { label: 'Não lida', icon: Mail, color: 'text-brand-600 bg-brand-100' },
    read: { label: 'Lida', icon: CheckCircle, color: 'text-surface-500 bg-surface-100' },
    archived: { label: 'Arquivada', icon: Archive, color: 'text-surface-400 bg-surface-100' },
    forwarded: { label: 'Encaminhada', icon: Forward, color: 'text-info bg-blue-50' },
    action_required: { label: 'Ação requerida', icon: AlertTriangle, color: 'text-accent-600 bg-accent-100' },
}

const CATEGORY_CONFIG = {
    general: { label: 'Geral', color: 'bg-surface-200 text-surface-700' },
    fiscal: { label: 'Fiscal', color: 'bg-brand-100 text-brand-700' },
    legal: { label: 'Jurídico', color: 'bg-accent-100 text-accent-700' },
    financial: { label: 'Financeiro', color: 'bg-blue-100 text-blue-700' },
    personal: { label: 'Pessoal', color: 'bg-emerald-100 text-emerald-700' },
}

type AssignableUser = {
    id: string
    full_name: string | null
    email: string | null
    company_id: string
    company?: { name: string | null }[] | null
}

export default function CorrespondenciasPage() {
    const [items, setItems] = useState<Correspondence[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState<string>('all')
    const [showUpload, setShowUpload] = useState(false)
    const [uploading, setUploading] = useState(false)
    const supabase = useMemo(() => createClient(), [])
    const fetchItemsRef = useRef<() => Promise<void>>(async () => undefined)

    const fetchItems = useCallback(async () => {
        let query = supabase
            .from('correspondences')
            .select('*')
            .order('received_at', { ascending: false })

        if (filter !== 'all') {
            query = query.eq('status', filter)
        }
        if (search) {
            query = query.or(`subject.ilike.%${search}%,sender.ilike.%${search}%`)
        }

        const { data } = await query
        setItems(data || [])
        setLoading(false)
    }, [filter, search, supabase])

    useEffect(() => {
        fetchItems()
    }, [fetchItems])

    useEffect(() => {
        fetchItemsRef.current = fetchItems
    }, [fetchItems])

    // Realtime subscription
    useEffect(() => {
        let channel: ReturnType<typeof supabase.channel> | null = null
        const timeoutId = window.setTimeout(() => {
            channel = supabase
                .channel('correspondences-changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'correspondences' }, () => {
                    fetchItemsRef.current()
                })
                .subscribe()
        }, 0)

        return () => {
            window.clearTimeout(timeoutId)
            if (channel) {
                supabase.removeChannel(channel)
            }
        }
    }, [supabase])

    const [availableUsers, setAvailableUsers] = useState<AssignableUser[]>([])
    const [targetUserId, setTargetUserId] = useState<string>('')
    const [currentUserRole, setCurrentUserRole] = useState<string>('')

    // Fetch available users if developer
    useEffect(() => {
        async function checkRoleAndFetchUsers() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: profile } = await supabase
                .from('user_profiles')
                .select('role')
                .eq('id', user.id)
                .single()

            if (profile?.role === 'developer') {
                setCurrentUserRole('developer')
                const { data: users } = await supabase
                    .from('user_profiles')
                    .select('id, full_name, email, company_id, company:companies(name)')
                    .neq('role', 'developer') // Don't assign to other devs

                setAvailableUsers(users || [])
            }
        }
        checkRoleAndFetchUsers()
    }, [supabase])

    async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        // If developer, require target user
        if (currentUserRole === 'developer' && !targetUserId) {
            alert('Por favor, selecione um usuário para atribuir a correspondência.')
            e.target.value = '' // Reset input
            return
        }

        setUploading(true)

        try {
            // Get Current User & Company
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Usuário não autenticado')

            let targetCompanyId = ''
            let assignedTo = null

            if (currentUserRole === 'developer') {
                const targetUser = availableUsers.find(u => u.id === targetUserId)
                if (!targetUser) throw new Error('Usuário destino inválido')
                targetCompanyId = targetUser.company_id
                assignedTo = targetUserId
            } else {
                const { data: profile } = await supabase
                    .from('user_profiles')
                    .select('company_id')
                    .eq('id', user.id)
                    .single()

                if (!profile?.company_id) throw new Error('Perfil incompleto')
                targetCompanyId = profile.company_id
                assignedTo = user.id // Self-assign or leave null? User said "disponibiliza para determinado usuário", implying explicit assignment. 
                // For now, if self-upload, assign to self to ensure visibility under strict RLS.
            }

            // Upload to Supabase Storage
            // Path: company_id/timestamp-filename
            const fileName = `${targetCompanyId}/${Date.now()}-${file.name}`
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('scans')
                .upload(fileName, file)

            if (uploadError) throw uploadError

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('scans')
                .getPublicUrl(uploadData.path)

            // Create correspondence record
            const { data: newCorr, error: dbError } = await supabase.from('correspondences').insert({
                company_id: targetCompanyId,
                assigned_to: assignedTo, // NEW FIELD
                subject: file.name.replace(/\.[^/.]+$/, ''),
                sender: currentUserRole === 'developer' ? 'Escritório Central' : 'Upload Manual',
                status: 'unread',
                category: 'general',
                file_url: publicUrl,
                file_name: file.name,
                file_size: file.size,
            }).select().single()

            if (dbError) throw dbError

            if (newCorr) {
                // Trigger email notification in background
                notifyNewCorrespondence(newCorr.id)
            }

            setUploading(false)
            setShowUpload(false)
            setTargetUserId('') // Reset selection
            fetchItems()
            alert('Scan enviado e atribuído com sucesso!')

        } catch (error) {
            console.error('Erro no upload:', error)
            const message = error instanceof Error ? error.message : 'Erro desconhecido'
            alert(`Erro ao enviar scan: ${message}`)
            setUploading(false)
        }
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-surface-900">Correspondências</h2>
                    <p className="text-xs text-surface-400">Inbox operacional</p>
                </div>
                <button
                    onClick={() => setShowUpload(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95"
                >
                    <Upload size={14} />
                    Scan
                </button>
            </div>

            {/* Search + Filter */}
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                    <input
                        type="text"
                        placeholder="Buscar..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-xl border border-surface-200 bg-white py-2.5 pl-9 pr-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                </div>
                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-xs text-surface-700 focus:border-brand-500 focus:outline-none"
                >
                    <option value="all">Todos</option>
                    <option value="unread">Não lidas</option>
                    <option value="action_required">Ação requerida</option>
                    <option value="read">Lidas</option>
                    <option value="archived">Arquivadas</option>
                </select>
            </div>

            {/* Upload Modal */}
            {showUpload && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="w-full max-w-sm animate-scale-in rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-surface-900">Upload de Scan</h3>
                            <button onClick={() => setShowUpload(false)} className="text-surface-400 hover:text-surface-600">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Company Assignment (Developer Only) */}
                        {currentUserRole === 'developer' && (
                            <div className="w-full mb-4">
                                <label className="block text-xs font-medium text-surface-700 mb-1">Atribuir para:</label>
                                <select
                                    value={targetUserId}
                                    onChange={(e) => setTargetUserId(e.target.value)}
                                    className="w-full rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm transition-all focus:border-brand-500 focus:outline-none"
                                >
                                    <option value="">Selecione um cliente...</option>
                                    {availableUsers.map(u => (
                                        <option key={u.id} value={u.id}>
                                            {u.full_name || u.email} ({u.company?.[0]?.name || 'Sem empresa'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Upload Area */}
                        <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-surface-200 p-8 transition-all hover:border-brand-400 hover:bg-brand-50/50">
                            {uploading ? (
                                <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
                            ) : (
                                <>
                                    <Upload className="h-8 w-8 text-surface-400" />
                                    <p className="text-sm font-medium text-surface-600">Arraste ou toque para enviar</p>
                                    <p className="text-xs text-surface-400">PDF, JPG, PNG até 10MB</p>
                                </>
                            )}
                            <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={handleUpload}
                                className="hidden"
                                disabled={uploading}
                            />
                        </label>
                    </div>
                </div>
            )}

            {/* List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl bg-white p-8 text-center shadow-sm">
                    <Mail className="mx-auto mb-3 h-10 w-10 text-surface-300" />
                    <p className="text-sm font-medium text-surface-500">Nenhuma correspondência</p>
                    <p className="text-xs text-surface-400">Faça upload de um scan para começar</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {items.map((item, index) => {
                        const statusConf = STATUS_CONFIG[item.status]
                        const catConf = CATEGORY_CONFIG[item.category]
                        const StatusIcon = statusConf.icon

                        return (
                            <Link
                                key={item.id}
                                href={`/correspondencias/${item.id}`}
                                className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm transition-all hover:shadow-md active:scale-[0.98]"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${statusConf.color}`}>
                                    <StatusIcon size={18} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className={`text-sm truncate ${item.status === 'unread' ? 'font-semibold text-surface-900' : 'text-surface-700'
                                            }`}>
                                            {item.subject || 'Sem assunto'}
                                        </p>
                                        <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium ${catConf.color}`}>
                                            {catConf.label}
                                        </span>
                                    </div>
                                    <p className="text-xs text-surface-400 truncate">
                                        {item.sender || 'Remetente desconhecido'} · {new Date(item.received_at).toLocaleDateString('pt-BR')}
                                    </p>
                                </div>
                                {item.status === 'unread' && (
                                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-500" />
                                )}
                            </Link>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
