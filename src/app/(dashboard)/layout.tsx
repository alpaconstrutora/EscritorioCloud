import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import TabBar from '@/components/layout/TabBar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import PageTransition from '@/components/layout/PageTransition'

export const dynamic = 'force-dynamic'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    // Fetch user profile
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('full_name, company_id, role')
        .eq('id', user.id)
        .single()

    return (
        <div className="flex min-h-dvh bg-surface-50">
            {/* Sidebar Desktop */}
            <Sidebar
                userName={profile?.full_name || user.email?.split('@')[0] || 'Usuário'}
                userEmail={user.email}
                userRole={profile?.role}
            />

            <div className="flex flex-1 flex-col lg:ml-20 xl:ml-64">
                {/* Header Mobile Only */}
                <div className="lg:hidden">
                    <Header
                        userName={profile?.full_name || user.email?.split('@')[0] || 'Usuário'}
                        userRole={profile?.role}
                    />
                </div>

                <main className="flex-1 pb-safe lg:pb-0">
                    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 lg:px-10">
                        <PageTransition>
                            {children}
                        </PageTransition>
                    </div>
                </main>

                {/* TabBar Mobile Only */}
                <div className="lg:hidden">
                    <TabBar />
                </div>
            </div>
        </div>
    )
}
