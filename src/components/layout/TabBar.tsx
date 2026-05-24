'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Mail, FolderOpen, Bot } from 'lucide-react'

const tabs = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/correspondencias', label: 'Correios', icon: Mail },
    { href: '/documentos', label: 'Documentos', icon: FolderOpen },
    { href: '/assistente', label: 'IA', icon: Bot },
]

export default function TabBar() {
    const pathname = usePathname()

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-surface-200 bg-white/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-lg items-center justify-around pb-[env(safe-area-inset-bottom)]">
                {tabs.map((tab) => {
                    const isActive =
                        tab.href === '/'
                            ? pathname === '/'
                            : pathname.startsWith(tab.href)
                    const Icon = tab.icon

                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            className={`group flex flex-1 flex-col items-center gap-0.5 py-2.5 transition-all duration-200 ${isActive
                                    ? 'text-brand-600'
                                    : 'text-surface-400 hover:text-surface-600'
                                }`}
                        >
                            <div className="relative">
                                <Icon
                                    size={22}
                                    strokeWidth={isActive ? 2.2 : 1.8}
                                    className={`transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-105'
                                        }`}
                                />
                                {isActive && (
                                    <span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-500" />
                                )}
                            </div>
                            <span
                                className={`text-[10px] font-medium leading-none transition-all duration-200 ${isActive ? 'text-brand-600' : 'text-surface-400'
                                    }`}
                            >
                                {tab.label}
                            </span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
