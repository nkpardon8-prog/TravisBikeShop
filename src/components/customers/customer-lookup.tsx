'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { useDebounce } from '@/hooks/use-debounce'
import type { Customer } from '@/types'

interface CustomerLookupProps {
  value: Customer | null
  onChange: (customer: Customer | null) => void
}

export function CustomerLookup({ value, onChange }: CustomerLookupProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Customer[]>([])
  const [open, setOpen] = useState(false)
  const debouncedQuery = useDebounce(query, 250)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (debouncedQuery.length < 2) { setResults([]); return }
    fetch(`/api/customers/search?q=${encodeURIComponent(debouncedQuery)}&limit=10`)
      .then(r => r.json())
      .then(setResults)
      .catch(() => setResults([]))
  }, [debouncedQuery])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  if (value) {
    return (
      <div className="flex items-center justify-between px-3 py-2 bg-[#e85d04]/10 border border-[#e85d04]/30 rounded-lg">
        <span className="text-sm font-medium text-[#d45304]">{value.first_name} {value.last_name}</span>
        <button onClick={() => onChange(null)} className="p-0.5 hover:bg-[#e85d04]/20 rounded">
          <X className="h-4 w-4 text-[#e85d04]" />
        </button>
      </div>
    )
  }

  return (
    <div ref={ref} className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      <input
        type="text"
        value={query}
        onChange={e => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder="Search customers..."
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
      />
      {open && results.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {results.map(c => (
            <button
              key={c.id}
              onClick={() => { onChange(c); setQuery(''); setOpen(false) }}
              className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0"
            >
              <div className="font-medium text-gray-900">{c.first_name} {c.last_name}</div>
              {(c.email || c.phone) && (
                <div className="text-xs text-gray-500 mt-0.5">{c.email || c.phone}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
