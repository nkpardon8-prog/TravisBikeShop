'use client'

import { useState, useEffect, useCallback } from 'react'
import type { WorkOrderWithDetails, CreateWorkOrder, WorkOrderFilters } from '@/types'

export function useWorkOrders(filters?: WorkOrderFilters) {
  const [workOrders, setWorkOrders] = useState<WorkOrderWithDetails[]>([])
  const [loading, setLoading] = useState(false)

  const fetchWorkOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters?.status_id) params.set('status_id', filters.status_id)
      if (filters?.technician_id) params.set('technician_id', filters.technician_id)
      if (filters?.location_id) params.set('location_id', filters.location_id)
      if (filters?.date_start) params.set('date_start', filters.date_start)
      if (filters?.date_end) params.set('date_end', filters.date_end)
      if (filters?.type) params.set('type', filters.type)
      if (filters?.payment_status) params.set('payment_status', filters.payment_status)
      if (filters?.limit) params.set('limit', String(filters.limit))
      const res = await fetch(`/api/work-orders?${params}`)
      const data = await res.json()
      setWorkOrders(data)
    } catch (err) {
      console.error('Failed to fetch work orders:', err)
    } finally {
      setLoading(false)
    }
  }, [filters?.status_id, filters?.technician_id, filters?.location_id, filters?.date_start, filters?.date_end, filters?.type, filters?.payment_status, filters?.limit])

  useEffect(() => {
    fetchWorkOrders()
  }, [fetchWorkOrders])

  const createWorkOrder = async (data: CreateWorkOrder): Promise<WorkOrderWithDetails> => {
    const res = await fetch('/api/work-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to create work order')
    return res.json()
  }

  return { workOrders, loading, fetchWorkOrders, createWorkOrder }
}

export function useWorkOrder(id: number | null) {
  const [workOrder, setWorkOrder] = useState<WorkOrderWithDetails | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchWorkOrder = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/work-orders/${id}`)
      if (!res.ok) throw new Error('Not found')
      const data = await res.json()
      setWorkOrder(data)
    } catch {
      setWorkOrder(null)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchWorkOrder()
  }, [fetchWorkOrder])

  const updateWorkOrder = async (data: Partial<WorkOrderWithDetails>) => {
    if (!id) return
    const res = await fetch(`/api/work-orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update')
    await fetchWorkOrder()
  }

  return { workOrder, loading, fetchWorkOrder, updateWorkOrder }
}
