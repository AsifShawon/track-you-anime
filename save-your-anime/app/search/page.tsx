'use client'

import { useState, useEffect, useRef } from 'react'
import { getTopAnime } from '@/lib/jikan'
import { JikanAnime } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Navbar } from '@/components/navbar'
import { AnimeCard } from '@/components/anime-card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search as SearchIcon, Loader2, X, Clock, TrendingUp, Languages } from 'lucide-react'
import { useDebounce } from '@/lib/hooks/use-debounce'
import { useRecentSearches } from '@/lib/hooks/use-recent-searches'
import { useTitleLanguage } from '@/lib/contexts/title-language-context'

const MIN_QUERY_LENGTH = 2

// Deduplicate anime results by mal_id
function dedupeAnime(anime: JikanAnime[]): JikanAnime[] {
  const seen = new Set<number>()
  return anime.filter(a => {
    if (seen.has(a.mal_id)) return false
    seen.add(a.mal_id)
    return true
  })
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<JikanAnime[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [initialLoading, setInitialLoading] = useState(true)
  const [user, setUser] = useState<{ email: string } | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  
  const inputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)
  
  const supabase = createClient()
  const debouncedQuery = useDebounce(query, 300)
  const { recentSearches, addSearch, removeSearch } = useRecentSearches()
  const { titleLanguage } = useTitleLanguage()

  // Load user and top anime on mount
  useEffect(() => {
    const loadInitialData = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (authUser) {
        setUser({ email: authUser.email! })
        
        const { data: profile } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', authUser.id)
          .single()
        
        if (profile) {
          setUsername(profile.username)
        }
      }

      try {
        const data = await getTopAnime()
        setResults(dedupeAnime(data.data))
      } catch {
        // Silently fail for initial load
      }
      setInitialLoading(false)
    }
    loadInitialData()
  }, [])

  // Auto-search when debounced query changes (and meets min length)
  useEffect(() => {
    if (debouncedQuery.trim().length >= MIN_QUERY_LENGTH) {
      handleSearch(debouncedQuery)
    } else if (debouncedQuery.trim().length === 0 && hasSearched) {
      // Reset to top anime when query is cleared
      loadTopAnime()
    }
  }, [debouncedQuery])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionsRef.current && 
        !suggestionsRef.current.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const loadTopAnime = async () => {
    setLoading(true)
    try {
      const data = await getTopAnime()
      setResults(dedupeAnime(data.data))
      setHasSearched(false)
    } catch {
      // Silently fail
    }
    setLoading(false)
  }

  const handleSearch = async (searchQuery: string) => {
    if (searchQuery.trim().length < MIN_QUERY_LENGTH) return
    
    setLoading(true)
    setError('')
    setShowSuggestions(false)
    setHasSearched(true)

    try {
      // Use our server-side proxy
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`)
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Search failed')
      }
      
      setResults(dedupeAnime(data.data || []))
      addSearch(searchQuery.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search. Please try again.')
    }
    setLoading(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim().length >= MIN_QUERY_LENGTH) {
      handleSearch(query)
    }
  }

  const handleRecentClick = (recentQuery: string) => {
    setQuery(recentQuery)
    setShowSuggestions(false)
    handleSearch(recentQuery)
  }

  const handleClear = () => {
    setQuery('')
    setShowSuggestions(false)
    inputRef.current?.focus()
    loadTopAnime()
  }

  // Keyboard navigation for suggestions
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  const showingTopAnime = !hasSearched && !query.trim()

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} username={username} />
      
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-text-primary">Search Anime</h1>
          <p className="text-text-muted mt-1">Find any anime and add it to your list</p>
        </div>

        {/* Search Form */}
        <div className="relative max-w-xl mx-auto mb-8">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                ref={inputRef}
                type="text"
                placeholder="Search for anime... (min 2 characters)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onKeyDown={handleKeyDown}
              />
              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <Button 
              type="submit" 
              disabled={loading || query.trim().length < MIN_QUERY_LENGTH}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <SearchIcon size={16} />}
            </Button>
          </form>

          {/* Recent Searches Dropdown */}
          {showSuggestions && recentSearches.length > 0 && !query && (
            <div 
              ref={suggestionsRef}
              className="absolute z-50 top-full left-0 right-12 mt-2 bg-surface border border-border rounded-lg shadow-xl overflow-hidden"
            >
              <div className="px-3 py-2 border-b border-border flex items-center gap-2 text-xs text-text-muted uppercase tracking-wide">
                <Clock size={12} />
                Recent Searches
              </div>
              {recentSearches.map((recent) => (
                <div
                  key={recent}
                  className="flex items-center justify-between px-3 py-2 hover:bg-background cursor-pointer group"
                >
                  <button
                    type="button"
                    onClick={() => handleRecentClick(recent)}
                    className="flex-1 text-left text-text-primary text-sm"
                  >
                    {recent}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeSearch(recent)
                    }}
                    className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-red-500 transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Min chars hint */}
          {query && query.trim().length < MIN_QUERY_LENGTH && (
            <p className="text-xs text-text-muted mt-2 text-center">
              Type at least {MIN_QUERY_LENGTH} characters to search
            </p>
          )}
        </div>

        {/* Error */}
        {error && (
          <p className="text-center text-red-500 mb-4">{error}</p>
        )}

        {/* Results */}
        {initialLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-sm text-text-muted">
                {showingTopAnime ? (
                  <>
                    <TrendingUp size={14} />
                    <span>Top Anime</span>
                  </>
                ) : (
                  <span>
                    {results.length} results for "{query.trim() || debouncedQuery.trim()}"
                  </span>
                )}
                {loading && <Loader2 size={14} className="animate-spin ml-2" />}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {results.map((anime) => (
                <AnimeCard key={anime.mal_id} anime={anime} />
              ))}
            </div>
          </>
        ) : hasSearched && !loading ? (
          <div className="text-center py-12">
            <p className="text-text-muted">
              No results found for "{query}"
            </p>
            <button
              onClick={handleClear}
              className="mt-4 text-accent hover:underline text-sm"
            >
              Clear search and show top anime
            </button>
          </div>
        ) : null}
      </main>
    </div>
  )
}
