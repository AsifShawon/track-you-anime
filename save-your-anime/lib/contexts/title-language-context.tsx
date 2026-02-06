'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

export type TitleLanguage = 'romaji' | 'english' | 'japanese'

interface TitleLanguageContextType {
  titleLanguage: TitleLanguage
  setTitleLanguage: (lang: TitleLanguage) => void
}

const TitleLanguageContext = createContext<TitleLanguageContextType | undefined>(undefined)

const STORAGE_KEY = 'anime-list-title-language'

export function TitleLanguageProvider({ children }: { children: React.ReactNode }) {
  const [titleLanguage, setTitleLanguageState] = useState<TitleLanguage>('romaji')

  useEffect(() => {
    // Load from localStorage on mount
    const stored = localStorage.getItem(STORAGE_KEY) as TitleLanguage | null
    if (stored && ['romaji', 'english', 'japanese'].includes(stored)) {
      setTitleLanguageState(stored)
    }
  }, [])

  const setTitleLanguage = (lang: TitleLanguage) => {
    setTitleLanguageState(lang)
    localStorage.setItem(STORAGE_KEY, lang)
  }

  return (
    <TitleLanguageContext.Provider value={{ titleLanguage, setTitleLanguage }}>
      {children}
    </TitleLanguageContext.Provider>
  )
}

export function useTitleLanguage() {
  const context = useContext(TitleLanguageContext)
  if (context === undefined) {
    throw new Error('useTitleLanguage must be used within a TitleLanguageProvider')
  }
  return context
}
