'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { LogIn } from 'lucide-react'

interface EmployeeOption {
  id: string
  name: string
  role: string
}

// Pre-computed spoke coordinates to avoid hydration mismatch from Math.cos/sin
const SPOKES = Array.from({ length: 12 }).map((_, i) => {
  const angle = (i * 30 * Math.PI) / 180
  return {
    x1: Math.round((40 + 6 * Math.cos(angle)) * 100) / 100,
    y1: Math.round((40 + 6 * Math.sin(angle)) * 100) / 100,
    x2: Math.round((40 + 35 * Math.cos(angle)) * 100) / 100,
    y2: Math.round((40 + 35 * Math.sin(angle)) * 100) / 100,
  }
})

function BikeWheelIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className}>
      <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="2" opacity="0.3" />
      <circle cx="40" cy="40" r="28" stroke="currentColor" strokeWidth="1.5" opacity="0.2" />
      <circle cx="40" cy="40" r="6" stroke="currentColor" strokeWidth="2" opacity="0.4" />
      {SPOKES.map((s, i) => (
        <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="currentColor" strokeWidth="0.75" opacity="0.15" />
      ))}
    </svg>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/employees')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setEmployees(data)
      })
      .catch(() => {})
  }, [])

  const handlePinDigit = (digit: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + digit)
      setError('')
    }
  }

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1))
  }

  const handleSubmit = useCallback(async (employeeId: string, pinValue: string) => {
    if (!employeeId) {
      setError('Select an employee')
      return
    }
    if (pinValue.length < 4) {
      setError('PIN must be at least 4 digits')
      return
    }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/pin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employee_id: employeeId, pin: pinValue }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Login failed')
      }

      // Login successful — cookie is set by the server, redirect to dashboard
      router.push('/calendar')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
      setPin('')
    } finally {
      setLoading(false)
    }
  }, [router])

  const selectedEmp = employees.find(e => e.id === selectedEmployee)

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#1a1a2e] p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <BikeWheelIcon className="absolute -top-20 -right-20 w-80 h-80 text-[#e85d04]" />
        <BikeWheelIcon className="absolute -bottom-32 -left-32 w-96 h-96 text-white" />
        <div className="absolute top-1/3 left-1/4 w-2 h-2 rounded-full bg-[#e85d04]/20" />
        <div className="absolute top-2/3 right-1/3 w-1.5 h-1.5 rounded-full bg-[#e85d04]/15" />
        <div className="absolute bottom-1/4 left-1/3 w-1 h-1 rounded-full bg-white/10" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl bg-[#e85d04] items-center justify-center mb-4 shadow-xl shadow-[#e85d04]/30">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
              <circle cx="12" cy="12" r="3" />
              <circle cx="12" cy="12" r="8" />
              <line x1="12" y1="4" x2="12" y2="1" />
              <line x1="12" y1="23" x2="12" y2="20" />
              <line x1="4" y1="12" x2="1" y2="12" />
              <line x1="23" y1="12" x2="20" y2="12" />
              <line x1="6.34" y1="6.34" x2="4.22" y2="4.22" />
              <line x1="19.78" y1="19.78" x2="17.66" y2="17.66" />
              <line x1="6.34" y1="17.66" x2="4.22" y2="19.78" />
              <line x1="19.78" y1="4.22" x2="17.66" y2="6.34" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Travis Bike Shop</h1>
          <p className="text-[#b8b5ad] mt-1 text-sm tracking-wider uppercase">Work Order System</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl shadow-black/20 p-7 space-y-6">
          {/* Employee Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#1a1a2e] uppercase tracking-wider mb-2">
              Who&apos;s Clocking In?
            </label>
            {employees.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {employees.map(emp => (
                  <button
                    key={emp.id}
                    onClick={() => { setSelectedEmployee(emp.id); setPin(''); setError('') }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-150 ${
                      selectedEmployee === emp.id
                        ? 'bg-[#e85d04]/10 border-2 border-[#e85d04] shadow-sm'
                        : 'bg-[#f8f7f4] border-2 border-transparent hover:border-[#e2ddd3]'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      selectedEmployee === emp.id ? 'bg-[#e85d04] text-white' : 'bg-[#e2ddd3] text-[#9a9590]'
                    }`}>
                      {emp.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </div>
                    <div>
                      <div className={`text-sm font-semibold ${selectedEmployee === emp.id ? 'text-[#1a1a2e]' : 'text-[#6b6a7a]'}`}>
                        {emp.name}
                      </div>
                      <div className="text-[10px] text-[#b8b5ad] uppercase tracking-wider">
                        {emp.role.replace('_', ' ')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-[#b8b5ad] text-sm">Loading employees...</div>
            )}
          </div>

          {/* PIN Section - only show when employee selected */}
          {selectedEmployee && (
            <>
              {/* Chain divider */}
              <div className="chain-divider" />

              <div>
                <label className="block text-xs font-semibold text-[#1a1a2e] uppercase tracking-wider mb-3 text-center">
                  Enter PIN for {selectedEmp?.name.split(' ')[0]}
                </label>

                {/* PIN Dots */}
                <div className="flex justify-center gap-3 mb-5">
                  {[0, 1, 2, 3].map(i => (
                    <div key={i} className="relative">
                      <div
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-200
                          ${i < pin.length
                            ? 'bg-[#e85d04] border-[#e85d04] scale-110 shadow-md shadow-[#e85d04]/30'
                            : i === pin.length
                              ? 'border-[#e85d04]/50 animate-pulse'
                              : 'border-[#e2ddd3]'
                          }`}
                      >
                        {i < pin.length && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PIN Pad */}
              <div className="grid grid-cols-3 gap-2.5">
                {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((digit) => (
                  <button
                    key={digit || 'empty'}
                    onClick={() => {
                      if (digit === '⌫') handleBackspace()
                      else if (digit) handlePinDigit(digit)
                    }}
                    disabled={!digit || loading}
                    className={`h-14 rounded-xl text-lg font-semibold transition-all duration-100
                      ${!digit
                        ? 'invisible'
                        : digit === '⌫'
                          ? 'bg-[#f0ede6] hover:bg-[#e8e4dc] active:bg-[#e2ddd3] text-[#9a9590] text-base'
                          : 'bg-[#f8f7f4] hover:bg-[#f0ede6] active:bg-[#e85d04] active:text-white text-[#1a1a2e] border border-[#e2ddd3] hover:border-[#c9c3b8]'
                      }
                      ${loading ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    {digit}
                  </button>
                ))}
              </div>

              {/* Enter Button */}
              <button
                onClick={() => handleSubmit(selectedEmployee, pin)}
                disabled={loading || pin.length < 4}
                className="w-full h-14 bg-[#e85d04] text-white rounded-xl text-sm font-bold uppercase tracking-wider hover:bg-[#d45304] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-150 shadow-md shadow-[#e85d04]/20 hover:shadow-lg hover:shadow-[#e85d04]/30"
              >
                <LogIn className="h-5 w-5" />
                Enter
              </button>
            </>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center gap-2 py-2">
              <div className="w-4 h-4 border-2 border-[#e85d04] border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-[#9a9590]">Verifying...</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] text-[#6b6a7a] mt-6 tracking-wider uppercase">
          Powered by Travis Bike Shop WOS
        </p>
      </div>
    </div>
  )
}
