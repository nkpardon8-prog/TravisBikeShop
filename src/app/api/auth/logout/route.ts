import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDatabase } from '@/lib/db'

export async function POST() {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value

  if (token) {
    const db = getDatabase()
    await db.auth.logout(token)
  }

  cookieStore.delete('auth_token')
  return NextResponse.json({ ok: true })
}
