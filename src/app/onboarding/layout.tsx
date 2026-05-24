export default function OnboardingLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <div className="min-h-screen bg-surface-50 font-sans text-surface-900">
            {/* Simple Header */}
            <header className="border-b border-surface-200 bg-white py-4">
                <div className="mx-auto flex max-w-5xl items-center justify-between px-6">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 shadow-lg shadow-brand-200" />
                        <span className="text-lg font-bold tracking-tight text-surface-900">Escritório Cloud</span>
                    </div>
                    <div className="text-sm font-medium text-surface-500">
                        Ajuda: (11) 99999-9999
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-5xl px-6 py-10">
                {children}
            </main>
        </div>
    )
}
