'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { JikanAnime, AnimeListEntry, ListStatus, RATING_OPTIONS, Rating } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Check, Plus, Loader2, ChevronDown } from 'lucide-react'
import Link from 'next/link'

interface AddToListButtonProps {
  anime: JikanAnime
  isLoggedIn: boolean
  existingEntry: AnimeListEntry | null
}

const STATUS_OPTIONS: { value: ListStatus; label: string; emoji: string }[] = [
  { value: 'watching', label: 'Watching', emoji: '👁️' },
  { value: 'planning', label: 'Planning', emoji: '📋' },
  { value: 'completed', label: 'Completed', emoji: '✅' },
  { value: 'dropped', label: 'Dropped', emoji: '❌' },
]

// Custom Dropdown Component
interface DropdownProps<T extends string | null> {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; emoji: string }[]
  placeholder?: string
}

function CustomDropdown<T extends string | null>({ value, onChange, options, placeholder }: DropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const selectedOption = options.find(o => o.value === value)
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={dropdownRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-full h-12 px-4 flex items-center justify-between gap-2
          bg-gradient-to-b from-white/10 to-white/5
          hover:from-white/15 hover:to-white/10
          border-2 rounded-xl cursor-pointer
          transition-all duration-200 ease-out
          ${isOpen 
            ? 'border-accent shadow-lg shadow-accent/20' 
            : 'border-white/20 hover:border-white/40'
          }
        `}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg w-6 flex-shrink-0 text-center">{selectedOption?.emoji || '⭐'}</span>
          <span className="text-white font-medium text-sm truncate">
            {selectedOption?.label || placeholder || 'Select...'}
          </span>
        </div>
        <ChevronDown 
          size={16} 
          className={`text-white/70 transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div 
          className="
            absolute top-full left-0 mt-2 z-50
            min-w-[180px] w-max max-w-[280px]
            bg-[#1a1a2e] backdrop-blur-xl
            border-2 border-white/20 rounded-xl
            shadow-2xl shadow-black/50
            overflow-hidden
            animate-in fade-in slide-in-from-top-2 duration-200
          "
        >
          {options.map((option, index) => (
            <button
              key={option.value || 'null'}
              type="button"
              onClick={() => {
                onChange(option.value)
                setIsOpen(false)
              }}
              className={`
                w-full h-11 px-4 flex items-center gap-3
                transition-all duration-150 text-left
                ${option.value === value 
                  ? 'bg-accent/20 text-white' 
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
                }
                ${index !== options.length - 1 ? 'border-b border-white/10' : ''}
              `}
            >
              <span className="text-lg w-6 flex-shrink-0 text-center">{option.emoji}</span>
              <span className="font-medium text-sm whitespace-nowrap">{option.label}</span>
              {option.value === value && (
                <Check size={16} className="ml-auto flex-shrink-0 text-accent" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function AddToListButton({ anime, isLoggedIn, existingEntry }: AddToListButtonProps) {
  const [status, setStatus] = useState<ListStatus>(existingEntry?.status || 'planning')
  const [rating, setRating] = useState<Rating>(existingEntry?.rating || null)
  const [notes, setNotes] = useState(existingEntry?.notes || '')
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  if (!isLoggedIn) {
    return (
      <Link href="/login">
        <Button size="sm" className="gap-1.5">
          <Plus size={14} />
          Add to List
        </Button>
      </Link>
    )
  }

  const handleChange = (field: 'status' | 'rating' | 'notes', value: unknown) => {
    if (field === 'status') setStatus(value as ListStatus)
    if (field === 'rating') setRating(value as Rating)
    if (field === 'notes') setNotes(value as string)
    setHasChanges(true)
  }

  const handleSave = async () => {
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    const entryData = {
      user_id: user.id,
      mal_id: anime.mal_id,
      title: anime.title,
      image_url: anime.images.jpg.image_url,
      status,
      rating,
      notes: notes || null,
      total_episodes: anime.episodes,
      updated_at: new Date().toISOString(),
    }

    if (existingEntry) {
      await supabase
        .from('anime_list')
        .update(entryData)
        .eq('id', existingEntry.id)
    } else {
      await supabase
        .from('anime_list')
        .insert(entryData)
    }

    setSaved(true)
    setHasChanges(false)
    setLoading(false)
    router.refresh()
    
    setTimeout(() => setSaved(false), 2000)
  }

  // Transform RATING_OPTIONS to match our dropdown format
  const ratingOptionsWithEmoji = [
    { value: null as Rating, label: 'Select Rating', emoji: '⭐' },
    ...RATING_OPTIONS.map(r => ({ 
      value: r.value as Rating, 
      label: r.label, 
      emoji: r.emoji 
    }))
  ]

  return (
    <div className="flex flex-col gap-4 w-full">
        {/* Top Row: Status, Rating, and Save Button */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
            {/* Status Dropdown */}
            <div className="flex-1 min-w-[160px]">
              <CustomDropdown
                value={status}
                onChange={(val) => handleChange('status', val)}
                options={STATUS_OPTIONS}
              />
            </div>

            {/* Rating Dropdown */}
            <div className="flex-1 min-w-[160px]">
              <CustomDropdown
                value={rating}
                onChange={(val) => handleChange('rating', val)}
                options={ratingOptionsWithEmoji}
                placeholder="Select Rating"
              />
            </div>

            {/* Save Button */}
            <div className="w-full md:w-auto">
                <Button 
                    size="md"
                    onClick={handleSave} 
                    disabled={loading || (!hasChanges && !!existingEntry)}
                    className={`w-full md:w-32 h-12 rounded-xl font-bold shadow-lg transition-all duration-300 ${
                        saved 
                        ? 'bg-green-500 hover:bg-green-600 text-white shadow-green-500/20' 
                        : hasChanges
                        ? 'bg-accent hover:bg-accent/90 text-white shadow-accent/20'
                        : 'bg-surface hover:bg-surface/80 text-text-muted'
                    }`}
                >
                    {loading ? (
                        <Loader2 size={18} className="animate-spin" />
                    ) : saved ? (
                        <span className="flex items-center gap-2">
                             <Check size={18} />
                             Saved
                        </span>
                    ) : existingEntry ? (
                        hasChanges ? 'Update' : 'Saved'
                    ) : (
                        <span className="flex items-center gap-2">
                            <Plus size={18} />
                            Add
                        </span>
                    )}
                </Button>
            </div>
        </div>

        {/* Bottom Row: Notes Input (Full Width) */}
        <div className="w-full">
          <input
            type="text"
            value={notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            placeholder="✍️  Add a personal note about this anime... (optional)"
            className="
              w-full h-12 px-4
              bg-gradient-to-b from-white/10 to-white/5
              hover:from-white/15 hover:to-white/10
              border-2 border-white/20 hover:border-white/40
              focus:border-accent focus:shadow-lg focus:shadow-accent/20
              rounded-xl text-white placeholder:text-white/40
              transition-all duration-200 text-sm
              outline-none
            "
          />
        </div>
    </div>
  )
}
