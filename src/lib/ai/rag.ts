import OpenAI from 'openai'
import { createClient } from '@/lib/supabase/server'

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

/**
 * Splits text into chunks of roughly equal size with some overlap
 */
export function chunkText(text: string, chunkSize = 1000, overlap = 200): string[] {
    const chunks: string[] = []
    let start = 0

    while (start < text.length) {
        const end = Math.min(start + chunkSize, text.length)
        chunks.push(text.slice(start, end))
        start += chunkSize - overlap
    }

    return chunks
}

/**
 * Generates embeddings for a list of text chunks and saves them to Supabase
 */
export async function embedAndStoreDocument(
    documentId: string,
    companyId: string,
    text: string
) {
    const supabase = await createClient()
    const chunks = chunkText(text)

    for (const chunk of chunks) {
        // Generate embedding using OpenAI
        const response = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: chunk,
        })

        const embedding = response.data[0].embedding

        // Store in Supabase
        const { error } = await supabase.from('document_sections').insert({
            document_id: documentId,
            company_id: companyId,
            content: chunk,
            embedding: embedding,
        })

        if (error) {
            console.error('Error storing document section:', error)
        }
    }
}

/**
 * Performs semantic search across document sections
 */
export async function searchContext(query: string, companyId: string, limit = 5) {
    const supabase = await createClient()

    // Generate embedding for the search query
    const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: query,
    })

    const queryEmbedding = response.data[0].embedding

    // Call the RPC function match_document_sections (created in 002 migration)
    const { data, error } = await supabase.rpc('match_document_sections', {
        query_embedding: queryEmbedding,
        match_threshold: 0.5,
        match_count: limit,
        filter_company_id: companyId,
    })

    if (error) {
        console.error('Error searching context:', error)
        return []
    }

    return data || []
}
