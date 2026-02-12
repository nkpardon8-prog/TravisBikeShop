'use client'

import { useState, useEffect } from 'react'
import type { Location } from '@/types'

export function useLocations() {
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/locations')
      .then(res => res.json())
      .then(setLocations)
      .catch(() => setLocations([]))
      .finally(() => setLoading(false))
  }, [])

  return { locations, loading }
}
