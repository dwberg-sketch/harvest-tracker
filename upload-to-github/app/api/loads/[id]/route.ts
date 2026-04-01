import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid load ID' }, { status: 400 })
    }

    const load = db.prepare('SELECT * FROM loads WHERE id = ?').get(id)
    if (!load) {
      return NextResponse.json({ error: 'Load not found' }, { status: 404 })
    }

    const body = await request.json()
    const { trailer_number, company, notes } = body

    if (!trailer_number || !company) {
      return NextResponse.json(
        { error: 'trailer_number and company are required' },
        { status: 400 }
      )
    }

    db.prepare(
      'UPDATE loads SET trailer_number = ?, company = ?, notes = ? WHERE id = ?'
    ).run(trailer_number.trim(), company.trim(), notes?.trim() || null, id)

    const updated = db.prepare('SELECT * FROM loads WHERE id = ?').get(id)
    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update load' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid load ID' }, { status: 400 })
    }

    const load = db.prepare('SELECT * FROM loads WHERE id = ?').get(id)
    if (!load) {
      return NextResponse.json({ error: 'Load not found' }, { status: 404 })
    }

    db.prepare('DELETE FROM loads WHERE id = ?').run(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete load' }, { status: 500 })
  }
}
