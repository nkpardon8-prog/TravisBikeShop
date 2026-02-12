import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const db = getDatabase()
    const body = await request.json()
    const item = await db.lineItems.create(body)
    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    console.error('Failed to create line item:', error)
    return NextResponse.json({ error: 'Failed to create line item' }, { status: 500 })
  }
}
