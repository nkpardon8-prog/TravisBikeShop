import { NextRequest, NextResponse } from 'next/server'
import { getDbMode } from '@/lib/db'
import fs from 'fs'
import path from 'path'

export async function GET() {
  const mode = getDbMode()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  // Mask the service role key
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  const maskedServiceKey = serviceRoleKey
    ? serviceRoleKey.slice(0, 10) + '...' + serviceRoleKey.slice(-4)
    : ''

  return NextResponse.json({
    mode,
    supabase_url: supabaseUrl,
    supabase_anon_key: supabaseAnonKey ? supabaseAnonKey.slice(0, 10) + '...' + supabaseAnonKey.slice(-4) : '',
    supabase_service_role_key: maskedServiceKey,
    has_supabase_url: !!supabaseUrl,
    has_supabase_anon_key: !!supabaseAnonKey,
    has_supabase_service_role_key: !!serviceRoleKey,
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { mode, supabase_url, supabase_anon_key, supabase_service_role_key } = body

    // Validate mode
    if (mode !== 'sqlite' && mode !== 'supabase') {
      return NextResponse.json({ error: 'Mode must be "sqlite" or "supabase"' }, { status: 400 })
    }

    // If switching to supabase, require all keys
    if (mode === 'supabase') {
      if (!supabase_url || !supabase_anon_key || !supabase_service_role_key) {
        return NextResponse.json({ error: 'All Supabase credentials are required for Supabase mode' }, { status: 400 })
      }
    }

    // Write to .env.local
    const envPath = path.join(process.cwd(), '.env.local')
    const authSecret = process.env.AUTH_SECRET || 'travis-bike-shop-dev-secret-change-in-production'

    const envContent = `# Database Mode: "supabase" or "sqlite"
DB_MODE=${mode}

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=${supabase_url || ''}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${supabase_anon_key || ''}
SUPABASE_SERVICE_ROLE_KEY=${supabase_service_role_key || ''}

# Auth Secret (for local JWT signing in SQLite mode)
AUTH_SECRET=${authSecret}
`

    fs.writeFileSync(envPath, envContent, 'utf-8')

    return NextResponse.json({
      success: true,
      message: `Configuration saved. Restart the server to apply changes (DB mode: ${mode}).`,
    })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save configuration' }, { status: 500 })
  }
}
