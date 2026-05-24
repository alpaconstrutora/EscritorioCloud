'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Home,
    Mail,
    FolderOpen,
    Sparkles,
    Settings,
    Search,
    ChevronLeft,
    ChevronRight,
    LogOut,
    CheckSquare,
    Shield,
    DollarSign,
    FileText,
    Package
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const navItems = [
    { href: '/', label: 'Dashboard', icon: Home },
    { href: '/correspondencias', label: 'Correios', icon: Mail, badge: 3 },
    { href: '/documentos', label: 'Documentos', icon: FolderOpen },
    { href: '/tarefas', label: 'Tarefas', icon: CheckSquare },
    { href: '/financeiro', label: 'Financeiro', icon: DollarSign },
    { href: '/nfe-contratos', label: 'NF-e & Contratos', icon: FileText },
    { href: '/assistente', label: 'Assistente IA', icon: Sparkles },
    { href: '/tts', label: 'Hub TTS', icon: Package },
]

interface SidebarProps {
    userName?: string
    userEmail?: string
    userRole?: string
}

export default function Sidebar({ userName = 'Usuário', userRole = 'member' }: SidebarProps) {
    const [collapsed, setCollapsed] = useState(false)
    const pathname = usePathname()
    const router = useRouter()
    const supabase = createClient()

    async function handleLogout() {
        await supabase.auth.signOut()
        router.push('/login')
        router.refresh()
    }

    const initials = userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <aside
            className={`fixed left-0 top-0 hidden h-screen flex-col border-r border-surface-100 bg-white shadow-xl transition-all duration-300 lg:flex ${collapsed ? 'w-20' : 'w-64'
                }`}
        >
            {/* MAC Traffic Lights & Logo */}
            <div className="flex h-16 items-center justify-between px-6">
                <div className="flex gap-1.5">
                    <div className="h-3 w-3 rounded-full bg-[#ff5f56]" />
                    <div className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
                    <div className="h-3 w-3 rounded-full bg-[#27c93f]" />
                </div>
                {!collapsed && (
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 shadow-lg shadow-brand-200" />
                        <span className="text-lg font-bold tracking-tight text-surface-900">Escritório</span>
                    </div>
                )}
            </div>

            {/* Search Bar */}
            <div className="px-4 py-4">
                <div className={`flex items-center gap-2 rounded-2xl bg-surface-50 px-3 py-2.5 transition-all ${collapsed ? 'justify-center' : 'w-full'
                    }`}>
                    <Search size={18} className="text-surface-400" />
                    {!collapsed && (
                        <input
                            type="text"
                            placeholder="Pesquisar..."
                            className="w-full bg-transparent text-sm outline-none placeholder:text-surface-400"
                        />
                    )}
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-1.5 px-3 py-2">
                {navItems.map((item) => {
                    const isActive = pathname === item.href
                    const Icon = item.icon

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`group relative flex items-center gap-3 rounded-2xl px-3 py-3 transition-all duration-300 ${isActive
                                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-500/25 ring-1 ring-white/20'
                                : 'text-surface-500 hover:bg-surface-50 hover:text-brand-600 hover:shadow-sm'
                                } ${collapsed ? 'justify-center' : ''}`}
                        >
                            <Icon size={20} className={isActive ? 'text-white' : 'transition-colors group-hover:text-brand-600'} />
                            {!collapsed && (
                                <span className="text-sm font-medium">{item.label}</span>
                            )}
                            {!collapsed && item.badge && !isActive && (
                                <span className="absolute right-3 rounded-full bg-error px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    {item.badge}
                                </span>
                            )}
                            {collapsed && isActive && (
                                <div className="absolute -left-3 h-6 w-1 rounded-r-full bg-white shadow-[0_0_8px_white]" />
                            )}
                            {collapsed && !isActive && (
                                <div className="pointer-events-none absolute left-14 hidden rounded-lg bg-surface-900 px-3 py-1.5 text-xs text-white group-hover:block">
                                    {item.label}
                                </div>
                            )}
                        </Link>
                    )
                })}

                {/* Admin Link (Developer Only) */}
                {userRole === 'developer' && (
                    <Link
                        href="/admin"
                        className={`group relative flex items-center gap-3 rounded-2xl px-3 py-3 transition-all ${pathname.startsWith('/admin')
                            ? 'bg-surface-900 text-white shadow-lg shadow-surface-400'
                            : 'text-surface-500 hover:bg-surface-50 hover:text-surface-900'
                            } ${collapsed ? 'justify-center' : ''}`}
                    >
                        <Shield size={20} className={pathname.startsWith('/admin') ? 'text-white' : 'transition-colors group-hover:text-surface-900'} />
                        {!collapsed && (
                            <span className="text-sm font-bold">Painel Admin</span>
                        )}
                        {collapsed && !pathname.startsWith('/admin') && (
                            <div className="pointer-events-none absolute left-14 hidden rounded-lg bg-surface-900 px-3 py-1.5 text-xs text-white group-hover:block">
                                Painel Admin
                            </div>
                        )}
                    </Link>
                )}
            </nav>

            {/* Settings & Collapse */}
            <div className="px-3 py-4">
                <Link
                    href="/configuracoes"
                    className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-surface-500 transition-all hover:bg-surface-50 hover:text-brand-600 ${pathname === '/configuracoes' ? 'bg-surface-50 text-brand-600' : ''
                        } ${collapsed ? 'justify-center' : ''}`}
                >
                    <Settings size={20} />
                    {!collapsed && <span className="text-sm font-medium">Configurações</span>}
                </Link>

                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="mt-2 flex w-full items-center justify-center rounded-2xl py-2 text-surface-300 transition-colors hover:bg-surface-50 hover:text-surface-600"
                >
                    {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                </button>
            </div>

            {/* User Info */}
            <div className="border-t border-surface-100 p-4">
                <div className={`flex items-center gap-3 rounded-2xl p-2 transition-all ${collapsed ? 'justify-center' : 'bg-surface-50/50'
                    }`}>
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 text-sm font-bold text-white shadow-md">
                        {initials}
                        <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-success" />
                    </div>
                    {!collapsed && (
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-surface-900">{userName || 'Usuário'}</p>
                            <p className="truncate text-[10px] text-surface-400 capitalize">
                                {userRole === 'developer' ? 'Escritório (Admin)' :
                                    userRole === 'owner' ? 'Dono da Empresa' : 'Cliente'}
                            </p>
                        </div>
                    )}
                    {!collapsed && (
                        <button
                            onClick={handleLogout}
                            className="text-surface-300 transition-colors hover:text-error"
                            title="Sair da conta"
                        >
                            <LogOut size={16} />
                        </button>
                    )}
                </div>
            </div>
        </aside>
    )
}
