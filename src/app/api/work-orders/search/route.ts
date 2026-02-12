import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const db = getDatabase()
    const url = new URL(request.url)
    const results = await db.workOrders.search({
      search: url.searchParams.get('q') || undefined,
      status_id: url.searchParams.get('status_id') || undefined,
      technician_id: url.searchParams.get('technician_id') || undefined,
      location_id: url.searchParams.get('location_id') || undefined,
      date_start: url.searchParams.get('date_start') || undefined,
      date_end: url.searchParams.get('date_end') || undefined,
      limit: parseInt(url.searchParams.get('limit') || '50'),
      offset: parseInt(url.searchParams.get('offset') || '0'),
    })
    return NextResponse.json(results)
  } catch (error) {
    console.error('Search failed:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
