import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const db = getDatabase()
    const body = await request.json()
    const bike = await db.bikes.create(body)
    return NextResponse.json(bike, { status: 201 })
  } catch (error) {
    console.error('Failed to create bike:', error)
    return NextResponse.json({ error: 'Failed to create bike' }, { status: 500 })
  }
}
