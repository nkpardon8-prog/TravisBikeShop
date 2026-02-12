import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const db = getDatabase()
    const body = await request.json()
    const employee = await db.employees.update(id, body)
    return NextResponse.json(employee)
  } catch (error) {
    console.error('Failed to update employee:', error)
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 })
  }
}
