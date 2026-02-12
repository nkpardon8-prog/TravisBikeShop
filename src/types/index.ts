export interface Location {
  id: string
  name: string
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  phone: string | null
  tax_rate: number
  active: boolean
  created_at: string
  updated_at: string
}

export interface Employee {
  id: string
  auth_user_id: string | null
  name: string
  email: string
  pin_hash: string
  role: 'admin' | 'service_advisor' | 'technician' | 'salesperson'
  location_id: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export interface Customer {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Bike {
  id: string
  serial_number: string | null
  make: string | null
  model: string | null
  year: number | null
  color: string | null
  description: string | null
  customer_id: string
  created_at: string
  updated_at: string
}

export interface WorkOrderStatusConfig {
  id: string
  name: string
  color_hex: string
  sort_order: number
  is_terminal: boolean
  active: boolean
  created_at: string
}

export interface WorkOrder {
  id: number
  customer_id: string
  bike_id: string | null
  location_id: string
  assigned_technician_id: string | null
  status_id: string
  type: 'standard' | 'otd' | 'build_stock' | 'box_ship'
  bay_number: string | null
  scheduled_start: string | null
  scheduled_end: string | null
  work_description: string | null
  external_notes: string | null
  internal_notes: string | null
  payment_status: 'unpaid' | 'partial' | 'paid' | 'refunded'
  total_charges: number
  total_paid: number
  balance: number
  pos_transaction_ref: string | null
  created_by: string | null
  last_touched_by: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
  closed_at: string | null
}

export interface WorkOrderWithDetails extends WorkOrder {
  customer?: Customer
  bike?: Bike
  location?: Location
  technician?: Employee
  status?: WorkOrderStatusConfig
  created_by_employee?: Employee
  line_items?: LineItem[]
  payments?: Payment[]
  notes?: WorkOrderNote[]
}

export interface LineItem {
  id: string
  work_order_id: number
  description: string
  type: 'part' | 'labor'
  quantity: number
  unit_price: number
  tax_rate: number
  tax_amount: number
  total: number
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Payment {
  id: string
  work_order_id: number
  amount: number
  method: 'cash' | 'credit_card' | 'debit_card' | 'check' | 'other'
  reference: string | null
  created_by: string | null
  created_at: string
}

export interface WorkOrderNote {
  id: string
  work_order_id: number
  content: string
  is_internal: boolean
  created_by: string | null
  created_by_name?: string
  created_at: string
}

export interface AuditLogEntry {
  id: string
  table_name: string
  record_id: string
  action: 'INSERT' | 'UPDATE' | 'DELETE'
  changed_by: string | null
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  changes: Record<string, unknown> | null
  created_at: string
}

export interface WorkOrderFilters {
  status_id?: string
  technician_id?: string
  location_id?: string
  customer_id?: string
  bike_id?: string
  type?: string
  payment_status?: string
  date_start?: string
  date_end?: string
  search?: string
  limit?: number
  offset?: number
}

export interface SearchResult {
  id: number
  customer_name: string
  bike_info: string
  serial_number: string | null
  status_name: string
  status_color: string
  technician_name: string | null
  scheduled_start: string | null
  type: string
  payment_status: string
  balance: number
}

export interface AuthSession {
  employee_id: string
  employee_name: string
  role: 'admin' | 'service_advisor' | 'technician' | 'salesperson'
  location_id: string | null
  token: string
}

export interface CreateWorkOrder {
  customer_id: string
  bike_id?: string | null
  location_id: string
  assigned_technician_id?: string | null
  status_id: string
  type: 'standard' | 'otd' | 'build_stock' | 'box_ship'
  bay_number?: string | null
  scheduled_start?: string | null
  scheduled_end?: string | null
  work_description?: string | null
  external_notes?: string | null
  internal_notes?: string | null
  created_by?: string | null
}

export interface CreateLineItem {
  work_order_id: number
  description: string
  type: 'part' | 'labor'
  quantity: number
  unit_price: number
}

export interface CreatePayment {
  work_order_id: number
  amount: number
  method: 'cash' | 'credit_card' | 'debit_card' | 'check' | 'other'
  reference?: string | null
  created_by?: string | null
}

export interface CreateCustomer {
  first_name: string
  last_name: string
  email?: string | null
  phone?: string | null
  address?: string | null
  city?: string | null
  state?: string | null
  zip_code?: string | null
  notes?: string | null
}

export interface CreateBike {
  serial_number?: string | null
  make?: string | null
  model?: string | null
  year?: number | null
  color?: string | null
  description?: string | null
  customer_id: string
}

export interface CreateEmployee {
  name: string
  email: string
  pin: string
  role: 'admin' | 'service_advisor' | 'technician' | 'salesperson'
  location_id?: string | null
}

export interface DbConfig {
  mode: 'sqlite' | 'supabase'
  supabase_url: string
  supabase_anon_key: string
  supabase_service_role_key: string
}
