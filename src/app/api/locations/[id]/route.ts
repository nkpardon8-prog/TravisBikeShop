import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const db = getDatabase()
    const body = await request.json()
    const location = await db.locations.update(id, body)
    return NextResponse.json(location)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: 'Failed to update location', details: message }, { status: 500 })
  }
}
