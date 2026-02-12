import type { IDatabase } from './types'
import { SQLiteDatabase } from './sqlite/adapter'
import { SupabaseDatabase } from './supabase/adapter'

let _db: IDatabase | null = null

export function getDatabase(): IDatabase {
  if (_db) return _db

  const mode = process.env.DB_MODE || 'sqlite'
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  const useSupabase = mode === 'supabase' && !!supabaseUrl && !!supabaseKey

  if (useSupabase) {
    _db = new SupabaseDatabase()
  } else {
    _db = new SQLiteDatabase()
  }

  return _db
}

export function getDbMode(): 'sqlite' | 'supabase' {
  const mode = process.env.DB_MODE || 'sqlite'
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return (mode === 'supabase' && !!supabaseUrl && !!supabaseKey) ? 'supabase' : 'sqlite'
}

export { type IDatabase } from './types'
