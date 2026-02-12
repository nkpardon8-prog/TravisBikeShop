'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search, Filter } from 'lucide-react'
import { useSearch } from '@/hooks/use-search'
import { useStatuses } from '@/hooks/use-statuses'
import { useEmployees } from '@/hooks/use-employees'
import { useLocations } from '@/hooks/use-locations'
import { StatusBadge } from '@/components/shared/status-badge'
import { EmptyState } from '@/components/shared/empty-state'
import { useDebounce } from '@/hooks/use-debounce'
import { formatCurrency, formatDate } from '@/lib/format'

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState({ status_id: '', technician_id: '', location_id: '', date_start: '', date_end: '' })
  const debouncedQuery = useDebounce(query, 300)

  const { results, loading, search } = useSearch()
  const { statuses } = useStatuses()
  const { technicians } = useEmployees()
  const { locations } = useLocations()

  const handleSearch = (q: string) => {
    setQuery(q)
    if (q.length >= 2 || filters.status_id || filters.technician_id) {
      search(q, filters)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    if (query.length >= 2 || next.status_id || next.technician_id) {
      search(query, next)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    search(query, filters)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
        <Search className="h-7 w-7" />
        Search
      </h1>

      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search by WO #, customer name, serial number, or technician..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
            autoFocus
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-3 border rounded-lg text-sm font-medium ${
            showFilters ? 'bg-[#e85d04]/10 border-[#e85d04]/50 text-[#d45304]' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Filter className="h-4 w-4" />
          Filters
        </button>
      </form>

      {/* Filters */}
      {showFilters && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
              <select value={filters.status_id} onChange={e => handleFilterChange('status_id', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">All</option>
                {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Technician</label>
              <select value={filters.technician_id} onChange={e => handleFilterChange('technician_id', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">All</option>
                {technicians.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Location</label>
              <select value={filters.location_id} onChange={e => handleFilterChange('location_id', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">All</option>
                {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
              <input type="date" value={filters.date_start} onChange={e => handleFilterChange('date_start', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
              <input type="date" value={filters.date_end} onChange={e => handleFilterChange('date_end', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="animate-pulse text-gray-400">Searching...</div>
        </div>
      ) : results.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">WO #</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Bike / Serial</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Technician</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Balance</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Scheduled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {results.map(r => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3">
                    <Link href={`/work-orders/${r.id}`} className="font-medium text-[#e85d04] hover:underline">
                      #{r.id}
                    </Link>
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-900">{r.customer_name}</td>
                  <td className="px-6 py-3">
                    <div className="text-sm text-gray-700">{r.bike_info || '—'}</div>
                    {r.serial_number && <div className="text-xs text-gray-400 font-mono">{r.serial_number}</div>}
                  </td>
                  <td className="px-6 py-3">
                    <StatusBadge name={r.status_name} color={r.status_color} size="sm" />
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-600">{r.technician_name || '—'}</td>
                  <td className="px-6 py-3 text-sm text-gray-600 capitalize">{r.type.replace('_', ' ')}</td>
                  <td className="px-6 py-3 text-sm text-right font-medium text-gray-900">{formatCurrency(r.balance)}</td>
                  <td className="px-6 py-3 text-sm text-gray-500">{r.scheduled_start ? formatDate(r.scheduled_start) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : query.length >= 2 ? (
        <div className="bg-white rounded-xl border border-gray-200">
          <EmptyState icon={Search} title="No results" description="Try a different search term or adjust your filters." />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200">
          <EmptyState icon={Search} title="Search work orders" description="Enter a search term to find work orders by customer name, WO number, serial number, or technician." />
        </div>
      )}
    </div>
  )
}
