import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const db = getDatabase()
    const url = new URL(request.url)
    const q = url.searchParams.get('q') || ''
    const limit = parseInt(url.searchParams.get('limit') || '20')
    if (!q) return NextResponse.json([])
    const customers = await db.customers.search(q, limit)
    return NextResponse.json(customers)
  } catch (error) {
    console.error('Failed to search customers:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
