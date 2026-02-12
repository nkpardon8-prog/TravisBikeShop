'use client'

import { useState, useEffect } from 'react'
import type { WorkOrderStatusConfig } from '@/types'

export function useStatuses() {
  const [statuses, setStatuses] = useState<WorkOrderStatusConfig[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/statuses')
      .then(res => res.json())
      .then(setStatuses)
      .catch(() => setStatuses([]))
      .finally(() => setLoading(false))
  }, [])

  return { statuses, loading }
}
