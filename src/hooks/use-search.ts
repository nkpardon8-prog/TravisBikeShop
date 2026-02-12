'use client'

import { useState, useCallback } from 'react'
import type { SearchResult } from '@/types'

export function useSearch() {
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)

  const search = useCallback(async (query: string, filters?: {
    status_id?: string
    technician_id?: string
    location_id?: string
    date_start?: string
    date_end?: string
  }) => {
    if (!query && !filters?.status_id && !filters?.technician_id) {
      setResults([])
      return
    }
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (filters?.status_id) params.set('status_id', filters.status_id)
      if (filters?.technician_id) params.set('technician_id', filters.technician_id)
      if (filters?.location_id) params.set('location_id', filters.location_id)
      if (filters?.date_start) params.set('date_start', filters.date_start)
      if (filters?.date_end) params.set('date_end', filters.date_end)
      const res = await fetch(`/api/work-orders/search?${params}`)
      const data = await res.json()
      setResults(data)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  return { results, loading, search }
}
