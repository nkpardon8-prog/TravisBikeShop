import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const type = url.searchParams.get('type') || 'supabase'

  const filename = type === 'sqlite' ? 'schema.sql' : 'supabase-schema.sql'
  const schemaPath = path.join(process.cwd(), 'src', 'lib', 'db', 'migrations', filename)

  if (!fs.existsSync(schemaPath)) {
    return NextResponse.json({ error: 'Schema file not found' }, { status: 404 })
  }

  const content = fs.readFileSync(schemaPath, 'utf-8')

  // If requesting as download
  if (url.searchParams.get('download') === 'true') {
    return new NextResponse(content, {
      headers: {
        'Content-Type': 'application/sql',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  }

  // Return as JSON with content
  return NextResponse.json({ filename, content })
}
