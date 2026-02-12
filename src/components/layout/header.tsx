'use client'

import { useAuth } from '@/components/auth/auth-provider'
import { LogOut, Database, HardDrive, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function Header() {
  const { session, logout } = useAuth()
  const [dbMode, setDbMode] = useState<string>('sqlite')
  const router = useRouter()

  useEffect(() => {
    fetch('/api/admin/config')
      .then(r => r.json())
      .then(data => setDbMode(data.mode || 'sqlite'))
      .catch(() => {})
  }, [])

  return (
    <header className="h-14 bg-white/80 backdrop-blur-sm border-b border-[#e2ddd3] flex items-center justify-between px-6 shrink-0 relative">
      {/* Subtle top accent */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#e85d04]/30 to-transparent" />

      {/* Left: Quick search */}
      <button
        onClick={() => router.push('/search')}
        className="flex items-center gap-3 px-3 py-1.5 bg-[#f0ede6] rounded-lg hover:bg-[#e8e4dc] transition-colors group"
      >
        <Search className="h-3.5 w-3.5 text-[#9a9590] group-hover:text-[#e85d04] transition-colors" />
        <span className="text-sm text-[#9a9590]">Search...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] text-[#b8b5ad] bg-white rounded border border-[#e2ddd3] font-mono">
          <span>⌘</span>K
        </kbd>
      </button>

      {/* Right: DB mode + Logout */}
      <div className="flex items-center gap-3">
        {/* DB Mode Badge */}
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium tracking-wide
          ${dbMode === 'supabase'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
            : 'bg-amber-50 text-amber-700 border border-amber-200/70'}`}
        >
          {dbMode === 'supabase' ? <Database className="h-3 w-3" /> : <HardDrive className="h-3 w-3" />}
          {dbMode === 'supabase' ? 'Cloud' : 'Local'}
        </div>

        {/* Logout */}
        {session && (
          <button
            onClick={logout}
            className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#9a9590] hover:text-[#e85d04] rounded-lg hover:bg-[#f0ede6] transition-colors"
            title="Logout"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        )}
      </div>
    </header>
  )
}
