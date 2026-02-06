'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AnimeListEntry, ListStatus, RATING_OPTIONS, Rating } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Loader2, Plus, Trash2, Edit3, X, Copy, Check, Eye, Clock, CheckCircle2, XCircle, GripVertical } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { toast } from 'sonner'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// Status configuration with colors and icons
const STATUS_CONFIG: Record<ListStatus, { label: string; color: string; bgColor: string; borderColor: string; icon: React.ReactNode }> = {
  watching: { 
    label: 'Watching', 
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    icon: <Eye size={16} className="text-blue-400" />
  },
  planning: { 
    label: 'Planning', 
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10', 
    borderColor: 'border-amber-500/30',
    icon: <Clock size={16} className="text-amber-400" />
  },
  completed: { 
    label: 'Completed', 
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    borderColor: 'border-green-500/30',
    icon: <CheckCircle2 size={16} className="text-green-400" />
  },
  dropped: { 
    label: 'Dropped', 
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
    icon: <XCircle size={16} className="text-red-400" />
  }
}

const ALL_STATUSES: ListStatus[] = ['watching', 'planning', 'completed', 'dropped']

// Sortable anime card component
function SortableAnimeCard({ 
  entry, 
  onEdit, 
  onDelete 
}: { 
  entry: AnimeListEntry
  onEdit: () => void
  onDelete: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: entry.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative bg-surface border border-border rounded-xl p-3 transition-all duration-200 hover:border-accent/50 hover:shadow-lg hover:shadow-accent/5 ${
        isDragging ? 'opacity-50 scale-95 z-50' : ''
      }`}
    >
      <div className="flex gap-3">
        {/* Drag Handle */}
        <div 
          {...attributes}
          {...listeners}
          className="flex items-center justify-center cursor-grab active:cursor-grabbing opacity-50 group-hover:opacity-100 transition-opacity"
        >
          <GripVertical size={16} className="text-text-muted" />
        </div>

        {/* Image */}
        <Link href={`/anime/${entry.mal_id}`} className="flex-shrink-0">
          <div className="relative w-14 h-[72px] rounded-lg overflow-hidden bg-background">
            {entry.image_url ? (
              <Image
                src={entry.image_url}
                alt={entry.title}
                fill
                className="object-cover"
                sizes="56px"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-text-muted text-xs">
                No img
              </div>
            )}
          </div>
        </Link>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <Link href={`/anime/${entry.mal_id}`}>
            <h3 className="font-medium text-text-primary text-sm line-clamp-2 hover:text-accent transition-colors">
              {entry.title}
            </h3>
          </Link>
          {entry.rating && (
            <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded-md bg-accent/10 text-accent">
              {RATING_OPTIONS.find(r => r.value === entry.rating)?.emoji}{' '}
              {RATING_OPTIONS.find(r => r.value === entry.rating)?.label}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-md hover:bg-background text-text-muted hover:text-text-primary transition-colors"
            title="Edit"
          >
            <Edit3 size={14} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-md hover:bg-red-500/10 text-text-muted hover:text-red-500 transition-colors"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}

// Droppable column component
function DroppableColumn({ 
  status, 
  entries,
  isOver,
  onEdit,
  onDelete
}: { 
  status: ListStatus
  entries: AnimeListEntry[]
  isOver: boolean
  onEdit: (entry: AnimeListEntry) => void
  onDelete: (id: string) => void
}) {
  const config = STATUS_CONFIG[status]
  
  return (
    <div 
      className={`rounded-2xl border-2 transition-all duration-300 flex flex-col h-full min-h-0 ${
        isOver 
          ? `${config.borderColor} ${config.bgColor} scale-[1.01] shadow-lg` 
          : 'border-border bg-surface/30'
      }`}
    >
      {/* Column Header */}
      <div className={`p-4 border-b flex-shrink-0 transition-colors ${isOver ? config.borderColor : 'border-border'}`}>
        <div className="flex items-center gap-2">
          {config.icon}
          <h2 className={`font-semibold ${config.color}`}>{config.label}</h2>
          <span className={`ml-auto px-2.5 py-0.5 rounded-full text-xs font-bold ${config.bgColor} ${config.color}`}>
            {entries.length}
          </span>
        </div>
      </div>

      {/* Cards Container */}
      <div className="p-3 space-y-2 flex-1 overflow-y-auto scrollbar-thin min-h-0">
        <SortableContext items={entries.map(e => e.id)} strategy={verticalListSortingStrategy}>
          {entries.length === 0 ? (
            <div className={`text-center py-12 rounded-xl border-2 border-dashed transition-all ${
              isOver ? `${config.borderColor} ${config.bgColor}` : 'border-border/50'
            }`}>
              <p className="text-text-muted text-sm">
                {isOver ? '✨ Drop here!' : 'Drag anime here'}
              </p>
            </div>
          ) : (
            entries.map(entry => (
              <SortableAnimeCard 
                key={entry.id} 
                entry={entry}
                onEdit={() => onEdit(entry)}
                onDelete={() => onDelete(entry.id)}
              />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  )
}

// Drag overlay card (ghost that follows cursor)
function DragOverlayCard({ entry }: { entry: AnimeListEntry }) {
  return (
    <div className="bg-surface border-2 border-accent rounded-xl p-3 shadow-2xl shadow-accent/20 scale-105 rotate-2">
      <div className="flex gap-3">
        <div className="relative w-14 h-[72px] rounded-lg overflow-hidden bg-background">
          {entry.image_url && (
            <Image src={entry.image_url} alt={entry.title} fill className="object-cover" sizes="56px" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-text-primary text-sm line-clamp-2">{entry.title}</h3>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [entries, setEntries] = useState<AnimeListEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [editingEntry, setEditingEntry] = useState<AnimeListEntry | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [user, setUser] = useState<{ email: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [activeEntry, setActiveEntry] = useState<AnimeListEntry | null>(null)
  const [overColumn, setOverColumn] = useState<ListStatus | null>(null)
  const supabase = createClient()

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  useEffect(() => {
    fetchEntries()
    fetchUser()
  }, [])

  const fetchUser = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (authUser) {
      setUser({ email: authUser.email! })
      const { data: profile } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', authUser.id)
        .single()
      setUsername(profile?.username)
    }
  }

  const fetchEntries = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('anime_list')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    if (!error && data) {
      setEntries(data)
    }
    setLoading(false)
  }

  const updateEntryStatus = async (id: string, newStatus: ListStatus) => {
    const { error } = await supabase
      .from('anime_list')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (!error) {
      setEntries(entries.map(e => e.id === id ? { ...e, status: newStatus } : e))
      const entry = entries.find(e => e.id === id)
      toast.success(`Moved "${entry?.title}" to ${STATUS_CONFIG[newStatus].label}`)
    }
  }

  const updateEntry = async (id: string, updates: Partial<AnimeListEntry>) => {
    const { error } = await supabase
      .from('anime_list')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (!error) {
      setEntries(entries.map(e => e.id === id ? { ...e, ...updates } : e))
      setEditingEntry(null)
      toast.success('Entry updated!')
    }
  }

  const deleteEntry = async (id: string) => {
    const entry = entries.find(e => e.id === id)
    const { error } = await supabase
      .from('anime_list')
      .delete()
      .eq('id', id)

    if (!error) {
      setEntries(entries.filter(e => e.id !== id))
      toast.success(`Removed "${entry?.title}" from your list`)
    }
  }

  const copyShareLink = () => {
    if (username) {
      navigator.clipboard.writeText(`${window.location.origin}/u/${username}`)
      setCopied(true)
      toast.success('Share link copied!')
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const filterByStatus = (status: ListStatus) => entries.filter(e => e.status === status)

  const handleDragStart = (event: DragStartEvent) => {
    const entry = entries.find(e => e.id === event.active.id)
    setActiveEntry(entry || null)
  }

  const handleDragOver = (event: { over: { id: string } | null }) => {
    if (event.over) {
      // Check if over a column
      const status = ALL_STATUSES.find(s => s === event.over?.id)
      if (status) {
        setOverColumn(status)
      } else {
        // Check if over an item and get its column
        const overEntry = entries.find(e => e.id === event.over?.id)
        if (overEntry) {
          setOverColumn(overEntry.status)
        }
      }
    } else {
      setOverColumn(null)
    }
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveEntry(null)
    setOverColumn(null)
    
    if (!over) return

    const activeEntry = entries.find(e => e.id === active.id)
    if (!activeEntry) return

    // Check if dropped on a column directly
    const targetStatus = ALL_STATUSES.find(s => s === over.id)
    if (targetStatus && activeEntry.status !== targetStatus) {
      updateEntryStatus(activeEntry.id, targetStatus)
      return
    }

    // Check if dropped on an item in a different column
    const overEntry = entries.find(e => e.id === over.id)
    if (overEntry && activeEntry.status !== overEntry.status) {
      updateEntryStatus(activeEntry.id, overEntry.status)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    )
  }

  return (
    <div className="h-full bg-background flex flex-col overflow-hidden">
      <main className="max-w-[1920px] mx-auto px-4 py-8 flex-1 min-h-0 flex flex-col w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 flex-shrink-0">
          <div>
            <h1 className="text-3xl font-bold text-text-primary bg-gradient-to-r from-accent to-pink-500 bg-clip-text text-transparent">
              My Anime List
            </h1>
            <p className="text-text-muted mt-1">
              {entries.length} anime in your collection • <span className="text-accent">Drag cards</span> between columns to update status
            </p>
          </div>
          <div className="flex gap-3">
            {username && (
              <Button variant="secondary" size="sm" onClick={copyShareLink} className="group">
                {copied ? <Check size={16} className="mr-2" /> : <Copy size={16} className="mr-2 group-hover:scale-110 transition-transform" />}
                {copied ? 'Copied!' : 'Share List'}
              </Button>
            )}
            <Link href="/search">
              <Button size="sm" className="group">
                <Plus size={16} className="mr-2 group-hover:rotate-90 transition-transform" /> Add Anime
              </Button>
            </Link>
          </div>
        </div>

        {/* Kanban Board with DnD */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 grid-rows-4 md:grid-rows-2 xl:grid-rows-1 gap-6 flex-1 min-h-0">
            {ALL_STATUSES.map(status => (
              <DroppableColumn
                key={status}
                status={status}
                entries={filterByStatus(status)}
                isOver={overColumn === status}
                onEdit={setEditingEntry}
                onDelete={deleteEntry}
              />
            ))}
          </div>

          <DragOverlay>
            {activeEntry ? <DragOverlayCard entry={activeEntry} /> : null}
          </DragOverlay>
        </DndContext>

        {/* Empty State */}
        {entries.length === 0 && (
          <div className="text-center py-20 mt-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-accent/20 to-pink-500/20 border border-accent/30 mb-6">
              <Plus size={32} className="text-accent" />
            </div>
            <h2 className="text-2xl font-bold text-text-primary mb-3">Your list is empty</h2>
            <p className="text-text-muted mb-8 max-w-md mx-auto">
              Start building your anime collection! Search for your favorite shows and add them to track your progress.
            </p>
            <Link href="/search">
              <Button size="lg" className="group">
                <Plus size={18} className="mr-2 group-hover:rotate-90 transition-transform" /> 
                Find Anime to Watch
              </Button>
            </Link>
          </div>
        )}
      </main>

      {/* Edit Modal */}
      {editingEntry && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-text-primary">Edit Entry</h2>
              <button onClick={() => setEditingEntry(null)} className="text-text-muted hover:text-text-primary transition-colors p-1 hover:bg-background rounded-lg">
                <X size={20} />
              </button>
            </div>

            {/* Entry Preview */}
            <div className="flex gap-4 mb-6 p-4 rounded-xl bg-background border border-border">
              {editingEntry.image_url && (
                <div className="relative w-16 h-20 rounded-lg overflow-hidden flex-shrink-0">
                  <Image src={editingEntry.image_url} alt={editingEntry.title} fill className="object-cover" sizes="64px" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-text-primary line-clamp-2">{editingEntry.title}</h3>
                <p className="text-xs text-text-muted mt-1">MAL ID: {editingEntry.mal_id}</p>
              </div>
            </div>

            <div className="space-y-5">
              {/* Status Selector */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-3">Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_STATUSES.map(status => {
                    const config = STATUS_CONFIG[status]
                    const isSelected = editingEntry.status === status
                    return (
                      <button
                        key={status}
                        onClick={() => setEditingEntry({ ...editingEntry, status })}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all ${
                          isSelected 
                            ? `${config.borderColor} ${config.bgColor}` 
                            : 'border-border hover:border-border/80 hover:bg-background'
                        }`}
                      >
                        {config.icon}
                        <span className={`font-medium ${isSelected ? config.color : 'text-text-muted'}`}>{config.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Rating Selector */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-3">Rating</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setEditingEntry({ ...editingEntry, rating: null })}
                    className={`px-4 py-2 rounded-xl border-2 text-sm font-medium transition-all ${
                      !editingEntry.rating 
                        ? 'border-accent bg-accent/10 text-accent' 
                        : 'border-border text-text-muted hover:border-border/80 hover:bg-background'
                    }`}
                  >
                    No rating
                  </button>
                  {RATING_OPTIONS.map(r => (
                    <button
                      key={r.value}
                      onClick={() => setEditingEntry({ ...editingEntry, rating: r.value })}
                      className={`px-4 py-2 rounded-xl border-2 text-sm font-medium transition-all ${
                        editingEntry.rating === r.value 
                          ? 'border-accent bg-accent/10 text-accent' 
                          : 'border-border text-text-muted hover:border-border/80 hover:bg-background'
                      }`}
                    >
                      {r.emoji} {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-3">Notes</label>
                <textarea
                  value={editingEntry.notes || ''}
                  onChange={(e) => setEditingEntry({ ...editingEntry, notes: e.target.value || null })}
                  placeholder="Add your thoughts about this anime..."
                  className="w-full h-28 px-4 py-3 bg-background border border-border rounded-xl text-text-primary placeholder:text-text-muted resize-none focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent transition-all"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <Button variant="secondary" className="flex-1" onClick={() => setEditingEntry(null)}>
                  Cancel
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={() => updateEntry(editingEntry.id, {
                    status: editingEntry.status,
                    rating: editingEntry.rating,
                    notes: editingEntry.notes
                  })}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
