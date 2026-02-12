'use client'

import { useEffect, useRef } from 'react'

interface UseRealtimeOptions {
  interval?: number
  enabled?: boolean
}

export function useRealtimePolling(callback: () => void | Promise<void>, options: UseRealtimeOptions = {}) {
  const { interval = 5000, enabled = true } = options
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    if (!enabled) return

    const timer = setInterval(() => {
      callbackRef.current()
    }, interval)

    return () => clearInterval(timer)
  }, [interval, enabled])
}
