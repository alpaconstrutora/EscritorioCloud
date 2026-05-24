'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import {
    Building2,
    LogOut,
    Shield,
    Bell,
    HelpCircle,
    ChevronRight,
    Loader2,
    Save,
} from 'lucide-react'

type CompanySettings = {
    email_notifications?: boolean
}

export default function ConfiguracoesPage() {
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [name, setName] = useState('')
    const [cnpj, setCnpj] = useState('')
    const [address, setAddress] = useState('')
    const [emailNotifications, setEmailNotifications] = useState(true)
    const [activeSection, setActiveSection] = useState<string | null>(null)
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null) // State for toast
    const [userEmail, setUserEmail] = useState('') // Store user email
    const router = useRouter()
    const supabase = createClient()

    const fetchCompany = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        setUserEmail(user.email || '') // Set user email

        const { data: profile } = await supabase
            .from('user_profiles')
            .select('company_id')
            .eq('id', user.id)
            .single()

        if (profile?.company_id) {
            const { data } = await supabase
                .from('companies')
                .select('name, cnpj, fiscal_address, settings')
                .eq('id', profile.company_id)
                .single()

            if (data) {
                setName(data.name)
                setCnpj(data.cnpj || '')
                setAddress(data.fiscal_address || '')
                const settings = data.settings as CompanySettings | null
                if (typeof settings?.email_notifications !== 'undefined') {
                    setEmailNotifications(settings.email_notifications)
                }
            }
        }
        setLoading(false)
    }, [supabase])

    useEffect(() => {
        const timeout = setTimeout(() => {
            void fetchCompany()
        }, 0)
        return () => clearTimeout(timeout)
    }, [fetchCompany])

    // Hide toast after 3 seconds
    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3000)
            return () => clearTimeout(timer)
        }
    }, [toast])

    async function handleSave() {
        setSaving(true)
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: profile } = await supabase
            .from('user_profiles')
            .select('company_id')
            .eq('id', user.id)
            .single()

        if (profile?.company_id) {
            const { error } = await supabase
                .from('companies')
                .update({
                    name,
                    cnpj: cnpj || null,
                    fiscal_address: address || null,
                    settings: { email_notifications: emailNotifications }
                })
                .eq('id', profile.company_id)

            if (error) {
                console.error('Error saving settings:', error)
                setToast({ message: `Erro: ${error.message}`, type: 'error' })
            } else {
                setToast({ message: 'Alterações salvas com sucesso', type: 'success' })
            }
        } else {
            console.error('No profile or company_id found')
            setToast({ message: 'Erro: Perfil de usuário incompleto.', type: 'error' })
        }
        setSaving(false)
    }

    async function handleResetPassword() {
        if (!userEmail) return
        const { error } = await supabase.auth.resetPasswordForEmail(userEmail, {
            redirectTo: `${window.location.origin}/auth/callback?next=/configuracoes`,
        })
        if (error) {
            setToast({ message: 'Erro ao enviar email', type: 'error' })
        } else {
            setToast({ message: 'Email de redefinição enviado!', type: 'success' })
        }
    }

    async function handleLogout() {
        setSaving(true) // Show loading state on button
        try {
            await supabase.auth.signOut()
            setToast({ message: 'Desconectado com sucesso', type: 'success' })
            router.push('/login')
            router.refresh()
        } catch (error) {
            console.error('Logout error:', error)
            setToast({ message: 'Erro ao sair', type: 'error' })
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
            </div>
        )
    }

    return (
        <div className="space-y-6 animate-fade-in relative">
            {/* Toast Notification */}
            {toast && (
                <div className={`absolute right-0 top-0 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg animate-slide-up ${toast.type === 'success' ? 'bg-success' : 'bg-error'
                    }`}>
                    {toast.message}
                </div>
            )}

            <div>
                <h2 className="text-lg font-bold text-surface-900">Configurações</h2>
                <p className="text-xs text-surface-400">Gerencie sua empresa</p>
            </div>

            {/* Company Profile */}
            <div className="glass-card p-4">
                <div className="flex items-center gap-2 mb-4">
                    <Building2 size={18} className="text-brand-600" />
                    <h3 className="text-sm font-semibold text-surface-900">Perfil da Empresa</h3>
                </div>
                <div className="space-y-3">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-surface-600">Nome</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium text-surface-600">CNPJ</label>
                        <input
                            type="text"
                            value={cnpj}
                            onChange={(e) => setCnpj(e.target.value)}
                            placeholder="00.000.000/0000-00"
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium text-surface-600">Endereço fiscal</label>
                        <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Endereço completo"
                            className="w-full rounded-xl border border-surface-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save size={14} />}
                        Salvar
                    </button>
                </div>
            </div>

            {/* Notificações */}
            <div className="glass-card p-4">
                <button
                    onClick={() => setActiveSection(activeSection === 'notifications' ? null : 'notifications')}
                    className="flex w-full items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <Bell size={18} className="text-brand-600" />
                        <div className="text-left">
                            <h3 className="text-sm font-semibold text-surface-900">Notificações</h3>
                            <p className="text-xs text-surface-400">Preferências de alerta</p>
                        </div>
                    </div>
                    <ChevronRight size={16} className={`text-surface-300 transition-transform ${activeSection === 'notifications' ? 'rotate-90' : ''}`} />
                </button>

                {activeSection === 'notifications' && (
                    <div className="mt-4 space-y-3 border-t border-surface-100 pt-3 animate-slide-up">
                        <div className="flex items-center justify-between">
                            <label className="text-sm text-surface-700">Receber emails de novas correspondências</label>
                            <button
                                onClick={() => setEmailNotifications(!emailNotifications)}
                                className={`relative h-6 w-11 rounded-full transition-colors ${emailNotifications ? 'bg-brand-600' : 'bg-surface-200'}`}
                            >
                                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${emailNotifications ? 'translate-x-5' : 'translate-x-0'}`} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Segurança */}
            <div className="glass-card p-4">
                <button
                    onClick={() => setActiveSection(activeSection === 'security' ? null : 'security')}
                    className="flex w-full items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <Shield size={18} className="text-brand-600" />
                        <div className="text-left">
                            <h3 className="text-sm font-semibold text-surface-900">Segurança</h3>
                            <p className="text-xs text-surface-400">Senha e autenticação</p>
                        </div>
                    </div>
                    <ChevronRight size={16} className={`text-surface-300 transition-transform ${activeSection === 'security' ? 'rotate-90' : ''}`} />
                </button>

                {activeSection === 'security' && (
                    <div className="mt-4 border-t border-surface-100 pt-3 animate-slide-up">
                        <button
                            onClick={handleResetPassword}
                            className="text-sm font-medium text-brand-600 hover:text-brand-700"
                        >
                            Enviar email de redefinição de senha
                        </button>
                    </div>
                )}
            </div>

            {/* Suporte */}
            <div className="glass-card p-4">
                <button
                    onClick={() => setActiveSection(activeSection === 'support' ? null : 'support')}
                    className="flex w-full items-center justify-between"
                >
                    <div className="flex items-center gap-2">
                        <HelpCircle size={18} className="text-brand-600" />
                        <div className="text-left">
                            <h3 className="text-sm font-semibold text-surface-900">Suporte</h3>
                            <p className="text-xs text-surface-400">FAQ e contato</p>
                        </div>
                    </div>
                    <ChevronRight size={16} className={`text-surface-300 transition-transform ${activeSection === 'support' ? 'rotate-90' : ''}`} />
                </button>

                {activeSection === 'support' && (
                    <div className="mt-4 border-t border-surface-100 pt-3 text-sm text-surface-600 animate-slide-up">
                        <p>Precisa de ajuda? Entre em contato:</p>
                        <p className="mt-1 font-medium text-surface-900">suporte@escritoriocloud.com.br</p>
                        <p className="mt-1 font-medium text-surface-900">WhatsApp: (11) 99999-9999</p>
                    </div>
                )}
            </div>

            {/* Logout */}
            <button
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-error/20 py-3 text-sm font-medium text-error transition-all hover:bg-error/5"
            >
                <LogOut size={16} />
                Sair da conta
            </button>
        </div>
    )
}
