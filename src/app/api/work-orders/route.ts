import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const db = getDatabase()
    const url = new URL(request.url)
    const filters = {
      status_id: url.searchParams.get('status_id') || undefined,
      technician_id: url.searchParams.get('technician_id') || undefined,
      location_id: url.searchParams.get('location_id') || undefined,
      customer_id: url.searchParams.get('customer_id') || undefined,
      bike_id: url.searchParams.get('bike_id') || undefined,
      type: url.searchParams.get('type') || undefined,
      payment_status: url.searchParams.get('payment_status') || undefined,
      date_start: url.searchParams.get('date_start') || undefined,
      date_end: url.searchParams.get('date_end') || undefined,
      limit: parseInt(url.searchParams.get('limit') || '100'),
      offset: parseInt(url.searchParams.get('offset') || '0'),
    }
    const workOrders = await db.workOrders.list(filters)
    return NextResponse.json(workOrders)
  } catch (error) {
    console.error('Failed to fetch work orders:', error)
    return NextResponse.json({ error: 'Failed to fetch work orders' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = getDatabase()
    const body = await request.json()
    const wo = await db.workOrders.create(body)
    return NextResponse.json(wo, { status: 201 })
  } catch (error) {
    console.error('Failed to create work order:', error)
    return NextResponse.json({ error: 'Failed to create work order' }, { status: 500 })
  }
}
