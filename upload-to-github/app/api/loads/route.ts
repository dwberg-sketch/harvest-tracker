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

    const loads = db
      .prepare('SELECT * FROM loads WHERE season_id = ? ORDER BY logged_at DESC')
      .all(id)
    return NextResponse.json(loads)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch loads' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { season_id, trailer_number, company, notes } = body

    if (!season_id || !trailer_number || !company) {
      return NextResponse.json(
        { error: 'season_id, trailer_number, and company are required' },
        { status: 400 }
      )
    }

    const season = db.prepare('SELECT id FROM seasons WHERE id = ?').get(season_id)
    if (!season) {
      return NextResponse.json({ error: 'Season not found' }, { status: 404 })
    }

    const result = db
      .prepare(
        'INSERT INTO loads (season_id, trailer_number, company, notes) VALUES (?, ?, ?, ?)'
      )
      .run(season_id, trailer_number.trim(), company.trim(), notes?.trim() || null)

    const load = db.prepare('SELECT * FROM loads WHERE id = ?').get(result.lastInsertRowid)
    return NextResponse.json(load, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create load' }, { status: 500 })
  }
}
