import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    const bike = await db.bikes.getById(id)
    if (!bike) return NextResponse.json({ error: 'Bike not found' }, { status: 404 })
    return NextResponse.json(bike)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch bike' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    const body = await request.json()
    const bike = await db.bikes.update(id, body)
    return NextResponse.json(bike)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update bike' }, { status: 500 })
  }
}
