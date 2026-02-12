'use client'

import type { WorkOrderNote } from '@/types'

export function useNotes() {
  const addNote = async (data: { work_order_id: number; content: string; is_internal: boolean; created_by?: string | null }): Promise<WorkOrderNote> => {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to add note')
    return res.json()
  }

  return { addNote }
}
