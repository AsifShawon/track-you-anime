'use client'

import { useTitleLanguage } from '@/lib/contexts/title-language-context'
import { JikanAnime } from '@/lib/types'

interface DynamicAnimeTitleProps {
  anime: JikanAnime
  className?: string
}

export function DynamicAnimeTitle({ anime, className }: DynamicAnimeTitleProps) {
  const { titleLanguage } = useTitleLanguage()

  let title = anime.title
  if (titleLanguage === 'english') {
    title = anime.title_english || anime.title
  } else if (titleLanguage === 'japanese') {
    title = anime.title_japanese || anime.title
  }

  return <h1 className={className}>{title}</h1>
}

export function DynamicAnimeSubTitle({ anime, className }: DynamicAnimeTitleProps) {
    const { titleLanguage } = useTitleLanguage()
  
    // Show the "other" title if it exists and is different from the main one
    let subtitle = null
    
    if (titleLanguage === 'romaji') {
        subtitle = anime.title_english !== anime.title ? anime.title_english : null
    } else if (titleLanguage === 'english') {
        subtitle = anime.title !== anime.title_english ? anime.title : null
    } else if (titleLanguage === 'japanese') {
        subtitle = anime.title_english || anime.title
    }
  
    if (!subtitle || subtitle === anime.title) return null
  
    return <p className={className}>{subtitle}</p>
  }
