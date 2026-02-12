import { NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET() {
  try {
    const db = getDatabase()
    const employees = await db.employees.getAll(true)
    // Only return safe fields for the login dropdown
    const safe = employees.map(e => ({
      id: e.id,
      name: e.name,
      role: e.role,
      location_id: e.location_id,
    }))
    return NextResponse.json(safe)
  } catch (error) {
    console.error('Failed to fetch employees:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: 'Failed to fetch employees', details: message }, { status: 500 })
  }
}
