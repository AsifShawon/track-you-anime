import { NextResponse } from 'next/server'

const JIKAN_BASE = 'https://api.jikan.moe/v4'

// In-memory cache with TTL
const cache = new Map<string, { data: unknown; expires: number }>()
const CACHE_TTL = 10 * 60 * 1000 // 10 minutes

// Rate limiting
let lastRequestTime = 0
const MIN_REQUEST_INTERVAL = 350 // ms between requests

// Retry configuration
const MAX_RETRIES = 3
const INITIAL_BACKOFF = 1000 // 1 second

function getCached<T>(key: string): T | null {
    const cached = cache.get(key)
    if (cached && cached.expires > Date.now()) {
        return cached.data as T
    }
    cache.delete(key)
    return null
}

function setCache(key: string, data: unknown, ttlMs: number = CACHE_TTL) {
    cache.set(key, { data, expires: Date.now() + ttlMs })
}

async function fetchWithRetry(url: string, retries = MAX_RETRIES): Promise<Response> {
    // Rate limiting - wait if needed
    const now = Date.now()
    const timeSinceLastRequest = now - lastRequestTime
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest))
    }
    lastRequestTime = Date.now()

    for (let attempt = 0; attempt < retries; attempt++) {
        try {
            const response = await fetch(url)

            // Handle rate limiting
            if (response.status === 429) {
                const retryAfter = response.headers.get('Retry-After')
                const backoffTime = retryAfter
                    ? parseInt(retryAfter) * 1000
                    : INITIAL_BACKOFF * Math.pow(2, attempt)

                console.log(`[Jikan] Rate limited, retrying in ${backoffTime}ms...`)
                await new Promise(resolve => setTimeout(resolve, backoffTime))
                continue
            }

            if (!response.ok) {
                throw new Error(`Jikan API error: ${response.status}`)
            }

            return response
        } catch (error) {
            if (attempt === retries - 1) throw error

            const backoffTime = INITIAL_BACKOFF * Math.pow(2, attempt)
            console.log(`[Jikan] Request failed, retrying in ${backoffTime}ms...`)
            await new Promise(resolve => setTimeout(resolve, backoffTime))
        }
    }

    throw new Error('Max retries exceeded')
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const page = searchParams.get('page') || '1'

    // Validate query
    if (!query || query.trim().length < 2) {
        return NextResponse.json(
            { error: 'Query must be at least 2 characters' },
            { status: 400 }
        )
    }

    const cacheKey = `search:${query.toLowerCase().trim()}:${page}`

    // Check cache first
    const cached = getCached(cacheKey)
    if (cached) {
        console.log(`[Cache Hit] Search: "${query}" page ${page}`)
        return NextResponse.json(cached)
    }

    try {
        const url = `${JIKAN_BASE}/anime?q=${encodeURIComponent(query.trim())}&page=${page}&sfw=true&limit=25`
        const response = await fetchWithRetry(url)
        const data = await response.json()

        // Cache the response
        setCache(cacheKey, data)
        console.log(`[Cache Miss] Search: "${query}" page ${page}`)

        return NextResponse.json(data)
    } catch (error) {
        console.error('[Search API Error]', error)
        return NextResponse.json(
            { error: 'Failed to search anime. Please try again.' },
            { status: 500 }
        )
    }
}
