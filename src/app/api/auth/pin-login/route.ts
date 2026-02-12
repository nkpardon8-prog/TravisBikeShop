import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/db'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    const { employee_id, pin } = await request.json()

    if (!employee_id || !pin) {
      return NextResponse.json({ error: 'Employee ID and PIN are required' }, { status: 400 })
    }

    const db = getDatabase()
    const session = await db.auth.login(employee_id, pin)

    // Set auth cookie
    const cookieStore = await cookies()
    cookieStore.set('auth_token', session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    })

    return NextResponse.json({
      employee_id: session.employee_id,
      employee_name: session.employee_name,
      role: session.role,
      location_id: session.location_id,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login failed'
    return NextResponse.json({ error: message }, { status: 401 })
  }
}
