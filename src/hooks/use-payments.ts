'use client'

import type { CreatePayment, Payment } from '@/types'

export function usePayments() {
  const addPayment = async (data: CreatePayment): Promise<Payment> => {
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to record payment')
    return res.json()
  }

  return { addPayment }
}
