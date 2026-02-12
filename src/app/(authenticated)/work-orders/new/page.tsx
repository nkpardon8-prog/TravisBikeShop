'use client'

import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ClipboardList, ArrowLeft } from 'lucide-react'
import { CustomerLookup } from '@/components/customers/customer-lookup'
import { CustomerForm } from '@/components/customers/customer-form'
import { BikeForm } from '@/components/bikes/bike-form'
import { useStatuses } from '@/hooks/use-statuses'
import { useLocations } from '@/hooks/use-locations'
import { useEmployees } from '@/hooks/use-employees'
import { useBikes } from '@/hooks/use-bikes'
import { useAuth } from '@/components/auth/auth-provider'
import { WORK_ORDER_TYPES, WORK_ORDER_TYPE_LABELS } from '@/lib/constants'
import type { Customer, Bike, CreateCustomer, CreateBike, CreateWorkOrder } from '@/types'

export default function NewWorkOrderPage() {
  return (
    <Suspense fallback={<div className="animate-pulse text-gray-400 text-center py-12">Loading...</div>}>
      <NewWorkOrderContent />
    </Suspense>
  )
}

function NewWorkOrderContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { session } = useAuth()
  const { statuses } = useStatuses()
  const { locations } = useLocations()
  const { employees } = useEmployees()

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [selectedBike, setSelectedBike] = useState<Bike | null>(null)
  const { bikes } = useBikes(customer?.id || null)

  const [form, setForm] = useState<Partial<CreateWorkOrder>>({
    type: 'standard',
    status_id: '',
    location_id: '',
    assigned_technician_id: '',
    bay_number: '',
    scheduled_start: '',
    scheduled_end: '',
    work_description: '',
    external_notes: '',
    internal_notes: '',
  })

  const [showNewCustomer, setShowNewCustomer] = useState(false)
  const [showNewBike, setShowNewBike] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Pre-populate from query params
  useEffect(() => {
    const customerId = searchParams.get('customer_id')
    if (customerId) {
      fetch(`/api/customers/${customerId}`)
        .then(r => r.json())
        .then(setCustomer)
        .catch(() => {})
    }
  }, [searchParams])

  // Set defaults when statuses/locations load
  useEffect(() => {
    if (statuses.length > 0 && !form.status_id) {
      const pending = statuses.find(s => s.name === 'Pending')
      if (pending) setForm(f => ({ ...f, status_id: pending.id }))
    }
  }, [statuses, form.status_id])

  useEffect(() => {
    if (locations.length > 0 && !form.location_id) {
      setForm(f => ({ ...f, location_id: locations[0].id }))
    }
  }, [locations, form.location_id])

  const technicians = employees.filter(e => e.role === 'technician')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) { setError('Please select a customer'); return }
    if (!form.status_id) { setError('Please select a status'); return }
    if (!form.location_id) { setError('Please select a location'); return }

    setSaving(true)
    setError('')
    try {
      const data: CreateWorkOrder = {
        customer_id: customer.id,
        bike_id: selectedBike?.id || null,
        location_id: form.location_id!,
        assigned_technician_id: form.assigned_technician_id || null,
        status_id: form.status_id!,
        type: (form.type as CreateWorkOrder['type']) || 'standard',
        bay_number: form.bay_number || null,
        scheduled_start: form.scheduled_start || null,
        scheduled_end: form.scheduled_end || null,
        work_description: form.work_description || null,
        external_notes: form.external_notes || null,
        internal_notes: form.internal_notes || null,
        created_by: session?.employee_id || null,
      }
      const res = await fetch('/api/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw new Error('Failed to create work order')
      const wo = await res.json()
      router.push(`/work-orders/${wo.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create')
    } finally {
      setSaving(false)
    }
  }

  const handleNewCustomer = async (data: CreateCustomer) => {
    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to create customer')
    const c = await res.json()
    setCustomer(c)
  }

  const handleNewBike = async (data: CreateBike) => {
    const res = await fetch('/api/bikes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to create bike')
    const b = await res.json()
    setSelectedBike(b)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardList className="h-7 w-7" />
          New Work Order
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>
        )}

        {/* Customer Selection */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Customer</h2>
          <CustomerLookup value={customer} onChange={setCustomer} />
          <button
            type="button"
            onClick={() => setShowNewCustomer(true)}
            className="mt-2 text-sm text-[#e85d04] hover:underline"
          >
            + Create new customer
          </button>
        </div>

        {/* Bike Selection */}
        {customer && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Bike</h2>
            {bikes.length > 0 ? (
              <div className="space-y-2">
                {bikes.map(bike => (
                  <label key={bike.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="bike"
                      checked={selectedBike?.id === bike.id}
                      onChange={() => setSelectedBike(bike)}
                      className="text-[#e85d04]"
                    />
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {[bike.year, bike.make, bike.model].filter(Boolean).join(' ') || 'Unknown'}
                      </div>
                      {bike.serial_number && (
                        <div className="text-xs text-gray-500 font-mono">SN: {bike.serial_number}</div>
                      )}
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="bike"
                    checked={!selectedBike}
                    onChange={() => setSelectedBike(null)}
                    className="text-[#e85d04]"
                  />
                  <span className="text-sm text-gray-500">No bike selected</span>
                </label>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No bikes on file for this customer</p>
            )}
            <button
              type="button"
              onClick={() => setShowNewBike(true)}
              className="mt-2 text-sm text-[#e85d04] hover:underline"
            >
              + Add new bike
            </button>
          </div>
        )}

        {/* Work Order Details */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-2">Details</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value as CreateWorkOrder['type'] }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              >
                {WORK_ORDER_TYPES.map(t => (
                  <option key={t} value={t}>{WORK_ORDER_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={form.status_id}
                onChange={e => setForm(f => ({ ...f, status_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              >
                {statuses.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <select
                value={form.location_id}
                onChange={e => setForm(f => ({ ...f, location_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              >
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Technician</label>
              <select
                value={form.assigned_technician_id || ''}
                onChange={e => setForm(f => ({ ...f, assigned_technician_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              >
                <option value="">Unassigned</option>
                {technicians.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bay #</label>
              <input
                type="text"
                value={form.bay_number || ''}
                onChange={e => setForm(f => ({ ...f, bay_number: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                placeholder="e.g. 1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start</label>
              <input
                type="datetime-local"
                value={form.scheduled_start || ''}
                onChange={e => setForm(f => ({ ...f, scheduled_start: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End</label>
              <input
                type="datetime-local"
                value={form.scheduled_end || ''}
                onChange={e => setForm(f => ({ ...f, scheduled_end: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Work Description</label>
            <textarea
              value={form.work_description || ''}
              onChange={e => setForm(f => ({ ...f, work_description: e.target.value }))}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] resize-none"
              placeholder="Describe the work to be done..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Customer-Facing Notes</label>
            <textarea
              value={form.external_notes || ''}
              onChange={e => setForm(f => ({ ...f, external_notes: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] resize-none"
              placeholder="Notes visible to the customer..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Internal Notes</label>
            <textarea
              value={form.internal_notes || ''}
              onChange={e => setForm(f => ({ ...f, internal_notes: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] resize-none"
              placeholder="Internal notes (not visible to customer)..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={saving || !customer} className="px-6 py-2.5 text-sm font-medium text-white bg-[#e85d04] rounded-lg hover:bg-[#d45304] disabled:opacity-50">
            {saving ? 'Creating...' : 'Create Work Order'}
          </button>
        </div>
      </form>

      <CustomerForm open={showNewCustomer} onClose={() => setShowNewCustomer(false)} onSave={handleNewCustomer} />
      {customer && (
        <BikeForm customerId={customer.id} open={showNewBike} onClose={() => setShowNewBike(false)} onSave={handleNewBike} />
      )}
    </div>
  )
}
