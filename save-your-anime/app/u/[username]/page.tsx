import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/navbar'
import { AnimeCard } from '@/components/anime-card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { User, Lock } from 'lucide-react'
import { AnimeListEntry, ListStatus, RATING_OPTIONS } from '@/lib/types'

interface PageProps {
  params: Promise<{ username: string }>
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params
  const supabase = await createClient()

  // Get profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username.toLowerCase())
    .single()

  // Profile doesn't exist
  if (!profile) {
    notFound()
  }

  // Get current user for navbar and ownership check
  const { data: { user } } = await supabase.auth.getUser()
  let currentUsername = null
  const isOwner = user?.id === profile.id
  
  if (user) {
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single()
    currentUsername = currentProfile?.username
  }

  // Profile is private and viewer is not the owner
  if (!profile.is_public && !isOwner) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar 
          user={user ? { email: user.email! } : null} 
          username={currentUsername} 
        />
        
        <main className="max-w-6xl mx-auto px-4 py-20 text-center">
          <div className="w-16 h-16 bg-surface border border-border rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-text-muted" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">
            This profile is private
          </h1>
          <p className="text-text-muted mt-2">
            @{profile.username} has chosen to keep their anime list private.
          </p>
        </main>
      </div>
    )
  }

  // Get user's anime list
  const { data: entries } = await supabase
    .from('anime_list')
    .select('*')
    .eq('user_id', profile.id)
    .order('updated_at', { ascending: false })

  const animeList = entries || []

  // Check if notes should be shown (only if profile owner allows it, or viewer is owner)
  const showNotes = profile.show_notes_publicly || isOwner

  const filterByStatus = (status: ListStatus) => 
    animeList.filter((e: AnimeListEntry) => e.status === status)

  const StatusTab = ({ status, label }: { status: ListStatus; label: string }) => {
    const filtered = filterByStatus(status)
    return (
      <TabsContent value={status} className="mt-6">
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-text-muted">No anime in {label.toLowerCase()} list</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filtered.map((entry: AnimeListEntry) => (
              <div key={entry.id} className="group">
                <AnimeCard anime={entry} showStatus={false} />
                {/* Show rating if exists */}
                {entry.rating && (
                  <div className="mt-1">
                    <span className="text-xs text-text-muted">
                      {RATING_OPTIONS.find(r => r.value === entry.rating)?.emoji}{' '}
                      {RATING_OPTIONS.find(r => r.value === entry.rating)?.label}
                    </span>
                  </div>
                )}
                {/* Show notes only if allowed */}
                {showNotes && entry.notes && (
                  <p className="mt-1 text-xs text-text-muted line-clamp-2">
                    {entry.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </TabsContent>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar 
        user={user ? { email: user.email! } : null} 
        username={currentUsername} 
      />
      
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 bg-accent-soft rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-accent" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              {profile.display_name || profile.username}
            </h1>
            <p className="text-text-muted">@{profile.username}</p>
          </div>
          
          {isOwner && (
            <span className="ml-auto px-3 py-1 text-xs bg-accent-soft text-accent rounded-full">
              Your Profile
            </span>
          )}
        </div>

        {/* Stats */}
        <div className="flex gap-6 mb-8 text-sm">
          <div>
            <span className="font-semibold text-text-primary">{animeList.length}</span>
            <span className="text-text-muted ml-1">Total</span>
          </div>
          <div>
            <span className="font-semibold text-text-primary">{filterByStatus('watching').length}</span>
            <span className="text-text-muted ml-1">Watching</span>
          </div>
          <div>
            <span className="font-semibold text-text-primary">{filterByStatus('completed').length}</span>
            <span className="text-text-muted ml-1">Completed</span>
          </div>
          <div>
            <span className="font-semibold text-text-primary">{filterByStatus('planning').length}</span>
            <span className="text-text-muted ml-1">Planning</span>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="watching">
          <TabsList>
            <TabsTrigger value="watching">Watching</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="planning">Planning</TabsTrigger>
          </TabsList>

          <StatusTab status="watching" label="Watching" />
          <StatusTab status="completed" label="Completed" />
          <StatusTab status="planning" label="Planning" />
        </Tabs>
      </main>
    </div>
  )
}
