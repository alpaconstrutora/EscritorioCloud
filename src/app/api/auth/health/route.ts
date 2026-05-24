import { NextResponse } from 'next/server'
import { lookup } from 'node:dns/promises'

export const runtime = 'nodejs'

const DNS_TIMEOUT_MS = 3000

export async function GET() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

    if (!supabaseUrl) {
        return NextResponse.json(
            { ok: false, error: 'SUPABASE_URL_MISSING' },
            { status: 503 }
        )
    }

    try {
        const { hostname } = new URL(supabaseUrl)

        await Promise.race([
            lookup(hostname),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('DNS_TIMEOUT')), DNS_TIMEOUT_MS)
            ),
        ])

        return NextResponse.json({ ok: true })
    } catch {
        return NextResponse.json(
            { ok: false, error: 'SUPABASE_UNREACHABLE' },
            { status: 503 }
        )
    }
}
