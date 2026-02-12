import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    const wo = await db.workOrders.getById(parseInt(id))
    if (!wo) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })
    const lineItems = await db.lineItems.getByWorkOrderId(wo.id)
    const payments = await db.payments.getByWorkOrderId(wo.id)
    const notes = await db.notes.getByWorkOrderId(wo.id)
    return NextResponse.json({ ...wo, line_items: lineItems, payments, notes })
  } catch (error) {
    console.error('Failed to fetch work order:', error)
    return NextResponse.json({ error: 'Failed to fetch work order' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    const body = await request.json()
    const wo = await db.workOrders.update(parseInt(id), body)
    return NextResponse.json(wo)
  } catch (error) {
    console.error('Failed to update work order:', error)
    return NextResponse.json({ error: 'Failed to update work order' }, { status: 500 })
  }
}
