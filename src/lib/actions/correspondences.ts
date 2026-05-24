'use server'

import { createClient } from '@/lib/supabase/server'
import { sendCorrespondenceNotification } from '@/lib/mail/resend'

/**
 * Triggers an email notification for a new correspondence
 */
export async function notifyNewCorrespondence(correspondenceId: string) {
    const supabase = await createClient()

    try {
        // 1. Fetch correspondence and user email
        const { data: corr, error: corrError } = await supabase
            .from('correspondences')
            .select('subject, sender, file_url, company_id')
            .eq('id', correspondenceId)
            .single()

        if (corrError || !corr) throw new Error('Correspondence not found')

        // 2. Fetch company owner email
        const { data: profile, error: profileError } = await supabase
            .from('user_profiles')
            .select('email')
            .eq('company_id', corr.company_id)
            .eq('role', 'owner')
            .single()

        if (profileError || !profile) throw new Error('Owner email not found')

        // 3. Send email via Resend
        await sendCorrespondenceNotification(
            profile.email,
            corr.subject || 'Nova Correspondência',
            corr.sender || 'Digitalização Manual',
            corr.file_url || undefined
        )

        return { success: true }
    } catch (error) {
        console.error('Error in notifyNewCorrespondence:', error)
        return { success: false, error: (error as Error).message }
    }
}
