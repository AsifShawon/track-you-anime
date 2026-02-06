import { JikanAnime, JikanSearchResponse } from './types'

const JIKAN_BASE_URL = 'https://api.jikan.moe/v4'

// Rate limiting - Jikan has a 3 requests per second limit
let lastRequestTime = 0
const MIN_REQUEST_INTERVAL = 350 // ms

// In-memory cache with TTL
interface CacheEntry<T> {
    data: T
    expiry: number
}

const cache = new Map<string, CacheEntry<unknown>>()

// Cache durations (in milliseconds)
const CACHE_TTL = {
    search: 5 * 60 * 1000,       // 5 minutes for search results
    anime: 30 * 60 * 1000,       // 30 minutes for anime details
    top: 10 * 60 * 1000,         // 10 minutes for top anime
    seasonal: 10 * 60 * 1000,    // 10 minutes for seasonal anime
}

function getCached<T>(key: string): T | null {
    const entry = cache.get(key)
    if (!entry) return null

    if (Date.now() > entry.expiry) {
        cache.delete(key)
        return null
    }

    return entry.data as T
}

function setCache<T>(key: string, data: T, ttl: number): void {
    // Limit cache size to prevent memory issues
    if (cache.size > 500) {
        // Remove oldest entries
        const keysToDelete = Array.from(cache.keys()).slice(0, 100)
        keysToDelete.forEach(k => cache.delete(k))
    }

    cache.set(key, {
        data,
        expiry: Date.now() + ttl,
    })
}

async function rateLimitedFetch(url: string): Promise<Response> {
    const now = Date.now()
    const timeSinceLastRequest = now - lastRequestTime

    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        await new Promise(resolve => setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest))
    }

    lastRequestTime = Date.now()
    return fetch(url)
}

export async function searchAnime(query: string, page: number = 1): Promise<JikanSearchResponse> {
    const cacheKey = `search:${query.toLowerCase()}:${page}`

    const cached = getCached<JikanSearchResponse>(cacheKey)
    if (cached) {
        console.log(`[Cache Hit] Search: "${query}" page ${page}`)
        return cached
    }

    const response = await rateLimitedFetch(
        `${JIKAN_BASE_URL}/anime?q=${encodeURIComponent(query)}&page=${page}&limit=20&sfw=true`
    )

    if (!response.ok) {
        throw new Error('Failed to search anime')
    }

    const data = await response.json()
    setCache(cacheKey, data, CACHE_TTL.search)
    console.log(`[Cache Miss] Search: "${query}" page ${page}`)

    return data
}

export async function getAnimeById(id: number): Promise<JikanAnime> {
    const cacheKey = `anime:${id}`

    const cached = getCached<JikanAnime>(cacheKey)
    if (cached) {
        console.log(`[Cache Hit] Anime ID: ${id}`)
        return cached
    }

    const response = await rateLimitedFetch(`${JIKAN_BASE_URL}/anime/${id}`)

    if (!response.ok) {
        throw new Error('Failed to fetch anime details')
    }

    const data = await response.json()
    setCache(cacheKey, data.data, CACHE_TTL.anime)
    console.log(`[Cache Miss] Anime ID: ${id}`)

    return data.data
}

export async function getTopAnime(page: number = 1): Promise<JikanSearchResponse> {
    const cacheKey = `top:${page}`

    const cached = getCached<JikanSearchResponse>(cacheKey)
    if (cached) {
        console.log(`[Cache Hit] Top anime page ${page}`)
        return cached
    }

    const response = await rateLimitedFetch(
        `${JIKAN_BASE_URL}/top/anime?page=${page}&limit=20`
    )

    if (!response.ok) {
        throw new Error('Failed to fetch top anime')
    }

    const data = await response.json()
    setCache(cacheKey, data, CACHE_TTL.top)
    console.log(`[Cache Miss] Top anime page ${page}`)

    return data
}

export async function getSeasonalAnime(): Promise<JikanSearchResponse> {
    const cacheKey = 'seasonal:now'

    const cached = getCached<JikanSearchResponse>(cacheKey)
    if (cached) {
        console.log('[Cache Hit] Seasonal anime')
        return cached
    }

    const response = await rateLimitedFetch(`${JIKAN_BASE_URL}/seasons/now?limit=20`)

    if (!response.ok) {
        throw new Error('Failed to fetch seasonal anime')
    }

    const data = await response.json()
    setCache(cacheKey, data, CACHE_TTL.seasonal)
    console.log('[Cache Miss] Seasonal anime')

    return data
}

// Utility to clear cache (if needed)
export function clearCache(): void {
    cache.clear()
}

// Utility to get cache stats (for debugging)
export function getCacheStats(): { size: number; keys: string[] } {
    return {
        size: cache.size,
        keys: Array.from(cache.keys()),
    }
}
