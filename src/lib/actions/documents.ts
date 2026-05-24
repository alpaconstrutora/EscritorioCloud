'use server'

import { createClient } from '@/lib/supabase/server'
import { embedAndStoreDocument } from '@/lib/ai/rag'
import OpenAI from 'openai'

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

/**
 * Extracts text from a document (PDF/Image) using OpenAI Vision/OCR
 * and triggers the embedding process.
 */
export async function processDocumentForRAG(documentId: string, fileUrl: string) {
    const supabase = await createClient()

    try {
        // 1. Fetch document record to get company_id
        const { data: doc, error: fetchError } = await supabase
            .from('documents')
            .select('company_id, title')
            .eq('id', documentId)
            .single()

        if (fetchError || !doc) throw new Error('Document not found')

        // 2. Use OpenAI to "read" the document and extract text
        // For a faster/cheaper MVP, we'll use gpt-4o-mini
        const response = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                {
                    role: 'user',
                    content: [
                        { type: 'text', text: 'Extraia todo o texto deste documento de forma estruturada. Retorne apenas o texto extraído.' },
                        { type: 'image_url', image_url: { url: fileUrl } },
                    ],
                },
            ],
            max_tokens: 2048,
        })

        const extractedText = response.choices[0].message.content || ''

        if (!extractedText) throw new Error('No text extracted')

        // 3. Trigger embedding process
        await embedAndStoreDocument(documentId, doc.company_id, extractedText)

        // 4. Update document metadata to mark it as processed
        await supabase
            .from('documents')
            .update({
                description: (extractedText.slice(0, 200) + '...'),
                metadata: { rag_processed: true, text_extracted: true }
            })
            .eq('id', documentId)

        return { success: true }
    } catch (error) {
        console.error('Error processing document for RAG:', error)
        return { success: false, error: (error as Error).message }
    }
}
