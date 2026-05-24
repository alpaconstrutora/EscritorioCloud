'use client'

import { Bell, Menu } from 'lucide-react'
import { useState } from 'react'

interface HeaderProps {
    title?: string
    userName?: string
    userRole?: string
}

export default function Header({
    title = 'Escritório Cloud',
    userName = 'Usuário',
    userRole = 'member'
}: HeaderProps) {
    const [showNotifications, setShowNotifications] = useState(false)

    const initials = userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    return (
        <header className="sticky top-0 z-40 border-b border-surface-100 bg-white/80 backdrop-blur-xl">
            <div className="flex items-center justify-between px-4 py-3">
                {/* Left: Avatar + Greeting */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-600 text-xs font-bold text-white shadow-sm">
                        {initials}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-xs text-surface-400">Olá, {userName.split(' ')[0]}!</p>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${userRole === 'developer' ? 'bg-error-50 text-error' : 'bg-brand-50 text-brand-600'
                                }`}>
                                {userRole === 'developer' ? 'Escritório (Admin)' :
                                    userRole === 'owner' ? 'Dono da Empresa' : 'Cliente'}
                            </span>
                        </div>
                        <h1 className="text-sm font-semibold text-surface-800">{title}</h1>
                    </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowNotifications(!showNotifications)}
                        className="relative rounded-xl p-2 text-surface-500 transition-colors hover:bg-surface-100 hover:text-surface-700"
                        aria-label="Notificações"
                    >
                        <Bell size={20} />
                        {/* Notification dot */}
                        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-error" style={{ animation: 'pulse-dot 2s infinite' }} />
                    </button>
                    <button
                        className="rounded-xl p-2 text-surface-500 transition-colors hover:bg-surface-100 hover:text-surface-700"
                        aria-label="Menu"
                    >
                        <Menu size={20} />
                    </button>
                </div>
            </div>
        </header>
    )
}
