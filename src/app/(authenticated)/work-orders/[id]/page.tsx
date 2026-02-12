'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, ClipboardList, User, Bike, MapPin, Wrench, Printer,
  Plus, DollarSign, MessageSquare, Trash2, Calendar, Hash, Lock
} from 'lucide-react'
import { useWorkOrder } from '@/hooks/use-work-orders'
import { useLineItems } from '@/hooks/use-line-items'
import { usePayments } from '@/hooks/use-payments'
import { useNotes } from '@/hooks/use-notes'
import { useStatuses } from '@/hooks/use-statuses'
import { useEmployees } from '@/hooks/use-employees'
import { useAuth } from '@/components/auth/auth-provider'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format'
import { WORK_ORDER_TYPE_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_METHODS, LINE_ITEM_TYPES } from '@/lib/constants'
import type { WorkOrderType, PaymentMethod } from '@/lib/constants'

export default function WorkOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const woId = parseInt(id)
  const router = useRouter()
  const { session } = useAuth()
  const { workOrder, loading, fetchWorkOrder, updateWorkOrder } = useWorkOrder(woId)
  const { addLineItem, deleteLineItem } = useLineItems()
  const { addPayment } = usePayments()
  const { addNote } = useNotes()
  const { statuses } = useStatuses()
  const { employees } = useEmployees()

  // Add line item state
  const [showAddItem, setShowAddItem] = useState(false)
  const [newItem, setNewItem] = useState({ description: '', type: 'labor' as 'part' | 'labor', quantity: 1, unit_price: 0 })

  // Add payment state
  const [showAddPayment, setShowAddPayment] = useState(false)
  const [newPayment, setNewPayment] = useState({ amount: 0, method: 'cash' as PaymentMethod, reference: '' })

  // Add note state
  const [showAddNote, setShowAddNote] = useState(false)
  const [newNote, setNewNote] = useState({ content: '', is_internal: false })

  // Delete line item confirmation
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null)

  const isTerminal = workOrder?.status?.is_terminal

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="h-96 bg-gray-200 rounded-xl" />
      </div>
    )
  }

  if (!workOrder) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">Work order not found</p>
        <button onClick={() => router.push('/calendar')} className="mt-4 text-[#e85d04] hover:underline text-sm">
          Back to Calendar
        </button>
      </div>
    )
  }

  const handleStatusChange = async (statusId: string) => {
    await updateWorkOrder({ status_id: statusId })
  }

  const handleTechChange = async (techId: string) => {
    await updateWorkOrder({ assigned_technician_id: techId || null })
  }

  const handleAddLineItem = async () => {
    if (!newItem.description) return
    await addLineItem({
      work_order_id: woId,
      description: newItem.description,
      type: newItem.type,
      quantity: newItem.quantity,
      unit_price: newItem.unit_price,
    })
    setNewItem({ description: '', type: 'labor', quantity: 1, unit_price: 0 })
    setShowAddItem(false)
    await fetchWorkOrder()
  }

  const handleDeleteLineItem = async () => {
    if (!deleteItemId) return
    await deleteLineItem(deleteItemId)
    setDeleteItemId(null)
    await fetchWorkOrder()
  }

  const handleAddPayment = async () => {
    if (newPayment.amount <= 0) return
    await addPayment({
      work_order_id: woId,
      amount: newPayment.amount,
      method: newPayment.method,
      reference: newPayment.reference || null,
      created_by: session?.employee_id || null,
    })
    setNewPayment({ amount: 0, method: 'cash', reference: '' })
    setShowAddPayment(false)
    await fetchWorkOrder()
  }

  const handleAddNote = async () => {
    if (!newNote.content.trim()) return
    await addNote({
      work_order_id: woId,
      content: newNote.content,
      is_internal: newNote.is_internal,
      created_by: session?.employee_id || null,
    })
    setNewNote({ content: '', is_internal: false })
    setShowAddNote(false)
    await fetchWorkOrder()
  }

  const handlePrint = () => {
    window.print()
  }

  const technicians = employees.filter(e => e.role === 'technician')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-gray-100">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <ClipboardList className="h-7 w-7" />
                Work Order #{workOrder.id}
              </h1>
              {workOrder.status && (
                <StatusBadge name={workOrder.status.name} color={workOrder.status.color_hex} />
              )}
              {isTerminal && (
                <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  <Lock className="h-3 w-3" /> Closed
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              {WORK_ORDER_TYPE_LABELS[workOrder.type as WorkOrderType]} &middot; Created {formatDate(workOrder.created_at)}
            </p>
          </div>
        </div>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-50 no-print"
        >
          <Printer className="h-4 w-4" />
          Print
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer & Bike Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Customer
                </h3>
                {workOrder.customer ? (
                  <div>
                    <Link href={`/customers/${workOrder.customer.id}`} className="font-medium text-[#e85d04] hover:underline">
                      {workOrder.customer.first_name} {workOrder.customer.last_name}
                    </Link>
                    {workOrder.customer.phone && <p className="text-sm text-gray-500 mt-0.5">{workOrder.customer.phone}</p>}
                    {workOrder.customer.email && <p className="text-sm text-gray-500">{workOrder.customer.email}</p>}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Unknown</p>
                )}
              </div>
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Bike className="h-3.5 w-3.5" /> Bike
                </h3>
                {workOrder.bike ? (
                  <div>
                    <p className="font-medium text-gray-900">
                      {[workOrder.bike.year, workOrder.bike.make, workOrder.bike.model].filter(Boolean).join(' ')}
                    </p>
                    {workOrder.bike.serial_number && (
                      <p className="text-sm text-gray-500 font-mono mt-0.5">SN: {workOrder.bike.serial_number}</p>
                    )}
                    {workOrder.bike.color && <p className="text-sm text-gray-500">{workOrder.bike.color}</p>}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No bike</p>
                )}
              </div>
            </div>
          </div>

          {/* Work Description */}
          {workOrder.work_description && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Work Description</h3>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{workOrder.work_description}</p>
            </div>
          )}

          {/* Line Items */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Line Items</h3>
              {!isTerminal && (
                <button
                  onClick={() => setShowAddItem(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e85d04] text-white text-xs font-medium rounded-lg hover:bg-[#d45304]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Item
                </button>
              )}
            </div>

            {workOrder.line_items && workOrder.line_items.length > 0 ? (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 text-xs font-medium text-gray-500">Description</th>
                    <th className="text-left py-2 text-xs font-medium text-gray-500 w-16">Type</th>
                    <th className="text-right py-2 text-xs font-medium text-gray-500 w-12">Qty</th>
                    <th className="text-right py-2 text-xs font-medium text-gray-500 w-20">Price</th>
                    <th className="text-right py-2 text-xs font-medium text-gray-500 w-20">Tax</th>
                    <th className="text-right py-2 text-xs font-medium text-gray-500 w-24">Total</th>
                    {!isTerminal && <th className="w-8"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {workOrder.line_items.map(item => (
                    <tr key={item.id}>
                      <td className="py-2.5 text-sm text-gray-900">{item.description}</td>
                      <td className="py-2.5 text-xs text-gray-500 uppercase">{item.type}</td>
                      <td className="py-2.5 text-sm text-gray-700 text-right">{item.quantity}</td>
                      <td className="py-2.5 text-sm text-gray-700 text-right">{formatCurrency(item.unit_price)}</td>
                      <td className="py-2.5 text-sm text-gray-500 text-right">{formatCurrency(item.tax_amount)}</td>
                      <td className="py-2.5 text-sm font-medium text-gray-900 text-right">{formatCurrency(item.total)}</td>
                      {!isTerminal && (
                        <td className="py-2.5">
                          <button onClick={() => setDeleteItemId(item.id)} className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-200">
                    <td colSpan={isTerminal ? 5 : 6} className="py-2.5 text-sm font-semibold text-gray-900 text-right">Total Charges</td>
                    <td className="py-2.5 text-sm font-bold text-gray-900 text-right">{formatCurrency(workOrder.total_charges)}</td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">No line items yet</p>
            )}

            {/* Add Item Form */}
            {showAddItem && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
                <div className="grid grid-cols-4 gap-3">
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={newItem.description}
                      onChange={e => setNewItem(p => ({ ...p, description: e.target.value }))}
                      placeholder="Description"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                    />
                  </div>
                  <div>
                    <select
                      value={newItem.type}
                      onChange={e => setNewItem(p => ({ ...p, type: e.target.value as 'part' | 'labor' }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                    >
                      {LINE_ITEM_TYPES.map(t => (
                        <option key={t} value={t}>{t === 'part' ? 'Part' : 'Labor'}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={newItem.quantity}
                      onChange={e => setNewItem(p => ({ ...p, quantity: parseInt(e.target.value) || 1 }))}
                      placeholder="Qty"
                      min={1}
                      className="w-16 px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                    />
                    <input
                      type="number"
                      value={newItem.unit_price || ''}
                      onChange={e => setNewItem(p => ({ ...p, unit_price: parseFloat(e.target.value) || 0 }))}
                      placeholder="Price"
                      step="0.01"
                      className="flex-1 px-2 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowAddItem(false)} className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-200 rounded-lg">Cancel</button>
                  <button onClick={handleAddLineItem} className="px-3 py-1.5 text-xs text-white bg-[#e85d04] rounded-lg hover:bg-[#d45304]">Add</button>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> Notes
              </h3>
              {!isTerminal && (
                <button
                  onClick={() => setShowAddNote(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e85d04] text-white text-xs font-medium rounded-lg hover:bg-[#d45304]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Note
                </button>
              )}
            </div>

            {workOrder.notes && workOrder.notes.length > 0 ? (
              <div className="space-y-3">
                {workOrder.notes.map(note => (
                  <div key={note.id} className={`p-3 rounded-lg border ${note.is_internal ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-gray-700">
                        {note.created_by_name || 'System'}
                        {note.is_internal && <span className="ml-2 text-yellow-600">(Internal)</span>}
                      </span>
                      <span className="text-xs text-gray-400">{formatDateTime(note.created_at)}</span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.content}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">No notes yet</p>
            )}

            {/* Add Note Form */}
            {showAddNote && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
                <textarea
                  value={newNote.content}
                  onChange={e => setNewNote(p => ({ ...p, content: e.target.value }))}
                  rows={3}
                  placeholder="Write a note..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] resize-none"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newNote.is_internal}
                      onChange={e => setNewNote(p => ({ ...p, is_internal: e.target.checked }))}
                      className="rounded text-[#e85d04]"
                    />
                    <span className="text-gray-600">Internal only (not visible to customer)</span>
                  </label>
                  <div className="flex gap-2">
                    <button onClick={() => setShowAddNote(false)} className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-200 rounded-lg">Cancel</button>
                    <button onClick={handleAddNote} className="px-3 py-1.5 text-xs text-white bg-[#e85d04] rounded-lg hover:bg-[#d45304]">Add Note</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1/3) */}
        <div className="space-y-6">
          {/* Status */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Status</h3>
            {isTerminal ? (
              <StatusBadge name={workOrder.status!.name} color={workOrder.status!.color_hex} />
            ) : (
              <select
                value={workOrder.status_id}
                onChange={e => handleStatusChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              >
                {statuses.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Assignment */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5" /> Assignment
            </h3>
            {isTerminal ? (
              <p className="text-sm text-gray-700">{workOrder.technician?.name || 'Unassigned'}</p>
            ) : (
              <select
                value={workOrder.assigned_technician_id || ''}
                onChange={e => handleTechChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
              >
                <option value="">Unassigned</option>
                {technicians.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Schedule */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> Schedule
            </h3>
            <div className="space-y-2 text-sm">
              {workOrder.scheduled_start ? (
                <>
                  <div><span className="text-gray-500">Start:</span> <span className="text-gray-900">{formatDateTime(workOrder.scheduled_start)}</span></div>
                  {workOrder.scheduled_end && (
                    <div><span className="text-gray-500">End:</span> <span className="text-gray-900">{formatDateTime(workOrder.scheduled_end)}</span></div>
                  )}
                </>
              ) : (
                <p className="text-gray-400">Not scheduled</p>
              )}
              {workOrder.bay_number && (
                <div className="flex items-center gap-1.5 mt-2">
                  <Hash className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-500">Bay</span>
                  <span className="text-gray-900 font-medium">{workOrder.bay_number}</span>
                </div>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> Location
            </h3>
            <p className="text-sm text-gray-900">{workOrder.location?.name || 'Unknown'}</p>
          </div>

          {/* Payment Summary */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5" /> Payment
              </h3>
              {!isTerminal && (
                <button
                  onClick={() => {
                    setNewPayment(p => ({ ...p, amount: workOrder.balance }))
                    setShowAddPayment(true)
                  }}
                  className="flex items-center gap-1 px-2 py-1 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700"
                >
                  <Plus className="h-3 w-3" /> Pay
                </button>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Total Charges</span>
                <span className="font-medium text-gray-900">{formatCurrency(workOrder.total_charges)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Total Paid</span>
                <span className="font-medium text-green-600">{formatCurrency(workOrder.total_paid)}</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                <span className="font-semibold text-gray-900">Balance</span>
                <span className={`font-bold ${workOrder.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(workOrder.balance)}
                </span>
              </div>
            </div>

            {/* Payment History */}
            {workOrder.payments && workOrder.payments.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-500 font-medium mb-2">History</p>
                <div className="space-y-1.5">
                  {workOrder.payments.map(p => (
                    <div key={p.id} className="flex justify-between text-xs">
                      <span className="text-gray-500">
                        {PAYMENT_METHOD_LABELS[p.method as PaymentMethod]} &middot; {formatDate(p.created_at)}
                      </span>
                      <span className="text-gray-700 font-medium">{formatCurrency(p.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Payment Dialog */}
      {showAddPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => setShowAddPayment(false)} />
          <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Record Payment</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input
                  type="number"
                  value={newPayment.amount || ''}
                  onChange={e => setNewPayment(p => ({ ...p, amount: parseFloat(e.target.value) || 0 }))}
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
                <select
                  value={newPayment.method}
                  onChange={e => setNewPayment(p => ({ ...p, method: e.target.value as PaymentMethod }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                >
                  {PAYMENT_METHODS.map(m => (
                    <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
                <input
                  type="text"
                  value={newPayment.reference}
                  onChange={e => setNewPayment(p => ({ ...p, reference: e.target.value }))}
                  placeholder="Transaction ID, check #, etc."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04]"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowAddPayment(false)} className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={handleAddPayment} className="px-4 py-2 text-sm text-white bg-green-600 rounded-lg hover:bg-green-700">Record Payment</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Line Item Confirmation */}
      <ConfirmDialog
        open={!!deleteItemId}
        onClose={() => setDeleteItemId(null)}
        onConfirm={handleDeleteLineItem}
        title="Delete Line Item"
        description="Are you sure you want to remove this line item? The work order totals will be recalculated."
        confirmLabel="Delete"
        destructive
      />

      {/* Print Area */}
      <div className="print-area hidden">
        <div style={{ maxWidth: '400px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>Travis Bike Shop</h2>
            <p>Work Order #{workOrder.id}</p>
          </div>
          <hr />
          <div style={{ margin: '8px 0' }}>
            <p><strong>Customer:</strong> {workOrder.customer?.first_name} {workOrder.customer?.last_name}</p>
            {workOrder.customer?.phone && <p><strong>Phone:</strong> {workOrder.customer.phone}</p>}
            {workOrder.bike && <p><strong>Bike:</strong> {[workOrder.bike.make, workOrder.bike.model].filter(Boolean).join(' ')}</p>}
            {workOrder.bike?.serial_number && <p><strong>Serial:</strong> {workOrder.bike.serial_number}</p>}
            <p><strong>Status:</strong> {workOrder.status?.name}</p>
            <p><strong>Type:</strong> {WORK_ORDER_TYPE_LABELS[workOrder.type as WorkOrderType]}</p>
            {workOrder.technician && <p><strong>Tech:</strong> {workOrder.technician.name}</p>}
            {workOrder.bay_number && <p><strong>Bay:</strong> {workOrder.bay_number}</p>}
          </div>
          {workOrder.work_description && (
            <>
              <hr />
              <p style={{ margin: '8px 0' }}><strong>Work:</strong> {workOrder.work_description}</p>
            </>
          )}
          {workOrder.line_items && workOrder.line_items.length > 0 && (
            <>
              <hr />
              <table style={{ width: '100%', margin: '8px 0' }}>
                <thead><tr><th style={{ textAlign: 'left' }}>Item</th><th style={{ textAlign: 'right' }}>Total</th></tr></thead>
                <tbody>
                  {workOrder.line_items.map(item => (
                    <tr key={item.id}><td>{item.description}</td><td style={{ textAlign: 'right' }}>{formatCurrency(item.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <hr />
          <div style={{ margin: '8px 0' }}>
            <p><strong>Charges:</strong> {formatCurrency(workOrder.total_charges)}</p>
            <p><strong>Paid:</strong> {formatCurrency(workOrder.total_paid)}</p>
            <p><strong>Balance:</strong> {formatCurrency(workOrder.balance)}</p>
          </div>
          {workOrder.external_notes && (
            <>
              <hr />
              <p style={{ margin: '8px 0' }}><strong>Notes:</strong> {workOrder.external_notes}</p>
            </>
          )}
          <hr />
          <div style={{ marginTop: '40px' }}>
            <p>Signature: ___________________________</p>
            <p style={{ marginTop: '24px' }}>Date: _______________</p>
          </div>
        </div>
      </div>
    </div>
  )
}
