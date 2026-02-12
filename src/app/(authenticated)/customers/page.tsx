'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Users, Plus, Search, Phone, Mail } from 'lucide-react'
import { useCustomers } from '@/hooks/use-customers'
import { CustomerForm } from '@/components/customers/customer-form'
import { EmptyState } from '@/components/shared/empty-state'
import { useDebounce } from '@/hooks/use-debounce'
import { formatPhone, formatDate } from '@/lib/format'
import type { CreateCustomer, Customer } from '@/types'

export default function CustomersPage() {
  const { customers, loading, createCustomer, searchCustomers } = useCustomers()
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Customer[] | null>(null)
  const debouncedQuery = useDebounce(searchQuery, 300)

  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    if (query.trim().length >= 2) {
      const results = await searchCustomers(query)
      setSearchResults(results)
    } else {
      setSearchResults(null)
    }
  }

  // Use search results if active, otherwise show all customers
  const displayCustomers = debouncedQuery.length >= 2 && searchResults ? searchResults : customers

  const handleCreate = async (data: CreateCustomer) => {
    await createCustomer(data)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Users className="h-7 w-7" />
          Customers
        </h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#e85d04] text-white text-sm font-medium rounded-lg hover:bg-[#d45304] shadow-sm shadow-[#e85d04]/20"
        >
          <Plus className="h-4 w-4" />
          New Customer
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => handleSearch(e.target.value)}
          placeholder="Search by name, email, or phone..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
        />
      </div>

      {/* Customer Table */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="animate-pulse text-gray-400">Loading customers...</div>
        </div>
      ) : displayCustomers.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200">
          <EmptyState
            icon={Users}
            title={searchQuery ? 'No results found' : 'No customers yet'}
            description={searchQuery ? 'Try a different search term' : 'Create your first customer to get started.'}
            action={!searchQuery ? (
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-[#e85d04] text-white text-sm font-medium rounded-lg hover:bg-[#d45304] shadow-sm shadow-[#e85d04]/20"
              >
                <Plus className="h-4 w-4" />
                Add Customer
              </button>
            ) : undefined}
          />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {displayCustomers.map(customer => (
                <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <Link href={`/customers/${customer.id}`} className="font-medium text-gray-900 hover:text-[#e85d04]">
                      {customer.first_name} {customer.last_name}
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      {customer.email && (
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                          <Mail className="h-3.5 w-3.5" />
                          {customer.email}
                        </div>
                      )}
                      {customer.phone && (
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                          <Phone className="h-3.5 w-3.5" />
                          {formatPhone(customer.phone)}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {[customer.city, customer.state].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {formatDate(customer.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CustomerForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleCreate}
      />
    </div>
  )
}
