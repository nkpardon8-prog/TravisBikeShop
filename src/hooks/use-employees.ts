'use client'

import { useState, useEffect } from 'react'
import type { Employee } from '@/types'

export function useEmployees(activeOnly = true) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/employees')
      .then(res => res.json())
      .then(data => {
        if (activeOnly) {
          setEmployees(data.filter((e: Employee) => e.active !== false))
        } else {
          setEmployees(data)
        }
      })
      .catch(() => setEmployees([]))
      .finally(() => setLoading(false))
  }, [activeOnly])

  const technicians = employees.filter(e => e.role === 'technician')

  return { employees, technicians, loading }
}
