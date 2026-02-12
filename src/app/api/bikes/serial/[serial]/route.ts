import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ serial: string }> }) {
  try {
    const { serial } = await params
    const db = getDatabase()
    const bike = await db.bikes.getBySerialNumber(serial)
    if (!bike) return NextResponse.json({ error: 'Bike not found' }, { status: 404 })
    const customer = await db.customers.getById(bike.customer_id)
    return NextResponse.json({ bike, customer })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch bike' }, { status: 500 })
  }
}
