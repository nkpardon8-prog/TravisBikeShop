'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, User, Bike as BikeIcon, Plus, Mail, Phone, MapPin, Pencil, ClipboardList } from 'lucide-react'
import { useCustomer } from '@/hooks/use-customers'
import { useBikes } from '@/hooks/use-bikes'
import { CustomerForm } from '@/components/customers/customer-form'
import { BikeForm } from '@/components/bikes/bike-form'
import { StatusBadge } from '@/components/shared/status-badge'
import { formatPhone, formatDate, formatCurrency } from '@/lib/format'
import { WORK_ORDER_TYPE_LABELS } from '@/lib/constants'
import type { CreateCustomer, CreateBike, WorkOrderWithDetails } from '@/types'

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { customer, loading } = useCustomer(id)
  const { bikes, createBike, updateBike } = useBikes(id)
  const [showEditCustomer, setShowEditCustomer] = useState(false)
  const [showAddBike, setShowAddBike] = useState(false)
  const [editBikeId, setEditBikeId] = useState<string | null>(null)
  const [workOrders, setWorkOrders] = useState<WorkOrderWithDetails[]>([])

  useEffect(() => {
    if (id) {
      fetch(`/api/work-orders/customer/${id}`)
        .then(res => res.json())
        .then(setWorkOrders)
        .catch(() => setWorkOrders([]))
    }
  }, [id])

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="h-64 bg-gray-200 rounded-xl" />
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Customer not found</p>
        <button onClick={() => router.push('/customers')} className="mt-4 text-[#e85d04] hover:underline text-sm">
          Back to Customers
        </button>
      </div>
    )
  }

  const handleEditCustomer = async (data: CreateCustomer) => {
    await fetch(`/api/customers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    window.location.reload()
  }

  const handleAddBike = async (data: CreateBike) => {
    await createBike(data)
  }

  const handleEditBike = async (data: CreateBike) => {
    if (editBikeId) await updateBike(editBikeId, data)
  }

  const editingBike = editBikeId ? bikes.find(b => b.id === editBikeId) : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/customers')} className="p-2 rounded-lg hover:bg-gray-100">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <User className="h-7 w-7" />
              {customer.first_name} {customer.last_name}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">Customer since {formatDate(customer.created_at)}</p>
          </div>
        </div>
        <button
          onClick={() => setShowEditCustomer(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-50"
        >
          <Pencil className="h-4 w-4" />
          Edit
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contact Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Contact Info</h2>
          <div className="space-y-3">
            {customer.email && (
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{customer.email}</span>
              </div>
            )}
            {customer.phone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">{formatPhone(customer.phone)}</span>
              </div>
            )}
            {(customer.address || customer.city) && (
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                <div className="text-gray-700">
                  {customer.address && <div>{customer.address}</div>}
                  <div>{[customer.city, customer.state].filter(Boolean).join(', ')} {customer.zip_code}</div>
                </div>
              </div>
            )}
            {customer.notes && (
              <div className="pt-3 border-t border-gray-100">
                <p className="text-sm text-gray-500 italic">{customer.notes}</p>
              </div>
            )}
            {!customer.email && !customer.phone && !customer.address && (
              <p className="text-sm text-gray-400">No contact info on file</p>
            )}
          </div>
        </div>

        {/* Bikes */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-2">
              <BikeIcon className="h-4 w-4" />
              Bikes ({bikes.length})
            </h2>
            <button
              onClick={() => setShowAddBike(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e85d04] text-white text-xs font-medium rounded-lg hover:bg-[#d45304]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Bike
            </button>
          </div>
          {bikes.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">No bikes registered</p>
          ) : (
            <div className="space-y-3">
              {bikes.map(bike => (
                <div key={bike.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <div className="font-medium text-sm text-gray-900">
                      {[bike.year, bike.make, bike.model].filter(Boolean).join(' ') || 'Unknown Bike'}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 space-x-3">
                      {bike.serial_number && <span className="font-mono">SN: {bike.serial_number}</span>}
                      {bike.color && <span>{bike.color}</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => setEditBikeId(bike.id)}
                    className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-400 hover:text-gray-600"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Work Order History */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-2">
            <ClipboardList className="h-4 w-4" />
            Work Orders ({workOrders.length})
          </h2>
          <Link
            href={`/work-orders/new?customer_id=${id}`}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e85d04] text-white text-xs font-medium rounded-lg hover:bg-[#d45304]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Work Order
          </Link>
        </div>
        {workOrders.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">No work orders yet</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">WO #</th>
                <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Bike</th>
                <th className="text-right py-2 text-xs font-medium text-gray-500 uppercase">Balance</th>
                <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {workOrders.map(wo => (
                <tr key={wo.id} className="hover:bg-gray-50">
                  <td className="py-3">
                    <Link href={`/work-orders/${wo.id}`} className="text-sm font-medium text-[#e85d04] hover:underline">
                      #{wo.id}
                    </Link>
                  </td>
                  <td className="py-3 text-sm text-gray-600">
                    {WORK_ORDER_TYPE_LABELS[wo.type] || wo.type}
                  </td>
                  <td className="py-3">
                    {wo.status && <StatusBadge name={wo.status.name} color={wo.status.color_hex} size="sm" />}
                  </td>
                  <td className="py-3 text-sm text-gray-600">
                    {wo.bike ? [wo.bike.make, wo.bike.model].filter(Boolean).join(' ') : '—'}
                  </td>
                  <td className="py-3 text-sm text-right font-medium text-gray-900">
                    {formatCurrency(wo.balance)}
                  </td>
                  <td className="py-3 text-sm text-gray-500">
                    {formatDate(wo.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Dialogs */}
      <CustomerForm
        customer={customer}
        open={showEditCustomer}
        onClose={() => setShowEditCustomer(false)}
        onSave={handleEditCustomer}
      />
      <BikeForm
        customerId={id}
        open={showAddBike}
        onClose={() => setShowAddBike(false)}
        onSave={handleAddBike}
      />
      {editingBike && (
        <BikeForm
          bike={editingBike}
          customerId={id}
          open={!!editBikeId}
          onClose={() => setEditBikeId(null)}
          onSave={handleEditBike}
        />
      )}
    </div>
  )
}
