import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const seasonId = searchParams.get('season_id')

    if (!seasonId) {
      return NextResponse.json({ error: 'season_id is required' }, { status: 400 })
    }

    const id = parseInt(seasonId, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid season_id' }, { status: 400 })
    }

    const total = (
      db
        .prepare('SELECT COUNT(*) as count FROM loads WHERE season_id = ?')
        .get(id) as { count: number }
    ).count

    const today = new Date().toISOString().split('T')[0]
    const loadsToday = (
      db
        .prepare(
          "SELECT COUNT(*) as count FROM loads WHERE season_id = ? AND date(logged_at) = date(?)"
        )
        .get(id, today) as { count: number }
    ).count

    const topTrailerRow = db
      .prepare(
        'SELECT trailer_number, COUNT(*) as count FROM loads WHERE season_id = ? GROUP BY trailer_number ORDER BY count DESC LIMIT 1'
      )
      .get(id) as { trailer_number: string; count: number } | undefined

    const topCompanyRow = db
      .prepare(
        'SELECT company, COUNT(*) as count FROM loads WHERE season_id = ? GROUP BY company ORDER BY count DESC LIMIT 1'
      )
      .get(id) as { company: string; count: number } | undefined

    const loadsPerDay = db
      .prepare(
        "SELECT date(logged_at) as date, COUNT(*) as count FROM loads WHERE season_id = ? GROUP BY date(logged_at) ORDER BY date ASC"
      )
      .all(id) as { date: string; count: number }[]

    const loadsByCompany = db
      .prepare(
        'SELECT company, COUNT(*) as count FROM loads WHERE season_id = ? GROUP BY company ORDER BY count DESC'
      )
      .all(id) as { company: string; count: number }[]

    const loadsByTrailer = db
      .prepare(
        'SELECT trailer_number, COUNT(*) as count FROM loads WHERE season_id = ? GROUP BY trailer_number ORDER BY count DESC'
      )
      .all(id) as { trailer_number: string; count: number }[]

    return NextResponse.json({
      total_loads: total,
      loads_today: loadsToday,
      top_trailer: topTrailerRow?.trailer_number || null,
      top_company: topCompanyRow?.company || null,
      loads_per_day: loadsPerDay,
      loads_by_company: loadsByCompany,
      loads_by_trailer: loadsByTrailer,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}
