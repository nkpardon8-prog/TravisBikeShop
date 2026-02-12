import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  try {
    const { supabase_url, supabase_anon_key } = await request.json()

    if (!supabase_url || !supabase_anon_key) {
      return NextResponse.json({ error: 'URL and anon key required' }, { status: 400 })
    }

    // Try to connect and query
    const supabase = createClient(supabase_url, supabase_anon_key)

    // Simple health check - try to fetch from a system endpoint
    const { error } = await supabase.from('work_order_status_config').select('count').limit(1)

    if (error) {
      // If table doesn't exist, that's expected for a fresh project
      if (error.code === '42P01') {
        return NextResponse.json({
          success: true,
          message: 'Connection successful. Database tables not found — run the Supabase schema SQL first.',
          tables_exist: false,
        })
      }
      return NextResponse.json({
        success: false,
        error: `Connection error: ${error.message}`,
      }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      message: 'Connection successful. Database tables found.',
      tables_exist: true,
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Connection test failed',
    }, { status: 500 })
  }
}
