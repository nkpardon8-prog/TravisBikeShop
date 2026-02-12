'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Customer, CreateCustomer } from '@/types'

export function useCustomers(autoLoad = true) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(false)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/customers?limit=500')
      const data = await res.json()
      setCustomers(data)
    } catch (err) {
      console.error('Failed to fetch customers:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (autoLoad) fetchCustomers()
  }, [autoLoad, fetchCustomers])

  const createCustomer = async (data: CreateCustomer): Promise<Customer> => {
    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to create customer')
    const customer = await res.json()
    setCustomers(prev => [customer, ...prev])
    return customer
  }

  const updateCustomer = async (id: string, data: Partial<Customer>): Promise<Customer> => {
    const res = await fetch(`/api/customers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update customer')
    const customer = await res.json()
    setCustomers(prev => prev.map(c => c.id === id ? customer : c))
    return customer
  }

  const searchCustomers = async (query: string): Promise<Customer[]> => {
    const res = await fetch(`/api/customers/search?q=${encodeURIComponent(query)}`)
    if (!res.ok) return []
    return res.json()
  }

  return { customers, loading, fetchCustomers, createCustomer, updateCustomer, searchCustomers }
}

export function useCustomer(id: string | null) {
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    fetch(`/api/customers/${id}`)
      .then(res => res.json())
      .then(setCustomer)
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false))
  }, [id])

  return { customer, loading }
}
