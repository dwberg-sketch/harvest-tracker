'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'

const LoadsPerDay = dynamic(() => import('@/components/charts/LoadsPerDay'), { ssr: false })
const LoadsByCompany = dynamic(() => import('@/components/charts/LoadsByCompany'), { ssr: false })
const LoadsByTrailer = dynamic(() => import('@/components/charts/LoadsByTrailer'), { ssr: false })

interface Season {
  id: number
  name: string
  created_at: string
}

interface Load {
  id: number
  season_id: number
  trailer_number: string
  company: string
  notes: string | null
  logged_at: string
  created_at: string
}

interface Stats {
  total_loads: number
  loads_today: number
  top_trailer: string | null
  top_company: string | null
  loads_per_day: { date: string; count: number }[]
  loads_by_company: { company: string; count: number }[]
  loads_by_trailer: { trailer_number: string; count: number }[]
}

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function DashboardPage() {
  const [seasons, setSeasons] = useState<Season[]>([])
  const [seasonId, setSeasonId] = useState<string>('')
  const [stats, setStats] = useState<Stats | null>(null)
  const [loads, setLoads] = useState<Load[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Edit/delete state — populated in Step 9
  const [deleteTarget, setDeleteTarget] = useState<Load | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [editTarget, setEditTarget] = useState<Load | null>(null)

  useEffect(() => {
    fetch('/api/seasons')
      .then(r => r.json())
      .then((data: Season[]) => {
        setSeasons(data)
        if (data.length > 0) setSeasonId(String(data[0].id))
      })
      .catch(() => setError('Failed to load seasons'))
  }, [])

  const loadData = useCallback(async (sid: string) => {
    if (!sid) return
    setLoading(true)
    setError('')
    try {
      const [statsRes, loadsRes] = await Promise.all([
        fetch(`/api/stats?season_id=${sid}`),
        fetch(`/api/loads?season_id=${sid}`),
      ])
      const [statsData, loadsData] = await Promise.all([statsRes.json(), loadsRes.json()])
      setStats(statsData)
      setLoads(loadsData)
    } catch {
      setError('Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData(seasonId)
  }, [seasonId, loadData])

  function handleExportCSV() {
    const seasonName = seasons.find(s => String(s.id) === seasonId)?.name || 'Season'
    const rows = [
      ['Date/Time', 'Trailer #', 'Company', 'Notes', 'Season'],
      ...loads.map(l => [
        formatDateTime(l.logged_at),
        l.trailer_number,
        l.company,
        l.notes || '',
        seasonName,
      ]),
    ]
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${seasonName.replace(/\s+/g, '-')}-loads.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await fetch(`/api/loads/${deleteTarget.id}`, { method: 'DELETE' })
      setDeleteTarget(null)
      loadData(seasonId)
    } catch {
      // keep dialog open
    } finally {
      setDeleting(false)
    }
  }

  const selectedSeason = seasons.find(s => String(s.id) === seasonId)

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-4">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <h1 className="font-heading text-4xl text-charcoal">Dashboard</h1>
        <button
          onClick={handleExportCSV}
          disabled={!loads.length}
          className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-white text-sm font-medium text-charcoal
            hover:bg-gray-50 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Export CSV
        </button>
      </div>

      {/* Season filter */}
      <div className="mb-6">
        <select
          value={seasonId}
          onChange={e => setSeasonId(e.target.value)}
          className="w-full rounded-xl border border-border px-4 py-3 text-base text-charcoal bg-white outline-none
            focus:border-accent focus:ring-2 focus:ring-accent/20 appearance-none min-h-[48px]"
        >
          {seasons.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      {/* Summary cards */}
      {stats && (
        <div className="grid grid-cols-2 gap-3 mb-8">
          {[
            { label: 'Total Loads', value: stats.total_loads },
            { label: 'Loads Today', value: stats.loads_today },
            { label: 'Top Trailer', value: stats.top_trailer || '—' },
            { label: 'Top Company', value: stats.top_company || '—' },
          ].map(card => (
            <div key={card.label} className="bg-white rounded-2xl border border-border p-4">
              <p className="text-muted text-xs font-medium uppercase tracking-wide mb-1">{card.label}</p>
              <p className="font-heading text-2xl text-charcoal leading-tight truncate">{card.value}</p>
            </div>
          ))}
        </div>
      )}

      {loading && <p className="text-muted text-sm text-center py-8">Loading...</p>}

      {!loading && stats && (
        <>
          {/* Charts */}
          <div className="flex flex-col gap-8 mb-8">
            <div className="bg-white rounded-2xl border border-border p-4">
              <h2 className="font-semibold text-charcoal mb-4">Loads Per Day</h2>
              <LoadsPerDay data={stats.loads_per_day} />
            </div>
            <div className="bg-white rounded-2xl border border-border p-4">
              <h2 className="font-semibold text-charcoal mb-4">Loads by Company</h2>
              <LoadsByCompany data={stats.loads_by_company} />
            </div>
            <div className="bg-white rounded-2xl border border-border p-4">
              <h2 className="font-semibold text-charcoal mb-4">Loads by Trailer</h2>
              <LoadsByTrailer data={stats.loads_by_trailer} />
            </div>
          </div>

          {/* Load log table */}
          <div className="bg-white rounded-2xl border border-border overflow-hidden">
            <h2 className="font-semibold text-charcoal px-4 pt-4 pb-3">All Loads</h2>
            {loads.length === 0 ? (
              <p className="text-muted text-sm px-4 pb-4">No loads logged yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-t border-border bg-gray-50/60">
                      <th className="text-left px-4 py-2.5 text-muted font-medium whitespace-nowrap">Date/Time</th>
                      <th className="text-left px-4 py-2.5 text-muted font-medium whitespace-nowrap">Trailer #</th>
                      <th className="text-left px-4 py-2.5 text-muted font-medium whitespace-nowrap">Company</th>
                      <th className="text-left px-4 py-2.5 text-muted font-medium">Notes</th>
                      <th className="px-4 py-2.5 text-muted font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loads.map((load, i) => (
                      <tr key={load.id} className={`border-t border-border ${i % 2 === 0 ? '' : 'bg-gray-50/40'}`}>
                        <td className="px-4 py-3 text-charcoal whitespace-nowrap">{formatDateTime(load.logged_at)}</td>
                        <td className="px-4 py-3 font-medium text-charcoal whitespace-nowrap">{load.trailer_number}</td>
                        <td className="px-4 py-3 text-charcoal whitespace-nowrap">{load.company}</td>
                        <td className="px-4 py-3 text-muted max-w-[140px] truncate">{load.notes || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setEditTarget(load)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-accent hover:bg-accent/10 transition-colors"
                              aria-label="Edit"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => setDeleteTarget(load)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-red-500 hover:bg-red-50 transition-colors"
                              aria-label="Delete"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                <path d="M10 11v6M14 11v6" />
                                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 flex flex-col gap-4">
            <h3 className="font-heading text-xl text-charcoal">Delete Load?</h3>
            <p className="text-muted text-sm leading-relaxed">
              Are you sure you want to delete this load? This cannot be undone.
            </p>
            <div className="flex gap-3">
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

      {/* Edit modal — built in Step 9 */}
      {editTarget && (
        <EditModal
          load={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => { setEditTarget(null); loadData(seasonId) }}
        />
      )}
    </div>
  )
}

function EditModal({ load, onClose, onSaved }: { load: Load; onClose: () => void; onSaved: () => void }) {
  const [trailerNumber, setTrailerNumber] = useState(load.trailer_number)
  const [company, setCompany] = useState(load.company)
  const [notes, setNotes] = useState(load.notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!trailerNumber.trim() || !company.trim()) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/loads/${load.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trailer_number: trailerNumber.trim(), company: company.trim(), notes: notes.trim() || null }),
      })
      if (!res.ok) throw new Error('Failed to save')
      onSaved()
    } catch {
      setError('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 flex flex-col gap-4">
        <h3 className="font-heading text-xl text-charcoal">Edit Load</h3>
        <p className="text-muted text-xs">{formatDateTime(load.logged_at)}</p>
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-charcoal">Trailer Number</label>
            <input
              value={trailerNumber}
              onChange={e => setTrailerNumber(e.target.value)}
              className="rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 min-h-[48px]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-charcoal">Company</label>
            <select
              value={company}
              onChange={e => setCompany(e.target.value)}
              className="rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 min-h-[48px] appearance-none bg-white"
            >
              <option value="Twin City Foods">Twin City Foods</option>
              <option value="Quincy Foods">Quincy Foods</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-charcoal">Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              className="rounded-xl border border-border px-4 py-3 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 resize-none"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex gap-3 mt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-border py-3 text-charcoal font-medium hover:bg-gray-50 active:scale-[0.98] transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-accent text-white font-medium py-3 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
