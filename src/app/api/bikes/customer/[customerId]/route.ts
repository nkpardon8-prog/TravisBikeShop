import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ customerId: string }> }) {
  try {
    const { customerId } = await params
    const db = getDatabase()
    const bikes = await db.bikes.getByCustomerId(customerId)
    return NextResponse.json(bikes)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch bikes' }, { status: 500 })
  }
}
