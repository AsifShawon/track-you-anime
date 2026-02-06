'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, User, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from './ui/button'
import { useTitleLanguage } from '@/lib/contexts/title-language-context'

interface NavbarProps {
  user?: { email: string } | null
  username?: string | null
}

export function Navbar({ user, username }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { titleLanguage, setTitleLanguage } = useTitleLanguage()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-surface/80 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex h-14 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-accent">アニメ</span>
            <span className="text-lg font-semibold text-text-primary">List</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {/* Language Toggle */}
            <div className="flex items-center gap-0.5 bg-background border border-border rounded-lg p-0.5 mr-2">
              <button
                onClick={() => setTitleLanguage('romaji')}
                className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                  titleLanguage === 'romaji' 
                    ? 'bg-accent text-white shadow-sm' 
                    : 'text-text-muted hover:text-text-primary hover:bg-surface'
                }`}
                title="Romaji"
              >
                RJ
              </button>
              <button
                onClick={() => setTitleLanguage('english')}
                className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                  titleLanguage === 'english' 
                    ? 'bg-accent text-white shadow-sm' 
                    : 'text-text-muted hover:text-text-primary hover:bg-surface'
                }`}
                title="English"
              >
                EN
              </button>
              <button
                onClick={() => setTitleLanguage('japanese')}
                className={`px-2 py-1 text-[10px] font-bold tracking-wider rounded-md transition-all ${
                  titleLanguage === 'japanese' 
                    ? 'bg-accent text-white shadow-sm' 
                    : 'text-text-muted hover:text-text-primary hover:bg-surface'
                }`}
                title="Japanese"
              >
                JP
              </button>
            </div>

            <Link 
              href="/search" 
              className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
            >
              <Search size={16} />
              Search
            </Link>
            
            {user ? (
              <>
                <Link 
                  href="/dashboard" 
                  className="text-sm text-text-muted hover:text-text-primary transition-colors"
                >
                  My List
                </Link>
                
                <div className="flex items-center gap-3">
                  {username && (
                    <Link 
                      href={`/u/${username}`}
                      className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
                    >
                      <User size={16} />
                      {username}
                    </Link>
                  )}
                  
                  <Link 
                    href="/dashboard/settings"
                    className="text-sm text-text-muted hover:text-text-primary transition-colors"
                  >
                    Settings
                  </Link>
                  
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
                    <LogOut size={16} />
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm">Log in</Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm">Sign up</Button>
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-text-muted"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-border">
            <nav className="flex flex-col gap-3">
              <Link 
                href="/search" 
                className="flex items-center gap-2 px-2 py-2 text-sm text-text-muted hover:text-text-primary"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Search size={16} />
                Search
              </Link>
              
              {/* Mobile Language Toggle */}
              <div className="flex items-center gap-1 border-y border-border/50 py-3 my-1 px-2">
                <span className="text-xs text-text-muted mr-auto">Title Language</span>
                <div className="flex bg-background border border-border rounded-lg p-0.5">
                  <button
                    onClick={() => setTitleLanguage('romaji')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-all ${
                      titleLanguage === 'romaji' ? 'bg-accent text-white' : 'text-text-muted'
                    }`}
                  >
                    RJ
                  </button>
                  <button
                    onClick={() => setTitleLanguage('english')}
                    className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-all ${
                      titleLanguage === 'english' ? 'bg-accent text-white' : 'text-text-muted'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setTitleLanguage('japanese')}
                    className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${
                      titleLanguage === 'japanese' ? 'bg-accent text-white' : 'text-text-muted'
                    }`}
                  >
                    JP
                  </button>
                </div>
              </div>
              
              {user ? (
                <>
                  <Link 
                    href="/dashboard" 
                    className="px-2 py-2 text-sm text-text-muted hover:text-text-primary"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    My List
                  </Link>
                  
                  {username && (
                    <Link 
                      href={`/u/${username}`}
                      className="flex items-center gap-2 px-2 py-2 text-sm text-text-muted hover:text-text-primary"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <User size={16} />
                      {username}
                    </Link>
                  )}
                  
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-2 py-2 text-sm text-text-muted hover:text-text-primary"
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 px-2">
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" size="sm" className="w-full">Log in</Button>
                  </Link>
                  <Link href="/signup" onClick={() => setMobileMenuOpen(false)}>
                    <Button size="sm" className="w-full">Sign up</Button>
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
