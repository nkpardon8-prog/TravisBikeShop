import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const db = getDatabase()
    const url = new URL(request.url)
    const activeOnly = url.searchParams.get('active_only') !== 'false'
    const statuses = await db.statuses.getAll(activeOnly)
    return NextResponse.json(statuses)
  } catch (error) {
    console.error('Failed to fetch statuses:', error)
    return NextResponse.json({ error: 'Failed to fetch statuses' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = getDatabase()
    const body = await request.json()
    const status = await db.statuses.create(body)
    return NextResponse.json(status, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: 'Failed to create status', details: message }, { status: 500 })
  }
}
