'use client'

import { useState, useMemo, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Calendar, Plus, MapPin } from 'lucide-react'
import { useWorkOrders } from '@/hooks/use-work-orders'
import { useEmployees } from '@/hooks/use-employees'
import { useLocations } from '@/hooks/use-locations'
import { useAuth } from '@/components/auth/auth-provider'
import { formatTime } from '@/lib/format'
import type { WorkOrderWithDetails, WorkOrderFilters } from '@/types'

type ViewMode = 'day' | 'week' | 'month'

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7)

function formatDateForApi(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

function startOfWeek(d: Date): Date {
  const r = new Date(d)
  r.setDate(r.getDate() - r.getDay())
  return r
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function getMonthDays(year: number, month: number): Date[] {
  const first = new Date(year, month, 1)
  const start = startOfWeek(first)
  const days: Date[] = []
  for (let i = 0; i < 42; i++) days.push(addDays(start, i))
  return days
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView] = useState<ViewMode>('day')
  const [selectedLocationId, setSelectedLocationId] = useState<string>('')
  const { locations } = useLocations()
  const { technicians } = useEmployees()
  const { session } = useAuth()

  // Default to user's assigned location, or first location
  useEffect(() => {
    if (locations.length > 0 && !selectedLocationId) {
      if (session?.location_id) {
        setSelectedLocationId(session.location_id)
      } else {
        setSelectedLocationId(locations[0].id)
      }
    }
  }, [locations, session, selectedLocationId])

  const selectedLocation = useMemo(
    () => locations.find(l => l.id === selectedLocationId),
    [locations, selectedLocationId]
  )

  // Filter technicians by selected location
  const locationTechnicians = useMemo(
    () => technicians.filter(t => !t.location_id || t.location_id === selectedLocationId),
    [technicians, selectedLocationId]
  )

  const dateRange = useMemo(() => {
    if (view === 'day') {
      return { start: formatDateForApi(currentDate), end: formatDateForApi(addDays(currentDate, 1)) }
    } else if (view === 'week') {
      const ws = startOfWeek(currentDate)
      return { start: formatDateForApi(ws), end: formatDateForApi(addDays(ws, 7)) }
    } else {
      const ms = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
      const me = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
      return { start: formatDateForApi(ms), end: formatDateForApi(addDays(me, 1)) }
    }
  }, [currentDate, view])

  const filters: WorkOrderFilters = useMemo(() => ({
    date_start: dateRange.start,
    date_end: dateRange.end,
    location_id: selectedLocationId || undefined,
    limit: 500,
  }), [dateRange, selectedLocationId])

  const { workOrders, loading } = useWorkOrders(filters)

  const navigate = useCallback((dir: number) => {
    setCurrentDate(d => {
      if (view === 'day') return addDays(d, dir)
      if (view === 'week') return addDays(d, dir * 7)
      return new Date(d.getFullYear(), d.getMonth() + dir, 1)
    })
  }, [view])

  const dateLabel = useMemo(() => {
    if (view === 'day') return currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    if (view === 'week') {
      const ws = startOfWeek(currentDate)
      return `${ws.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${addDays(ws, 6).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
    }
    return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }, [currentDate, view])

  // Group WOs by technician for day view
  const techColumns = useMemo(() => {
    const cols: { id: string; name: string; wos: WorkOrderWithDetails[] }[] = []
    const techMap = new Map<string, WorkOrderWithDetails[]>()
    workOrders.forEach(wo => {
      const key = wo.assigned_technician_id || '__unassigned'
      if (!techMap.has(key)) techMap.set(key, [])
      techMap.get(key)!.push(wo)
    })
    locationTechnicians.forEach(t => {
      cols.push({ id: t.id, name: t.name, wos: techMap.get(t.id) || [] })
      techMap.delete(t.id)
    })
    const unassigned = techMap.get('__unassigned') || []
    if (unassigned.length > 0 || cols.length === 0) {
      cols.push({ id: '__unassigned', name: 'Unassigned', wos: unassigned })
    }
    for (const [key, wos] of techMap) {
      if (key !== '__unassigned') cols.push({ id: key, name: 'Other', wos })
    }
    return cols
  }, [workOrders, locationTechnicians])

  // Group WOs by date for week/month view
  const wosByDate = useMemo(() => {
    const map = new Map<string, WorkOrderWithDetails[]>()
    workOrders.forEach(wo => {
      const date = wo.scheduled_start ? formatDateForApi(new Date(wo.scheduled_start)) : formatDateForApi(new Date(wo.created_at))
      if (!map.has(date)) map.set(date, [])
      map.get(date)!.push(wo)
    })
    return map
  }, [workOrders])

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Location Tabs */}
      {locations.length > 0 && (
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1.5 no-print overflow-x-auto">
          {locations.filter(l => l.active).map(loc => (
            <button
              key={loc.id}
              onClick={() => setSelectedLocationId(loc.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap
                ${selectedLocationId === loc.id
                  ? 'bg-[#e85d04] text-white shadow-sm shadow-[#e85d04]/20'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
            >
              <MapPin className={`h-3.5 w-3.5 ${selectedLocationId === loc.id ? 'text-white' : 'text-gray-400'}`} />
              {loc.name}
            </button>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="h-6 w-6 text-[#e85d04]" />
              {selectedLocation?.name || 'Schedule'}
            </h1>
            {selectedLocation && (selectedLocation.address || selectedLocation.city) && (
              <p className="text-xs text-gray-400 ml-8">
                {[selectedLocation.address, selectedLocation.city, selectedLocation.state].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          <div className="flex items-center bg-white border border-gray-200 rounded-lg ml-2">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-50 rounded-l-lg"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 text-sm font-medium hover:bg-gray-50 border-x border-gray-200">Today</button>
            <button onClick={() => navigate(1)} className="p-2 hover:bg-gray-50 rounded-r-lg"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <span className="text-sm font-medium text-gray-700">{dateLabel}</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-gray-200 rounded-lg">
            {(['day', 'week', 'month'] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 text-sm font-medium capitalize ${view === v ? 'bg-[#e85d04] text-white' : 'text-gray-600 hover:bg-gray-50'} first:rounded-l-lg last:rounded-r-lg`}>
                {v}
              </button>
            ))}
          </div>

          <Link href={`/work-orders/new${selectedLocationId ? `?location=${selectedLocationId}` : ''}`} className="flex items-center gap-2 px-4 py-2 bg-[#e85d04] text-white text-sm font-medium rounded-lg hover:bg-[#d45304]">
            <Plus className="h-4 w-4" /> New WO
          </Link>
        </div>
      </div>

      {loading && <div className="text-center py-8 text-gray-400 animate-pulse">Loading schedule...</div>}

      {/* Day View */}
      {!loading && view === 'day' && (
        <div className="flex-1 overflow-x-auto bg-white rounded-xl border border-gray-200">
          <div className="flex min-w-max">
            {/* Time gutter */}
            <div className="w-16 shrink-0 border-r border-gray-200 pt-10">
              {HOURS.map(h => (
                <div key={h} className="h-16 text-xs text-gray-400 text-right pr-2 -mt-2">
                  {h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`}
                </div>
              ))}
            </div>

            {techColumns.map(col => (
              <div key={col.id} className="w-60 shrink-0 border-r border-gray-200 last:border-r-0">
                <div className="h-10 px-3 flex items-center justify-between bg-gray-50 border-b border-gray-200 sticky top-0">
                  <span className="text-xs font-semibold text-gray-700 truncate">{col.name}</span>
                  <span className="text-xs text-gray-400 bg-gray-200 rounded-full px-1.5">{col.wos.length}</span>
                </div>
                <div className="relative">
                  {HOURS.map(h => <div key={h} className="h-16 border-b border-gray-50" />)}
                  {col.wos.map(wo => {
                    const start = wo.scheduled_start ? new Date(wo.scheduled_start) : null
                    const end = wo.scheduled_end ? new Date(wo.scheduled_end) : null
                    const topH = start ? start.getHours() + start.getMinutes() / 60 : 9
                    const endH = end ? end.getHours() + end.getMinutes() / 60 : topH + 1
                    const top = Math.max((topH - 7) * 64, 0)
                    const height = Math.max((endH - topH) * 64, 48)
                    return (
                      <Link key={wo.id} href={`/work-orders/${wo.id}`}
                        className="absolute left-1 right-1 rounded-lg p-2 overflow-hidden hover:ring-2 hover:ring-[#e85d04] transition-shadow cursor-pointer"
                        style={{ top: `${top}px`, height: `${height}px`, backgroundColor: (wo.status?.color_hex || '#3B82F6') + '20', borderLeft: `3px solid ${wo.status?.color_hex || '#3B82F6'}` }}
                      >
                        <div className="text-xs font-bold text-gray-900 truncate">#{wo.id}</div>
                        <div className="text-xs text-gray-600 truncate">{wo.customer?.first_name} {wo.customer?.last_name}</div>
                        {start && <div className="text-[10px] text-gray-400">{formatTime(start)}</div>}
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Week View */}
      {!loading && view === 'week' && (
        <div className="flex-1 overflow-auto bg-white rounded-xl border border-gray-200">
          <div className="grid grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => {
              const day = addDays(startOfWeek(currentDate), i)
              const dateStr = formatDateForApi(day)
              const dayWOs = wosByDate.get(dateStr) || []
              const today = isSameDay(day, new Date())
              return (
                <div key={i} className="border-r border-gray-200 last:border-r-0 min-h-[400px]">
                  <div className={`px-3 py-2 border-b border-gray-200 ${today ? 'bg-[#e85d04]/10' : 'bg-gray-50'}`}>
                    <div className="text-xs text-gray-500">{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div className={`text-lg font-semibold ${today ? 'text-[#e85d04]' : 'text-gray-900'}`}>{day.getDate()}</div>
                  </div>
                  <div className="p-1 space-y-1">
                    {dayWOs.map(wo => (
                      <Link key={wo.id} href={`/work-orders/${wo.id}`}
                        className="block p-2 rounded-lg hover:ring-1 hover:ring-[#e85d04]/50 text-xs"
                        style={{ backgroundColor: (wo.status?.color_hex || '#3B82F6') + '15', borderLeft: `3px solid ${wo.status?.color_hex || '#3B82F6'}` }}
                      >
                        <div className="font-semibold text-gray-900">#{wo.id}</div>
                        <div className="text-gray-600 truncate">{wo.customer?.first_name} {wo.customer?.last_name}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Month View */}
      {!loading && view === 'month' && (
        <div className="flex-1 overflow-auto bg-white rounded-xl border border-gray-200">
          <div className="grid grid-cols-7">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 text-center">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {getMonthDays(currentDate.getFullYear(), currentDate.getMonth()).map((day, i) => {
              const dateStr = formatDateForApi(day)
              const dayWOs = wosByDate.get(dateStr) || []
              const isCur = day.getMonth() === currentDate.getMonth()
              const today = isSameDay(day, new Date())
              return (
                <div key={i} className={`min-h-[100px] border-b border-r border-gray-100 p-1 ${!isCur ? 'bg-gray-50' : ''}`}>
                  <div className={`text-xs font-medium mb-1 px-1 ${today ? 'text-[#e85d04]' : isCur ? 'text-gray-700' : 'text-gray-300'}`}>{day.getDate()}</div>
                  {dayWOs.slice(0, 3).map(wo => (
                    <Link key={wo.id} href={`/work-orders/${wo.id}`}
                      className="block px-1.5 py-0.5 mb-0.5 rounded text-xs truncate hover:opacity-80"
                      style={{ backgroundColor: (wo.status?.color_hex || '#3B82F6') + '25', color: wo.status?.color_hex || '#3B82F6' }}
                    >
                      #{wo.id} {wo.customer?.last_name}
                    </Link>
                  ))}
                  {dayWOs.length > 3 && <div className="text-xs text-gray-400 px-1">+{dayWOs.length - 3} more</div>}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
