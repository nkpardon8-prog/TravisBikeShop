'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/components/auth/auth-provider'
import { Calendar, ClipboardList, Users, Search, Settings, UserCog } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/calendar', label: 'Schedule', icon: Calendar, roles: ['admin', 'service_advisor', 'technician', 'salesperson'] },
  { href: '/work-orders/new', label: 'New Work Order', icon: ClipboardList, roles: ['admin', 'service_advisor'] },
  { href: '/customers', label: 'Customers', icon: Users, roles: ['admin', 'service_advisor', 'technician', 'salesperson'] },
  { href: '/search', label: 'Search', icon: Search, roles: ['admin', 'service_advisor', 'technician', 'salesperson'] },
]

const adminItems = [
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/employees', label: 'Employees', icon: UserCog },
]

function BikeGearIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="8" />
      <line x1="12" y1="4" x2="12" y2="1" />
      <line x1="12" y1="23" x2="12" y2="20" />
      <line x1="4" y1="12" x2="1" y2="12" />
      <line x1="23" y1="12" x2="20" y2="12" />
      <line x1="6.34" y1="6.34" x2="4.22" y2="4.22" />
      <line x1="19.78" y1="19.78" x2="17.66" y2="17.66" />
      <line x1="6.34" y1="17.66" x2="4.22" y2="19.78" />
      <line x1="19.78" y1="4.22" x2="17.66" y2="6.34" />
    </svg>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const { session } = useAuth()

  return (
    <aside className="w-64 bg-[#1a1a2e] flex flex-col h-full shrink-0 sidebar-texture">
      {/* Logo */}
      <div className="h-16 flex items-center px-5 border-b border-white/10">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-[#e85d04] flex items-center justify-center shadow-lg shadow-[#e85d04]/20 group-hover:shadow-[#e85d04]/40 transition-shadow">
            <BikeGearIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-base text-white tracking-tight">Travis</span>
            <span className="text-[10px] text-[#b8b5ad] block -mt-1 tracking-widest uppercase">Bike Shop</span>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems
          .filter(item => !session || item.roles.includes(session.role))
          .map(item => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-[#e85d04]/15 text-[#e85d04] shadow-sm'
                    : 'text-[#b8b5ad] hover:bg-white/5 hover:text-white'
                )}
              >
                <item.icon className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-[#e85d04]')} />
                {item.label}
                {isActive && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#e85d04] status-dot-active" />
                )}
              </Link>
            )
          })}

        {/* Admin Section */}
        {session?.role === 'admin' && (
          <>
            <div className="pt-5 pb-2">
              <div className="chain-divider mx-3 mb-3" />
              <p className="px-3 text-[10px] font-semibold text-[#6b6a7a] uppercase tracking-[0.15em]">
                Admin
              </p>
            </div>
            {adminItems.map(item => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                    isActive
                      ? 'bg-[#e85d04]/15 text-[#e85d04] shadow-sm'
                      : 'text-[#b8b5ad] hover:bg-white/5 hover:text-white'
                  )}
                >
                  <item.icon className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-[#e85d04]')} />
                  {item.label}
                </Link>
              )
            })}
          </>
        )}
      </nav>

      {/* User info at bottom */}
      {session && (
        <div className="px-4 py-3 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#e85d04]/20 flex items-center justify-center">
              <span className="text-xs font-bold text-[#e85d04]">
                {session.employee_name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{session.employee_name}</p>
              <p className="text-[10px] text-[#6b6a7a] capitalize">{session.role.replace('_', ' ')}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
