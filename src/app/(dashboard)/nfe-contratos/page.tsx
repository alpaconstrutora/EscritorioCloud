'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Document } from '@/lib/types'
import {
    FileText,
    Upload,
    Search,
    Download,
    Eye,
    X,
    Loader2,
    DollarSign,
} from 'lucide-react'

// Special subsets of categories for this page
const NF_TYPE = 'fiscal'
const CONTRACT_TYPE = 'contracts'

type FiscalMetadata = {
    amount?: number | null
    date?: string | null
    cnpj?: string | null
    type?: string
}

export default function NfeContratosPage() {
    const [docs, setDocs] = useState<Document[]>([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'nfe' | 'contracts'>('nfe')
    const [search, setSearch] = useState('')
    const [showUpload, setShowUpload] = useState(false)
    const [uploading, setUploading] = useState(false)

    // Form States
    const [uploadTitle, setUploadTitle] = useState('')
    const [amount, setAmount] = useState('')
    const [date, setDate] = useState('')
    const [cnpj, setCnpj] = useState('')

    const supabase = createClient()
    const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})

    const fetchDocs = useCallback(async () => {
        setLoading(true)
        const category = activeTab === 'nfe' ? NF_TYPE : CONTRACT_TYPE

        let query = supabase
            .from('documents')
            .select('*')
            .eq('category', category)
            .order('created_at', { ascending: false })

        if (search) {
            query = query.ilike('title', `%${search}%`)
        }

        const { data } = await query
        const documents = data || []
        setDocs(documents)

        // Generate Signed URLs
        const urls: Record<string, string> = {}
        await Promise.all(documents.map(async (doc) => {
            if (!doc.file_url.startsWith('http')) {
                const { data } = await supabase.storage
                    .from('documents')
                    .createSignedUrl(doc.file_url, 3600)
                if (data?.signedUrl) urls[doc.id] = data.signedUrl
            } else {
                urls[doc.id] = doc.file_url
            }
        }))
        setSignedUrls(urls)
        setLoading(false)
    }, [activeTab, search, supabase])

    useEffect(() => {
        fetchDocs()
    }, [fetchDocs])

    async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Unauthorized')

            const { data: profile } = await supabase.from('user_profiles').select('company_id').eq('id', user.id).single()
            if (!profile?.company_id) throw new Error('Profile incomplete')

            const filePath = `${profile.company_id}/fiscal/${Date.now()}-${file.name}`
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('documents')
                .upload(filePath, file)

            if (uploadError) throw uploadError

            // Save Metadata
            const metadata = {
                amount: amount ? parseFloat(amount.replace(',', '.')) : null,
                date: date || null,
                cnpj: cnpj || null,
                type: activeTab
            }

            const { error: dbError } = await supabase.from('documents').insert({
                company_id: profile.company_id,
                title: uploadTitle || file.name.replace(/\.[^/.]+$/, ''),
                category: activeTab === 'nfe' ? NF_TYPE : CONTRACT_TYPE,
                file_url: uploadData.path,
                file_name: file.name,
                file_type: file.type,
                file_size: file.size,
                uploaded_by: user.id,
                metadata
            })

            if (dbError) throw dbError

            setUploading(false)
            setShowUpload(false)
            resetForm()
            fetchDocs()
            alert('Documento enviado com sucesso!')
        } catch (error) {
            console.error(error)
            const message = error instanceof Error ? error.message : 'Erro desconhecido'
            alert(`Erro: ${message}`)
            setUploading(false)
        }
    }

    function resetForm() {
        setUploadTitle('')
        setAmount('')
        setDate('')
        setCnpj('')
    }

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-surface-900 to-surface-600 bg-clip-text text-transparent">
                        NF-e & Contratos
                    </h1>
                    <p className="text-sm text-surface-500">Gestão fiscal e jurídica inteligente</p>
                </div>
                <button
                    onClick={() => setShowUpload(true)}
                    className="flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-200 transition-all hover:bg-brand-700 active:scale-95"
                >
                    <Upload size={18} />
                    Novo {activeTab === 'nfe' ? 'NF-e' : 'Contrato'}
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 p-1 rounded-2xl bg-surface-100 max-w-fit">
                <button
                    onClick={() => setActiveTab('nfe')}
                    className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'nfe' ? 'bg-white text-brand-600 shadow-sm' : 'text-surface-500 hover:text-surface-700'
                        }`}
                >
                    <DollarSign size={16} />
                    Notas Fiscais
                </button>
                <button
                    onClick={() => setActiveTab('contracts')}
                    className={`flex items-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'contracts' ? 'bg-white text-brand-600 shadow-sm' : 'text-surface-500 hover:text-surface-700'
                        }`}
                >
                    <FileText size={16} />
                    Contratos
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" size={18} />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Buscar por título...`}
                    className="w-full rounded-2xl border-none bg-white py-3.5 pl-12 pr-4 text-sm shadow-sm ring-1 ring-surface-200 transition-all focus:ring-2 focus:ring-brand-500/20"
                />
            </div>

            {/* Content List */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-brand-500" size={32} />
                </div>
            ) : docs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-surface-300">
                    <div className="h-16 w-16 mb-4 rounded-full bg-surface-50 flex items-center justify-center text-surface-300">
                        {activeTab === 'nfe' ? <DollarSign size={32} /> : <FileText size={32} />}
                    </div>
                    <p className="text-surface-500 font-medium">Nenhum registro encontrado</p>
                    <p className="text-xs text-surface-400 mt-1">Comece fazendo o upload do primeiro documento</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {docs.map(doc => {
                        const meta = doc.metadata as FiscalMetadata | null
                        return (
                            <div key={doc.id} className="glass-card group p-5 flex flex-col hover:shadow-xl hover:shadow-brand-500/5 transition-all">
                                <div className="flex justify-between items-start mb-4">
                                    <div className={`p-2 rounded-xl ${activeTab === 'nfe' ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-50 text-brand-600'}`}>
                                        {activeTab === 'nfe' ? <DollarSign size={20} /> : <FileText size={20} />}
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {signedUrls[doc.id] && (
                                            <>
                                                <a href={signedUrls[doc.id]} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg bg-surface-50 text-surface-500 hover:text-brand-600 transition-colors">
                                                    <Eye size={16} />
                                                </a>
                                                <a href={signedUrls[doc.id]} download={doc.file_name} className="p-1.5 rounded-lg bg-surface-50 text-surface-500 hover:text-brand-600 transition-colors">
                                                    <Download size={16} />
                                                </a>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <h3 className="font-bold text-surface-900 truncate mb-1">{doc.title}</h3>

                                <div className="space-y-2 mt-auto pt-4">
                                    {meta?.amount && (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-surface-400">Valor</span>
                                            <span className="font-bold text-surface-700">R$ {meta.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                        </div>
                                    )}
                                    {meta?.date && (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-surface-400">{activeTab === 'nfe' ? 'Emissão' : 'Vencimento'}</span>
                                            <span className="font-medium text-surface-700">{new Date(meta.date).toLocaleDateString('pt-BR')}</span>
                                        </div>
                                    )}
                                    {meta?.cnpj && (
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-surface-400">CNPJ</span>
                                            <span className="font-medium text-surface-700">{meta.cnpj}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Upload Modal */}
            {showUpload && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/40 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md animate-scale-in rounded-3xl bg-white p-8 shadow-2xl">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-bold text-surface-900">
                                Novo {activeTab === 'nfe' ? 'NF-e' : 'Contrato'}
                            </h3>
                            <button onClick={() => { setShowUpload(false); resetForm(); }} className="p-2 rounded-xl text-surface-400 hover:bg-surface-100 hover:text-surface-600 transition-all">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-surface-600 uppercase tracking-wider">Arquivo</label>
                                <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-surface-200 bg-surface-50 p-6 transition-all hover:border-brand-400 hover:bg-brand-50/50">
                                    {uploading ? (
                                        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
                                    ) : (
                                        <>
                                            <div className="p-3 rounded-full bg-brand-100 text-brand-600">
                                                <Upload size={24} />
                                            </div>
                                            <p className="text-xs font-medium text-surface-500">Clique para selecionar ou arraste o PDF</p>
                                        </>
                                    )}
                                    <input type="file" onChange={handleUpload} className="hidden" disabled={uploading} accept=".pdf,.doc,.docx,.png,.jpg" />
                                </label>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-surface-600 uppercase tracking-wider">Título de Referência</label>
                                    <input
                                        type="text"
                                        value={uploadTitle}
                                        onChange={(e) => setUploadTitle(e.target.value)}
                                        placeholder="Ex: Nota Fiscal Alpa Jan/25"
                                        className="w-full rounded-xl border-none bg-surface-50 px-4 py-3 text-sm ring-1 ring-surface-200 transition-all focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-surface-600 uppercase tracking-wider">Valor (R$)</label>
                                        <input
                                            type="text"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0,00"
                                            className="w-full rounded-xl border-none bg-surface-50 px-4 py-3 text-sm ring-1 ring-surface-200 transition-all focus:ring-2 focus:ring-brand-500/20"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-surface-600 uppercase tracking-wider">Data</label>
                                        <input
                                            type="date"
                                            value={date}
                                            onChange={(e) => setDate(e.target.value)}
                                            className="w-full rounded-xl border-none bg-surface-50 px-4 py-3 text-sm ring-1 ring-surface-200 transition-all focus:ring-2 focus:ring-brand-500/20"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-surface-600 uppercase tracking-wider">CNPJ Emissor/Contratado</label>
                                    <input
                                        type="text"
                                        value={cnpj}
                                        onChange={(e) => setCnpj(e.target.value)}
                                        placeholder="00.000.000/0000-00"
                                        className="w-full rounded-xl border-none bg-surface-50 px-4 py-3 text-sm ring-1 ring-surface-200 transition-all focus:ring-2 focus:ring-brand-500/20"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
