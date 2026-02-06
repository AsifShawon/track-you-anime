'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2, Copy, Check, Eye, EyeOff, Globe, Lock } from 'lucide-react'

interface Profile {
  id: string
  username: string
  display_name: string | null
  is_public: boolean
  show_notes_publicly: boolean
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [showNotes, setShowNotes] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  
  const supabase = createClient()

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (!error && data) {
      setProfile(data)
      setDisplayName(data.display_name || '')
      setIsPublic(data.is_public)
      setShowNotes(data.show_notes_publicly || false)
    }
    setLoading(false)
  }

  const handleSave = async () => {
    if (!profile) return
    setSaving(true)
    setMessage(null)

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: displayName || null,
        is_public: isPublic,
        show_notes_publicly: showNotes,
      })
      .eq('id', profile.id)

    if (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' })
    } else {
      setMessage({ type: 'success', text: 'Settings saved!' })
      setProfile({ ...profile, display_name: displayName, is_public: isPublic, show_notes_publicly: showNotes })
    }
    setSaving(false)
  }

  const copyShareLink = () => {
    if (profile?.username) {
      navigator.clipboard.writeText(`${window.location.origin}/u/${profile.username}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="text-center py-20 text-text-muted">
        Profile not found
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto w-full">
      <div className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Settings</h1>

        <div className="space-y-6">
          {/* Profile Info */}
        <div className="p-5 bg-surface border border-border rounded-xl space-y-4">
          <h2 className="font-semibold text-text-primary">Profile</h2>
          
          <div>
            <label className="block text-sm text-text-muted mb-1">Username</label>
            <p className="text-text-primary">@{profile.username}</p>
          </div>

          <Input
            id="displayName"
            label="Display Name"
            placeholder="Your display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        {/* Privacy Settings */}
        <div className="p-5 bg-surface border border-border rounded-xl space-y-4">
          <h2 className="font-semibold text-text-primary">Privacy</h2>
          
          {/* Public Profile Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isPublic ? (
                <Globe className="w-5 h-5 text-green-500" />
              ) : (
                <Lock className="w-5 h-5 text-text-muted" />
              )}
              <div>
                <p className="font-medium text-text-primary">Public Profile</p>
                <p className="text-sm text-text-muted">
                  {isPublic ? 'Anyone with your link can view your list' : 'Your list is private'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsPublic(!isPublic)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                isPublic ? 'bg-accent' : 'bg-border'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  isPublic ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Show Notes Toggle */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {showNotes ? (
                <Eye className="w-5 h-5 text-green-500" />
              ) : (
                <EyeOff className="w-5 h-5 text-text-muted" />
              )}
              <div>
                <p className="font-medium text-text-primary">Show Notes</p>
                <p className="text-sm text-text-muted">
                  {showNotes ? 'Your notes are visible on public profile' : 'Notes are hidden from public'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowNotes(!showNotes)}
              disabled={!isPublic}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                showNotes && isPublic ? 'bg-accent' : 'bg-border'
              } ${!isPublic ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  showNotes && isPublic ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {!isPublic && (
            <p className="text-sm text-text-muted bg-accent-soft px-3 py-2 rounded-lg">
              💡 Enable public profile to share your anime list with others
            </p>
          )}
        </div>

        {/* Share Link */}
        {isPublic && (
          <div className="p-5 bg-surface border border-border rounded-xl space-y-3">
            <h2 className="font-semibold text-text-primary">Share Your List</h2>
            <div className="flex gap-2">
              <div className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-sm text-text-muted truncate">
                {window.location.origin}/u/{profile.username}
              </div>
              <Button variant="secondary" onClick={copyShareLink}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </Button>
            </div>
          </div>
        )}

        {/* Save Button */}
        <div className="flex items-center gap-4">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={16} className="animate-spin mr-1" /> : null}
            Save Changes
          </Button>
          
          {message && (
            <p className={`text-sm ${message.type === 'success' ? 'text-green-500' : 'text-red-500'}`}>
              {message.text}
            </p>
          )}
        </div>
      </div>
      </div>
    </div>
  )
}
