import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getDatabase } from '@/lib/db'

export async function GET() {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value

  if (!token) {
    return NextResponse.json({ session: null })
  }

  const db = getDatabase()
  const session = await db.auth.validateSession(token)

  if (!session) {
    cookieStore.delete('auth_token')
    return NextResponse.json({ session: null })
  }

  return NextResponse.json({ session })
}
