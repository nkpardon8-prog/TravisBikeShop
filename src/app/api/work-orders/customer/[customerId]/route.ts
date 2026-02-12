import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ customerId: string }> }) {
  try {
    const { customerId } = await params
    const db = getDatabase()
    const workOrders = await db.workOrders.getByCustomerId(customerId)
    return NextResponse.json(workOrders)
  } catch (error) {
    console.error('Failed to fetch work orders:', error)
    return NextResponse.json({ error: 'Failed to fetch work orders' }, { status: 500 })
  }
}
