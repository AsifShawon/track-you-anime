import { useState, useEffect } from 'react'

const STORAGE_KEY = 'anime-list-recent-searches'
const MAX_RECENT = 8

export function useRecentSearches() {
    const [recentSearches, setRecentSearches] = useState<string[]>([])

    useEffect(() => {
        // Load from localStorage on mount
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) {
            try {
                setRecentSearches(JSON.parse(stored))
            } catch {
                localStorage.removeItem(STORAGE_KEY)
            }
        }
    }, [])

    const addSearch = (query: string) => {
        if (!query.trim()) return

        const normalizedQuery = query.trim().toLowerCase()

        setRecentSearches(prev => {
            // Remove if exists, add to front
            const filtered = prev.filter(s => s.toLowerCase() !== normalizedQuery)
            const updated = [query.trim(), ...filtered].slice(0, MAX_RECENT)

            // Save to localStorage
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))

            return updated
        })
    }

    const removeSearch = (query: string) => {
        setRecentSearches(prev => {
            const updated = prev.filter(s => s !== query)
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
            return updated
        })
    }

    const clearSearches = () => {
        setRecentSearches([])
        localStorage.removeItem(STORAGE_KEY)
    }

    return { recentSearches, addSearch, removeSearch, clearSearches }
}
