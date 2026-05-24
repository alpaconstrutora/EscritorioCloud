import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

/**
 * Sends a notification email to the company owner about a new correspondence
 */
export async function sendCorrespondenceNotification(
    toEmail: string,
    subject: string,
    sender: string,
    fileUrl?: string
) {
    try {
        const { data, error } = await resend.emails.send({
            from: 'Escritório Cloud <noreply@escritoriocloud.com.br>',
            to: [toEmail],
            subject: `Nova Correspondência: ${subject}`,
            html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #0d9488;">Nova Correspondência Recebida</h2>
          <p>Você recebeu uma nova correspondência digitalizada em seu Escritório Cloud.</p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Assunto:</strong> ${subject || 'Sem assunto'}</p>
            <p><strong>Remetente:</strong> ${sender || 'Desconhecido'}</p>
          </div>
          ${fileUrl ? `
            <a href="${fileUrl}" style="display: inline-block; background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
              Visualizar Documento
            </a>
          ` : ''}
          <p style="margin-top: 30px; font-size: 12px; color: #64748b;">
            Este é um email automático do Escritório Cloud.
          </p>
        </div>
      `,
        })

        if (error) throw error
        return { success: true, id: data?.id }
    } catch (error) {
        console.error('Error sending email via Resend:', error)
        return { success: false, error: (error as Error).message }
    }
}
