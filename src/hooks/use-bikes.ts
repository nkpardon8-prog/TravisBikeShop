'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Bike, CreateBike } from '@/types'

export function useBikes(customerId: string | null) {
  const [bikes, setBikes] = useState<Bike[]>([])
  const [loading, setLoading] = useState(false)

  const fetchBikes = useCallback(async () => {
    if (!customerId) { setBikes([]); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/bikes/customer/${customerId}`)
      const data = await res.json()
      setBikes(data)
    } catch (err) {
      console.error('Failed to fetch bikes:', err)
    } finally {
      setLoading(false)
    }
  }, [customerId])

  useEffect(() => {
    fetchBikes()
  }, [fetchBikes])

  const createBike = async (data: CreateBike): Promise<Bike> => {
    const res = await fetch('/api/bikes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to create bike')
    const bike = await res.json()
    setBikes(prev => [bike, ...prev])
    return bike
  }

  const updateBike = async (id: string, data: Partial<Bike>): Promise<Bike> => {
    const res = await fetch(`/api/bikes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update bike')
    const bike = await res.json()
    setBikes(prev => prev.map(b => b.id === id ? bike : b))
    return bike
  }

  return { bikes, loading, fetchBikes, createBike, updateBike }
}

export function useBikeBySerial(serial: string | null) {
  const [bike, setBike] = useState<(Bike & { customer?: { first_name: string; last_name: string } }) | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!serial) return
    setLoading(true)
    fetch(`/api/bikes/serial/${encodeURIComponent(serial)}`)
      .then(res => res.ok ? res.json() : null)
      .then(setBike)
      .catch(() => setBike(null))
      .finally(() => setLoading(false))
  }, [serial])

  return { bike, loading }
}
