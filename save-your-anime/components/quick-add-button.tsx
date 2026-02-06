'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { JikanAnime, AnimeListEntry } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Plus, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface QuickAddButtonProps {
  anime: JikanAnime | AnimeListEntry
  className?: string
}

function isJikanAnime(anime: JikanAnime | AnimeListEntry): anime is JikanAnime {
  return 'images' in anime
}

export function QuickAddButton({ anime, className = '' }: QuickAddButtonProps) {
  const [loading, setLoading] = useState(false)
  const [added, setAdded] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault() // Prevent link navigation
    e.stopPropagation()

    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      toast.error('Please login to add anime to your list', {
        action: {
          label: 'Login',
          onClick: () => router.push('/login')
        }
      })
      setLoading(false)
      return
    }

    const malId = isJikanAnime(anime) ? anime.mal_id : anime.mal_id
    const title = isJikanAnime(anime) ? anime.title : anime.title
    const imageUrl = isJikanAnime(anime) ? anime.images.jpg.image_url : anime.image_url
    const totalEpisodes = isJikanAnime(anime) ? anime.episodes : anime.total_episodes

    // Check if valid image exists
    if (!imageUrl) {
        // Should theoretically not happen if button is only shown on valid cards
    }

    // Check if already in list
    const { data: existing } = await supabase
      .from('anime_list')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('mal_id', malId)
      .single()

    if (existing) {
      toast.info(`"${title}" is already in your list as ${existing.status}`)
      setLoading(false)
      return
    }

    // Add to list
    const { error } = await supabase
      .from('anime_list')
      .insert({
        user_id: user.id,
        mal_id: malId,
        title: title,
        image_url: imageUrl,
        status: 'planning', // Default to planning
        total_episodes: totalEpisodes,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      toast.error('Failed to add anime. Please try again.')
    } else {
      setAdded(true)
      toast.success(`Added "${title}" to Planning`)
      router.refresh()
    }
    
    setLoading(false)
  }

  if (added) {
    return (
      <div className={`p-2 bg-green-500 text-white rounded-full shadow-lg ${className}`}>
        <Check size={20} />
      </div>
    )
  }

  return (
    <Button
      size="sm"
      variant="secondary"
      className={`h-10 w-10 p-0 rounded-full shadow-lg bg-surface/80 backdrop-blur hover:bg-accent hover:text-white transition-all duration-300 ${className}`}
      onClick={handleQuickAdd}
      disabled={loading || added}
      title="Quick Add to Planning"
    >
      {loading ? (
        <Loader2 size={18} className="animate-spin" />
      ) : (
        <Plus size={20} />
      )}
    </Button>
  )
}
