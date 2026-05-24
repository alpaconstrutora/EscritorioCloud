'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Document, DocumentCategory } from '@/lib/types'
import {
    FolderOpen,
    Upload,
    Search,
    FileText,
    Download,
    Eye,
    X,
    Loader2,
    Grid3X3,
    List,
} from 'lucide-react'
import { processDocumentForRAG } from '@/lib/actions/documents'

const CATEGORIES: { value: DocumentCategory | 'all'; label: string; icon: string }[] = [
    { value: 'all', label: 'Todos', icon: '📁' },
    { value: 'fiscal', label: 'Fiscal', icon: '🧾' },
    { value: 'contracts', label: 'Contratos', icon: '📄' },
    { value: 'receipts', label: 'Comprovantes', icon: '🧾' },
    { value: 'legal', label: 'Jurídico', icon: '⚖️' },
    { value: 'general', label: 'Geral', icon: '📋' },
]

export default function DocumentosPage() {
    const [docs, setDocs] = useState<Document[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState<DocumentCategory | 'all'>('all')
    const [showUpload, setShowUpload] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('general')
    const [uploadTitle, setUploadTitle] = useState('')
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
    const supabase = createClient()

    // State for Signed URLs
    const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})

    const fetchDocs = useCallback(async () => {
        let query = supabase
            .from('documents')
            .select('*')
            .order('created_at', { ascending: false })

        if (category !== 'all') {
            query = query.eq('category', category)
        }
        if (search) {
            query = query.ilike('title', `%${search}%`)
        }

        const { data } = await query
        const documents = data || []
        setDocs(documents)

        // Generate Signed URLs for all visible docs
        const urls: Record<string, string> = {}
        await Promise.all(documents.map(async (doc) => {
            // Check if file_url looks like a path (no http) or a full url
            // If it's a full URL (legacy public), keep it. If path, sign it.
            const isPath = !doc.file_url.startsWith('http')

            if (isPath) {
                const { data } = await supabase.storage
                    .from('documents')
                    .createSignedUrl(doc.file_url, 3600) // 1 hour validity
                if (data?.signedUrl) {
                    urls[doc.id] = data.signedUrl
                }
            } else {
                urls[doc.id] = doc.file_url
            }
        }))
        setSignedUrls(urls)
        setLoading(false)
    }, [category, search, supabase])

    useEffect(() => {
        fetchDocs()
    }, [fetchDocs])

    async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)

        try {
            // Get Current User & Company
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Usuário não autenticado')

            const { data: profile } = await supabase
                .from('user_profiles')
                .select('company_id')
                .eq('id', user.id)
                .single()

            if (!profile?.company_id) throw new Error('Perfil incompleto')

            // Upload to Supabase Storage
            // Path: company_id/timestamp-filename
            const filePath = `${profile.company_id}/${Date.now()}-${file.name}`

            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('documents')
                .upload(filePath, file)

            if (uploadError) throw uploadError

            // Insert into Database
            // STORE THE PATH (uploadData.path) NOT THE PUBLIC URL
            const { data: newDoc, error: dbError } = await supabase.from('documents').insert({
                company_id: profile.company_id,
                title: uploadTitle || file.name.replace(/\.[^/.]+$/, ''),
                category: uploadCategory,
                file_url: uploadData.path, // Storing Path for Private Access
                file_name: file.name,
                file_type: file.type,
                file_size: file.size,
                uploaded_by: user.id
            }).select().single()

            if (dbError) throw dbError

            if (newDoc) {
                // Trigger RAG processing in background
                // NOTE: RAG needs a valid URL. We'll generate a temp signed URL for it inside the action or pass a signed URL here.
                // For MVP simplicity server-side, we might need to update the action to handle paths.
                // For now, let's try passing a short-lived signed URL to the action.
                const { data: signed } = await supabase.storage.from('documents').createSignedUrl(uploadData.path, 300)
                if (signed?.signedUrl) {
                    processDocumentForRAG(newDoc.id, signed.signedUrl)
                }
            }

            setUploading(false)
            setShowUpload(false)
            setUploadTitle('')
            fetchDocs()
            alert('Documento enviado com sucesso!')

        } catch (error) {
            console.error('Upload error:', error)
            const message = error instanceof Error ? error.message : 'Erro desconhecido'
            alert(`Erro no upload: ${message}`)
            setUploading(false)
        }
    }

    function formatFileSize(bytes: number | null) {
        if (!bytes) return '-'
        if (bytes < 1024) return `${bytes} B`
        if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`
        return `${(bytes / 1048576).toFixed(1)} MB`
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {/* ... Header & Search ... */}

            {/* (Keep existing Header, Search, Category Chips code unchanged) */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-surface-900">Documentos</h2>
                    <p className="text-xs text-surface-400">Cofre empresarial</p>
                </div>
                <button
                    onClick={() => setShowUpload(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95"
                >
                    <Upload size={14} />
                    Upload
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                <input
                    type="text"
                    placeholder="Buscar documentos..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-surface-200 bg-white py-2.5 pl-9 pr-3 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
            </div>

            {/* Category Chips */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {CATEGORIES.map((cat) => (
                    <button
                        key={cat.value}
                        onClick={() => setCategory(cat.value)}
                        className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${category === cat.value
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'bg-white text-surface-600 shadow-sm hover:bg-surface-50'
                            }`}
                    >
                        <span>{cat.icon}</span>
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* View Toggle */}
            <div className="flex justify-end gap-1">
                <button
                    onClick={() => setViewMode('grid')}
                    className={`rounded-lg p-1.5 ${viewMode === 'grid' ? 'bg-brand-100 text-brand-600' : 'text-surface-400'}`}
                >
                    <Grid3X3 size={16} />
                </button>
                <button
                    onClick={() => setViewMode('list')}
                    className={`rounded-lg p-1.5 ${viewMode === 'list' ? 'bg-brand-100 text-brand-600' : 'text-surface-400'}`}
                >
                    <List size={16} />
                </button>
            </div>

            {/* Upload Modal (Same as before) */}
            {showUpload && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="w-full max-w-sm animate-scale-in rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-surface-900">Upload de Documento</h3>
                            <button onClick={() => setShowUpload(false)} className="text-surface-400 hover:text-surface-600">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-surface-600">Título</label>
                                <input
                                    type="text"
                                    value={uploadTitle}
                                    onChange={(e) => setUploadTitle(e.target.value)}
                                    placeholder="Nome do documento"
                                    className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-medium text-surface-600">Categoria</label>
                                <select
                                    value={uploadCategory}
                                    onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
                                    className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                                >
                                    {CATEGORIES.filter(c => c.value !== 'all').map((cat) => (
                                        <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
                                    ))}
                                </select>
                            </div>
                            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-surface-300 p-6 transition-all hover:border-brand-400 hover:bg-brand-50/50">
                                {uploading ? (
                                    <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                                ) : (
                                    <>
                                        <Upload className="h-6 w-6 text-surface-400" />
                                        <p className="text-xs text-surface-500">Selecionar arquivo</p>
                                    </>
                                )}
                                <input
                                    type="file"
                                    onChange={handleUpload}
                                    className="hidden"
                                    disabled={uploading}
                                />
                            </label>
                        </div>
                    </div>
                </div>
            )}

            {/* Document Grid/List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                </div>
            ) : docs.length === 0 ? (
                <div className="rounded-xl bg-white p-8 text-center shadow-sm">
                    <FolderOpen className="mx-auto mb-3 h-10 w-10 text-surface-300" />
                    <p className="text-sm font-medium text-surface-500">Nenhum documento</p>
                    <p className="text-xs text-surface-400">Faça upload para começar</p>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-2 gap-3">
                    {docs.map((doc) => (
                        <div
                            key={doc.id}
                            className="glass-card flex flex-col items-center p-4 transition-all hover:shadow-md"
                        >
                            <FileText className="mb-2 h-8 w-8 text-brand-500" />
                            <p className="text-xs font-medium text-surface-900 text-center truncate w-full">{doc.title}</p>
                            <p className="text-[10px] text-surface-400 mt-0.5">{formatFileSize(doc.file_size)}</p>

                            {/* Actions with Signed URLs */}
                            <div className="mt-2 flex gap-1">
                                {signedUrls[doc.id] && (
                                    <>
                                        <a
                                            href={signedUrls[doc.id]}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded-lg bg-surface-100 p-1.5 text-surface-500 hover:bg-surface-200"
                                            title="Visualizar"
                                        >
                                            <Eye size={12} />
                                        </a>
                                        <a
                                            href={signedUrls[doc.id]}
                                            download={doc.file_name}
                                            className="rounded-lg bg-surface-100 p-1.5 text-surface-500 hover:bg-surface-200"
                                            title="Baixar"
                                        >
                                            <Download size={12} />
                                        </a>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="space-y-2">
                    {docs.map((doc) => (
                        <div
                            key={doc.id}
                            className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"
                        >
                            <FileText className="h-8 w-8 shrink-0 text-brand-500" />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-surface-900 truncate">{doc.title}</p>
                                <p className="text-xs text-surface-400">
                                    {formatFileSize(doc.file_size)} · {new Date(doc.created_at).toLocaleDateString('pt-BR')}
                                </p>
                            </div>
                            <div className="flex gap-1">
                                {signedUrls[doc.id] && (
                                    <a
                                        href={signedUrls[doc.id]}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-lg p-2 text-surface-400 hover:text-brand-600"
                                    >
                                        <Eye size={16} />
                                    </a>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
