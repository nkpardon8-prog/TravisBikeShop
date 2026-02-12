'use client'

import type { CreateLineItem, LineItem } from '@/types'

export function useLineItems() {
  const addLineItem = async (data: CreateLineItem): Promise<LineItem> => {
    const res = await fetch('/api/line-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to add line item')
    return res.json()
  }

  const updateLineItem = async (id: string, data: Partial<LineItem>): Promise<LineItem> => {
    const res = await fetch(`/api/line-items/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update line item')
    return res.json()
  }

  const deleteLineItem = async (id: string): Promise<void> => {
    const res = await fetch(`/api/line-items/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete line item')
  }

  return { addLineItem, updateLineItem, deleteLineItem }
}
