import { NextRequest, NextResponse } from 'next/server'
import { processChat, ChatMessage } from '@/lib/ai/agent'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
    try {
        // Verify auth
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { messages, conversationId } = await request.json()

        if (!messages || !Array.isArray(messages)) {
            return NextResponse.json({ error: 'Messages required' }, { status: 400 })
        }

        // Process with AI agent
        const response = await processChat(messages as ChatMessage[])

        // Save conversation if ID provided
        if (conversationId) {
            const allMessages = [...messages, response]
            await supabase
                .from('ai_conversations')
                .update({
                    messages: allMessages,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', conversationId)
        }

        return NextResponse.json({ message: response })
    } catch (error) {
        console.error('AI Chat Error:', error)
        return NextResponse.json(
            { error: 'Erro ao processar mensagem' },
            { status: 500 }
        )
    }
}
