import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid season ID' }, { status: 400 })
    }

    const season = db.prepare('SELECT * FROM seasons WHERE id = ?').get(id)
    if (!season) {
      return NextResponse.json({ error: 'Season not found' }, { status: 404 })
    }

    db.prepare('DELETE FROM seasons WHERE id = ?').run(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete season' }, { status: 500 })
  }
}
