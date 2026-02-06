import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { getAnimeById } from '@/lib/jikan'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/navbar'
import { AddToListButton } from './add-to-list-button'
import { ArrowLeft, Star, Play, Clock, Calendar, Tv, Users, Plus } from 'lucide-react'
import { FadeIn, StaggerContainer, MotionItem, MotionDiv } from '@/components/motion'
import { DynamicAnimeTitle, DynamicAnimeSubTitle } from './dynamic-title'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function AnimeDetailPage({ params }: PageProps) {
  const { id } = await params
  const malId = parseInt(id)
  
  if (isNaN(malId)) {
    notFound()
  }

  let anime
  try {
    anime = await getAnimeById(malId)
  } catch {
    notFound()
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  let existingEntry = null
  let username = null
  
  if (user) {
    const { data: entry } = await supabase
      .from('anime_list')
      .select('*')
      .eq('user_id', user.id)
      .eq('mal_id', malId)
      .single()
    existingEntry = entry

    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single()
    username = profile?.username
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <Navbar user={user ? { email: user.email! } : null} username={username} />
      
      {/* Hero / Header Section */}
      <div className="relative w-full overflow-hidden mb-8 h-[60vh] min-h-[500px]">
        {/* Background Layer */}
        <MotionDiv 
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute inset-0 z-0"
        >
          {anime.images.jpg.large_image_url && (
            <>
              <Image
                src={anime.images.jpg.large_image_url}
                alt=""
                fill
                className="object-cover opacity-30 blur-xl"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
            </>
          )}
        </MotionDiv>

        {/* Content Layer */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 h-full flex flex-col justify-end pb-12">
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-end">
            
            {/* Left Column: Poster - Elevated & Shadowed */}
            <FadeIn delay={0.2} direction="left" className="flex-shrink-0 mx-auto md:mx-0">
                <div className="relative w-[220px] md:w-[280px] aspect-[2/3] rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10 group">
                    {anime.images.jpg.large_image_url ? (
                        <Image
                        src={anime.images.jpg.large_image_url}
                        alt={anime.title}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        priority
                        sizes="(max-width: 768px) 220px, 280px"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-surface/50 text-text-muted">
                        No Image
                        </div>
                    )}
                </div>
            </FadeIn>

            {/* Right Column: Title & Info */}
            <FadeIn delay={0.4} direction="up" className="flex-1 text-center md:text-left">
                {/* Meta Badges */}
                <StaggerContainer className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-4">
                    {anime.status && (
                        <MotionItem className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full shadow-sm backdrop-blur-md ${
                            anime.status === 'Currently Airing'
                            ? 'bg-green-500/20 text-green-300 border border-green-500/20'
                            : anime.status === 'Finished Airing'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/20'
                            : 'bg-zinc-500/20 text-zinc-400 border border-zinc-500/10'
                        }`}>
                            {anime.status}
                        </MotionItem>
                    )}
                    {anime.type && (
                         <MotionItem className="px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-white/5 text-text-muted border border-white/10 backdrop-blur-md">
                            {anime.type}
                         </MotionItem>
                    )}
                    {anime.rating && (
                         <MotionItem className="hidden md:inline-block px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-white/5 text-text-muted border border-white/10 backdrop-blur-md">
                            {anime.rating.split(' - ')[0]}
                         </MotionItem>
                    )}
                </StaggerContainer>

                {/* Title */}
                <DynamicAnimeTitle 
                    anime={anime} 
                    className="text-4xl md:text-6xl lg:text-7xl font-black text-white tracking-tight leading-none mb-3 drop-shadow-2xl" 
                />
                <DynamicAnimeSubTitle 
                    anime={anime} 
                    className="text-xl md:text-2xl text-text-muted font-light tracking-wide mb-6" 
                />

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto md:mx-0 mb-8">
                     {anime.score && (
                        <div className="flex flex-col items-center md:items-start p-3 rounded-lg bg-white/5 border border-white/5 backdrop-blur-sm">
                            <span className="text-xs text-text-muted uppercase tracking-wider mb-1">Score</span>
                            <div className="flex items-center gap-2">
                                <Star size={18} className="text-yellow-500 fill-yellow-500" />
                                <span className="text-xl font-bold text-white">{anime.score}</span>
                            </div>
                        </div>
                     )}
                     {anime.episodes && (
                        <div className="flex flex-col items-center md:items-start p-3 rounded-lg bg-white/5 border border-white/5 backdrop-blur-sm">
                            <span className="text-xs text-text-muted uppercase tracking-wider mb-1">Episodes</span>
                            <div className="flex items-center gap-2">
                                <Tv size={18} className="text-text-muted" />
                                <span className="text-xl font-bold text-text-primary">{anime.episodes}</span>
                            </div>
                        </div>
                     )}
                     {anime.year && (
                        <div className="flex flex-col items-center md:items-start p-3 rounded-lg bg-white/5 border border-white/5 backdrop-blur-sm">
                            <span className="text-xs text-text-muted uppercase tracking-wider mb-1">Year</span>
                            <div className="flex items-center gap-2">
                                <Calendar size={18} className="text-text-muted" />
                                <span className="text-xl font-bold text-text-primary">{anime.year}</span>
                            </div>
                        </div>
                     )}
                     {anime.duration && (
                        <div className="flex flex-col items-center md:items-start p-3 rounded-lg bg-white/5 border border-white/5 backdrop-blur-sm">
                             <span className="text-xs text-text-muted uppercase tracking-wider mb-1">Duration</span>
                             <div className="flex items-center gap-2">
                                <Clock size={18} className="text-text-muted" />
                                <span className="text-sm font-bold text-text-primary truncate">{anime.duration.split(' per')[0]}</span>
                            </div>
                        </div>
                     )}
                </div>

                {/* Genres */}
                <div className="flex flex-wrap justify-center md:justify-start gap-2">
                    {anime.genres.map(genre => (
                        <Link 
                            href={`/search?genres=${genre.mal_id}`}
                            key={genre.mal_id}
                            className="px-4 py-1.5 text-sm font-medium bg-surface/80 hover:bg-accent hover:text-white rounded-full text-text-muted transition-all duration-300 border border-white/5"
                        >
                            {genre.name}
                        </Link>
                    ))}
                </div>
            </FadeIn>
          </div>
        </div>
      </div>

      {/* Action Bar Section - "Beautiful" and Dedicated */}
      <div className="sticky top-0 z-50 pointer-events-none">
         <FadeIn direction="down" duration={0.5} className="pointer-events-auto">
             <div className="max-w-7xl mx-auto px-4 mb-12 relative z-20 pt-4"> {/* Added padding-top to give it space when sticky */}
                {user ? (
                    <div className="bg-surface/60 backdrop-blur-xl border border-white/10 rounded-2xl p-4 md:p-6 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="hidden md:block">
                            <h2 className="text-xl font-bold text-white mb-1">Track Progress</h2>
                            <p className="text-sm text-text-muted">Update your list status and rating for this show.</p>
                        </div>
                        <div className="w-full md:w-auto flex-1 md:max-w-xl">
                            <AddToListButton
                                anime={anime}
                                isLoggedIn={!!user}
                                existingEntry={existingEntry}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="bg-surface/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center shadow-2xl">
                        <Link href="/login" className="inline-flex flex-col md:flex-row items-center gap-3 group justify-center">
                            <div className="p-3 rounded-full bg-accent/10 text-accent group-hover:bg-accent group-hover:text-white transition-colors duration-300">
                                <Plus size={24} />
                            </div>
                            <div className="text-left">
                                <h3 className="text-lg font-bold text-text-primary group-hover:text-accent transition-colors">Add to Your List</h3>
                                <p className="text-sm text-text-muted">Log in to track your anime progress</p>
                            </div>
                        </Link>
                    </div>
                )}
             </div>
         </FadeIn>
      </div>

      <main className="max-w-7xl mx-auto px-4">
        <div className="grid md:grid-cols-[1fr,350px] gap-12">
            
            {/* Main Content: Synopsis */}
            <FadeIn delay={0.6} className="md:pr-8">
                <h3 className="text-2xl font-bold text-text-primary mb-6 flex items-center gap-3">
                    <span className="w-1 h-8 bg-accent rounded-full"/>
                    Synopsis
                </h3>
                <div className="prose prose-invert prose-lg max-w-none text-text-muted leading-relaxed">
                    {anime.synopsis ? (
                        anime.synopsis.split('\n').map((paragraph, i) => (
                             <p key={i} className="mb-4">{paragraph}</p>
                        ))
                    ) : (
                        <p className="italic">No synopsis available.</p>
                    )}
                </div>
            </FadeIn>

            {/* Sidebar Details */}
            <FadeIn delay={0.8} direction="left" className="space-y-8">
                 <div className="bg-surface/30 rounded-2xl p-6 border border-white/5">
                    <h4 className="text-sm font-bold text-text-muted uppercase tracking-wider mb-4 border-b border-white/5 pb-2">Information</h4>
                    <div className="space-y-4 text-sm">
                        {anime.studios.length > 0 && (
                            <div className="flex justify-between">
                                <span className="text-text-muted">Studio</span>
                                <span className="font-medium text-text-primary text-right">{anime.studios.map(s => s.name).join(', ')}</span>
                            </div>
                        )}
                        {anime.aired?.string && (
                            <div className="flex justify-between">
                                <span className="text-text-muted">Aired</span>
                                <span className="font-medium text-text-primary text-right">{anime.aired.string}</span>
                            </div>
                        )}
                        <div className="flex justify-between">
                             <span className="text-text-muted">Season</span>
                             <span className="font-medium text-text-primary capitalize">{anime.season ?? 'N/A'}</span>
                        </div>
                        {anime.members && (
                            <div className="flex justify-between">
                                <span className="text-text-muted">Members</span>
                                <span className="font-medium text-text-primary">{anime.members.toLocaleString()}</span>
                            </div>
                        )}
                    </div>
                 </div>
            </FadeIn>
        </div>
      </main>
    </div>
  )
}
