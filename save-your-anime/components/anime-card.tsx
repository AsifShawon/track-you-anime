'use client'

import Image from 'next/image'
import Link from 'next/link'
import { JikanAnime, AnimeListEntry, RATING_OPTIONS } from '@/lib/types'
import { QuickAddButton } from '@/components/quick-add-button'
import { useTitleLanguage, TitleLanguage } from '@/lib/contexts/title-language-context'

interface AnimeCardProps {
  anime: JikanAnime | AnimeListEntry
  showStatus?: boolean
  href?: string
  titleLanguage?: TitleLanguage
}

function isJikanAnime(anime: JikanAnime | AnimeListEntry): anime is JikanAnime {
  return 'images' in anime
}

function getTitle(anime: JikanAnime | AnimeListEntry, titleLanguage: TitleLanguage): string {
  if (!isJikanAnime(anime)) {
    return anime.title
  }

  switch (titleLanguage) {
    case 'english':
      return anime.title_english || anime.title
    case 'japanese':
      return anime.title_japanese || anime.title
    case 'romaji':
    default:
      return anime.title
  }
}

export function AnimeCard({ anime, showStatus = false, href, titleLanguage: propTitleLanguage }: AnimeCardProps) {
  const { titleLanguage: contextTitleLanguage } = useTitleLanguage()
  const titleLanguage = propTitleLanguage || contextTitleLanguage
  const title = getTitle(anime, titleLanguage)
  const imageUrl = isJikanAnime(anime) 
    ? anime.images.jpg.image_url 
    : anime.image_url
  const malId = isJikanAnime(anime) ? anime.mal_id : anime.mal_id
  
  const linkHref = href || `/anime/${malId}`

  const rating = !isJikanAnime(anime) && anime.rating 
    ? RATING_OPTIONS.find(r => r.value === anime.rating)
    : null

  return (
    <Link href={linkHref} className="group block">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-surface border border-border transition-transform duration-200 group-hover:scale-[1.03]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-muted">
            No Image
          </div>
        )}
        
        {showStatus && !isJikanAnime(anime) && (
          <div className="absolute top-2 left-2">
            <span className={`px-2 py-1 text-xs font-medium rounded-md ${
              anime.status === 'watching' 
                ? 'bg-blue-500 text-white' 
                : anime.status === 'completed'
                ? 'bg-green-500 text-white'
                : 'bg-yellow-500 text-white'
            }`}>
              {anime.status.charAt(0).toUpperCase() + anime.status.slice(1)}
            </span>
          </div>
        )}

        {rating && (
          <div className="absolute top-2 right-2">
            <span className="px-2 py-1 text-xs bg-surface/90 backdrop-blur rounded-md border border-border">
              {rating.emoji} {rating.label}
            </span>
          </div>
        )}

        {/* Quick Add Button - Visible on Hover (Only for Search Results) */}
        {isJikanAnime(anime) && (
           <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
              <QuickAddButton anime={anime} />
           </div>
        )}
      </div>
      
      <h3 className="mt-2 text-sm font-medium text-text-primary line-clamp-2 group-hover:text-accent transition-colors">
        {title}
      </h3>
      
      {isJikanAnime(anime) && anime.score && (
        <p className="mt-0.5 text-xs text-text-muted">
          ⭐ {anime.score.toFixed(1)}
        </p>
      )}
    </Link>
  )
}
