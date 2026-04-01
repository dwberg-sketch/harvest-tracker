import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const seasons = db.prepare('SELECT * FROM seasons ORDER BY created_at DESC').all()
    return NextResponse.json(seasons)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch seasons' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name } = body

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json({ error: 'Season name is required' }, { status: 400 })
    }

    const result = db.prepare('INSERT INTO seasons (name) VALUES (?)').run(name.trim())
    const season = db.prepare('SELECT * FROM seasons WHERE id = ?').get(result.lastInsertRowid)
    return NextResponse.json(season, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create season' }, { status: 500 })
  }
}
