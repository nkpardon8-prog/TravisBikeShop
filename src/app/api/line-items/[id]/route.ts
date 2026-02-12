import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    const body = await request.json()
    const item = await db.lineItems.update(id, body)
    return NextResponse.json(item)
  } catch (error) {
    console.error('Failed to update line item:', error)
    return NextResponse.json({ error: 'Failed to update line item' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    await db.lineItems.delete(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete line item:', error)
    return NextResponse.json({ error: 'Failed to delete line item' }, { status: 500 })
  }
}
