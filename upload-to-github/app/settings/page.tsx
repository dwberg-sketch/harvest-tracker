'use client'

import { useState, useEffect } from 'react'

interface Season {
  id: number
  name: string
  created_at: string
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function SettingsPage() {
  const [seasons, setSeasons] = useState<Season[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState<Season | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadSeasons()
  }, [])

  async function loadSeasons() {
    try {
      const res = await fetch('/api/seasons')
      const data = await res.json()
      setSeasons(data)
    } catch {
      setError('Failed to load seasons')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    setCreateError('')
    try {
      const res = await fetch('/api/seasons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create season')
      }
      const created = await res.json()
      setSeasons(prev => [created, ...prev])
      setNewName('')
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setCreating(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/seasons/${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete season')
      setSeasons(prev => prev.filter(s => s.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch {
      // keep dialog open, user can retry
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-4">
      <h1 className="font-heading text-4xl text-charcoal mb-6">Settings</h1>

      {/* Create new season */}
      <div className="bg-white rounded-2xl border border-border p-5 mb-6">
        <h2 className="font-semibold text-charcoal text-lg mb-4">Create New Season</h2>
        <form onSubmit={handleCreate} className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="e.g. Harvest 2026"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            className="w-full rounded-xl border border-border px-4 py-3 text-base text-charcoal bg-white outline-none transition-all min-h-[48px]
              focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          {createError && (
            <p className="text-red-500 text-sm">{createError}</p>
          )}
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="w-full bg-accent text-white font-semibold text-base rounded-xl py-3 min-h-[48px]
              transition-all active:scale-[0.98] active:brightness-95
              disabled:opacity-60 disabled:cursor-not-allowed hover:brightness-105"
          >
            {creating ? 'Creating...' : 'Create Season'}
          </button>
        </form>
      </div>

      {/* Seasons list */}
      <div className="bg-white rounded-2xl border border-border overflow-hidden">
        <h2 className="font-semibold text-charcoal text-lg px-5 pt-5 pb-3">Seasons</h2>
        {loading ? (
          <p className="text-muted px-5 pb-5">Loading...</p>
        ) : error ? (
          <p className="text-red-500 px-5 pb-5">{error}</p>
        ) : seasons.length === 0 ? (
          <p className="text-muted px-5 pb-5">No seasons yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {seasons.map(season => (
              <li key={season.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-medium text-charcoal">{season.name}</p>
                  <p className="text-muted text-sm">{formatDate(season.created_at)}</p>
                </div>
                <button
                  onClick={() => setDeleteTarget(season)}
                  className="flex items-center justify-center w-10 h-10 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors active:scale-95"
                  aria-label={`Delete ${season.name}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 flex flex-col gap-4">
            <h3 className="font-heading text-xl text-charcoal">Delete Season?</h3>
            <p className="text-muted text-sm leading-relaxed">
              Deleting <span className="font-medium text-charcoal">&ldquo;{deleteTarget.name}&rdquo;</span> will permanently delete all loads in it. This cannot be undone.
            </p>
            <div className="flex gap-3 mt-1">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-border py-3 text-charcoal font-medium transition-all active:scale-[0.98] hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-red-500 text-white font-medium py-3 transition-all active:scale-[0.98] hover:bg-red-600 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
