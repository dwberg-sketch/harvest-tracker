'use client'

import { useState, useEffect } from 'react'

interface Season {
  id: number
  name: string
  created_at: string
}

function formatDateTime(date: Date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function LoadForm() {
  const [seasons, setSeasons] = useState<Season[]>([])
  const [seasonId, setSeasonId] = useState<string>('')
  const [trailerNumber, setTrailerNumber] = useState('')
  const [company, setCompany] = useState('Twin City Foods')
  const [notes, setNotes] = useState('')

  const [errors, setErrors] = useState<{ trailerNumber?: string; company?: string }>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const [loadsToday, setLoadsToday] = useState<number | null>(null)
  const [now, setNow] = useState(new Date())

  // Update clock every minute
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  // Fetch seasons on mount
  useEffect(() => {
    fetch('/api/seasons')
      .then(r => r.json())
      .then((data: Season[]) => {
        setSeasons(data)
        if (data.length > 0) setSeasonId(String(data[0].id))
      })
      .catch(() => {})
  }, [])

  // Fetch loads today whenever seasonId changes
  useEffect(() => {
    if (!seasonId) return
    fetch(`/api/stats?season_id=${seasonId}`)
      .then(r => r.json())
      .then(data => setLoadsToday(data.loads_today ?? null))
      .catch(() => {})
  }, [seasonId])

  function validate() {
    const errs: { trailerNumber?: string; company?: string } = {}
    if (!trailerNumber.trim()) errs.trailerNumber = 'Trailer number is required'
    if (!company.trim()) errs.company = 'Company is required'
    return errs
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})
    setSubmitError('')
    setLoading(true)

    try {
      const res = await fetch('/api/loads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          season_id: parseInt(seasonId),
          trailer_number: trailerNumber.trim(),
          company: company.trim(),
          notes: notes.trim() || undefined,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to log load')
      }
      setSuccess(true)
      setTrailerNumber('')
      setNotes('')
      // Refresh loads today
      fetch(`/api/stats?season_id=${seasonId}`)
        .then(r => r.json())
        .then(data => setLoadsToday(data.loads_today ?? null))
        .catch(() => {})
      setTimeout(() => setSuccess(false), 2000)
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-4">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-2">
          <h1 className="font-heading text-4xl text-charcoal leading-tight">Log a Load</h1>
          {loadsToday !== null && (
            <span className="mt-2 shrink-0 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-accent/10 text-accent border border-accent/20">
              {loadsToday} today
            </span>
          )}
        </div>
        <p className="text-muted text-sm mt-1">{formatDateTime(now)}</p>
      </div>

      {/* Success overlay */}
      {success && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-2xl shadow-xl px-10 py-8 flex flex-col items-center gap-3 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="text-lg font-semibold text-charcoal">Load logged!</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {/* Trailer Number */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-charcoal" htmlFor="trailer">
            Trailer Number <span className="text-accent">*</span>
          </label>
          <input
            id="trailer"
            type="text"
            inputMode="numeric"
            placeholder="e.g. T-04"
            value={trailerNumber}
            onChange={e => { setTrailerNumber(e.target.value); setErrors(prev => ({ ...prev, trailerNumber: undefined })) }}
            className={`w-full rounded-xl border px-4 py-3 text-base text-charcoal bg-white outline-none transition-all min-h-[48px]
              focus:border-accent focus:ring-2 focus:ring-accent/20
              ${errors.trailerNumber ? 'border-red-400 ring-2 ring-red-100' : 'border-border'}`}
          />
          {errors.trailerNumber && (
            <p className="text-red-500 text-sm">{errors.trailerNumber}</p>
          )}
        </div>

        {/* Company */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-charcoal" htmlFor="company">
            Company <span className="text-accent">*</span>
          </label>
          <select
            id="company"
            value={company}
            onChange={e => { setCompany(e.target.value); setErrors(prev => ({ ...prev, company: undefined })) }}
            className={`w-full rounded-xl border px-4 py-3 text-base text-charcoal bg-white outline-none transition-all min-h-[48px]
              focus:border-accent focus:ring-2 focus:ring-accent/20 appearance-none
              ${errors.company ? 'border-red-400 ring-2 ring-red-100' : 'border-border'}`}
          >
            <option value="Twin City Foods">Twin City Foods</option>
            <option value="Quincy Foods">Quincy Foods</option>
          </select>
          {errors.company && (
            <p className="text-red-500 text-sm">{errors.company}</p>
          )}
        </div>

        {/* Notes */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-charcoal" htmlFor="notes">
            Notes <span className="text-muted font-normal">(optional)</span>
          </label>
          <textarea
            id="notes"
            rows={3}
            placeholder="e.g. partial load, field 3"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="w-full rounded-xl border border-border px-4 py-3 text-base text-charcoal bg-white outline-none transition-all
              focus:border-accent focus:ring-2 focus:ring-accent/20 resize-none"
          />
        </div>

        {/* Season */}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-charcoal" htmlFor="season">
            Season <span className="text-accent">*</span>
          </label>
          {seasons.length === 0 ? (
            <p className="text-muted text-sm py-2">No seasons found. Go to Settings to create one.</p>
          ) : (
            <select
              id="season"
              value={seasonId}
              onChange={e => setSeasonId(e.target.value)}
              className="w-full rounded-xl border border-border px-4 py-3 text-base text-charcoal bg-white outline-none transition-all min-h-[48px]
                focus:border-accent focus:ring-2 focus:ring-accent/20 appearance-none"
            >
              {seasons.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
        </div>

        {/* Submit error */}
        {submitError && (
          <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-3">{submitError}</p>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={loading || seasons.length === 0}
          className="w-full bg-accent text-white font-semibold text-lg rounded-xl py-4 min-h-[56px]
            transition-all active:scale-[0.98] active:brightness-95
            disabled:opacity-60 disabled:cursor-not-allowed
            hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-accent/40"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
              Logging...
            </span>
          ) : 'Log Load'}
        </button>
      </form>
    </div>
  )
}
