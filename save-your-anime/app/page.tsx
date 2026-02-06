import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/navbar'
import { Button } from '@/components/ui/button'
import { Search, List, Share2 } from 'lucide-react'
import { FadeIn, StaggerContainer, MotionItem } from '@/components/motion'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  let username = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single()
    username = profile?.username
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user ? { email: user.email! } : null} username={username} />
      
      <main className="max-w-6xl mx-auto px-4">
        {/* Hero Section */}
        <section className="py-20 md:py-32 text-center">
          <FadeIn duration={0.8}>
            <h1 className="text-4xl md:text-6xl font-bold text-text-primary">
              Track your <span className="text-accent">anime</span> journey
            </h1>
          </FadeIn>
          
          <FadeIn delay={0.2} duration={0.8}>
            <p className="mt-4 text-lg text-text-muted max-w-xl mx-auto">
              A clean, minimal way to save your anime lists. Keep track of what you&apos;re watching, planning, and have completed.
            </p>
          </FadeIn>
          
          <FadeIn delay={0.4} duration={0.6}>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              {user ? (
                <>
                  <Link href="/dashboard">
                    <Button size="lg" className="w-full sm:w-auto">Go to My List</Button>
                  </Link>
                  <Link href="/search">
                    <Button variant="secondary" size="lg" className="w-full sm:w-auto">Search Anime</Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/signup">
                    <Button size="lg" className="w-full sm:w-auto">Get Started</Button>
                  </Link>
                  <Link href="/search">
                    <Button variant="secondary" size="lg" className="w-full sm:w-auto">Browse Anime</Button>
                  </Link>
                </>
              )}
            </div>
          </FadeIn>
        </section>

        {/* Features Section */}
        <section className="py-16 border-t border-border">
          <StaggerContainer className="grid md:grid-cols-3 gap-8">
            <MotionItem className="p-6 bg-surface border border-border rounded-xl">
              <div className="w-10 h-10 bg-accent-soft rounded-lg flex items-center justify-center mb-4">
                <Search className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">Search &amp; Discover</h3>
              <p className="mt-2 text-text-muted">
                Find any anime from a vast database. Get details, scores, and add to your list instantly.
              </p>
            </MotionItem>
            
            <MotionItem className="p-6 bg-surface border border-border rounded-xl">
              <div className="w-10 h-10 bg-accent-soft rounded-lg flex items-center justify-center mb-4">
                <List className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">Organize Your Lists</h3>
              <p className="mt-2 text-text-muted">
                Categorize anime as Watching, Planning, or Completed. Add notes and ratings.
              </p>
            </MotionItem>
            
            <MotionItem className="p-6 bg-surface border border-border rounded-xl">
              <div className="w-10 h-10 bg-accent-soft rounded-lg flex items-center justify-center mb-4">
                <Share2 className="w-5 h-5 text-accent" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">Share with Friends</h3>
              <p className="mt-2 text-text-muted">
                Get a unique profile link to share your anime list with anyone.
              </p>
            </MotionItem>
          </StaggerContainer>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-16">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-sm text-text-muted">
            Built with Next.js &amp; Supabase. Anime data from Jikan API.
          </p>
        </div>
      </footer>
    </div>
  )
}
