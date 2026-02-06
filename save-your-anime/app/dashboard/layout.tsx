import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/navbar'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single()

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Navbar user={{ email: user.email! }} username={profile?.username} />
      <main className="flex-1 min-h-0 relative">
        {children}
      </main>
    </div>
  )
}
