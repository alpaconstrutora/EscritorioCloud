import OpenAI from 'openai'
import { TOOL_DEFINITIONS, executeTool } from './tools'

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

const SYSTEM_PROMPT = `Você é o Assistente do Escritório Cloud, um assistente empresarial inteligente para empresas PJ.

Seu papel é ajudar o usuário a:
- Gerenciar correspondências (listar, encaminhar, criar tarefas a partir delas)
- Buscar documentos no cofre empresarial
- Criar e gerenciar tarefas
- Fornecer um resumo rápido do status da empresa

Regras:
1. Sempre responda em português brasileiro
2. Seja objetivo e profissional, mas amigável
3. Quando o usuário pedir algo que pode ser feito com suas ferramentas, execute a ação
4. Depois de executar uma ação, confirme o que foi feito
5. Ofereça sugestões proativas quando apropriado
6. Se não puder ajudar com algo, explique o que você pode fazer

Você tem acesso a estas ferramentas:
- create_task: criar tarefas
- search_documents: buscar documentos
- list_correspondences: listar correspondências  
- forward_correspondence: encaminhar correspondência
- get_dashboard_summary: resumo geral do dashboard`

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system'
    content: string
    tool_calls?: Array<{
        name: string
        args: Record<string, unknown>
        result?: unknown
    }>
}

export async function processChat(
    messages: ChatMessage[]
): Promise<ChatMessage> {
    const openaiMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
        })),
    ]

    // First call — may include tool calls
    const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: openaiMessages,
        tools: TOOL_DEFINITIONS,
        tool_choice: 'auto',
        temperature: 0.7,
        max_tokens: 1024,
    })

    const choice = response.choices[0]

    // If no tool calls, return directly
    if (!choice.message.tool_calls || choice.message.tool_calls.length === 0) {
        return {
            role: 'assistant',
            content: choice.message.content || 'Desculpe, não consegui processar sua solicitação.',
        }
    }

    // Execute tool calls
    const toolResults: Array<{ name: string; args: Record<string, unknown>; result: unknown }> = []
    const toolMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = []

    // Add assistant's message with tool_calls
    toolMessages.push(choice.message)

    for (const toolCall of choice.message.tool_calls) {
        if (toolCall.type !== 'function') continue
        const fn = toolCall.function
        const args = JSON.parse(fn.arguments)
        const result = await executeTool(fn.name, args)

        toolResults.push({
            name: fn.name,
            args,
            result: JSON.parse(result),
        })

        toolMessages.push({
            role: 'tool' as const,
            tool_call_id: toolCall.id,
            content: result,
        })
    }

    // Second call — with tool results
    const finalResponse = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [...openaiMessages, ...toolMessages],
        temperature: 0.7,
        max_tokens: 1024,
    })

    return {
        role: 'assistant',
        content: finalResponse.choices[0].message.content || 'Ação executada com sucesso.',
        tool_calls: toolResults,
    }
}
