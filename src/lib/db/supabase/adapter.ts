import { createSupabaseAdminClient } from './admin'
import type {
  IDatabase, ILocationRepo, IEmployeeRepo, ICustomerRepo, IBikeRepo,
  IWorkOrderRepo, ILineItemRepo, IPaymentRepo, INoteRepo, IStatusRepo,
  IAuditRepo, IAuthAdapter, IRealtimeAdapter, RealtimeCallback,
} from '../types'
import type {
  Location, Employee, Customer, Bike, WorkOrder, WorkOrderWithDetails,
  WorkOrderStatusConfig, LineItem, Payment, WorkOrderNote, AuditLogEntry,
  WorkOrderFilters, SearchResult, CreateWorkOrder, CreateLineItem,
  CreatePayment, CreateCustomer, CreateBike, CreateEmployee, AuthSession,
} from '@/types'
import bcrypt from 'bcryptjs'

function getAdmin() {
  return createSupabaseAdminClient()
}

// ---- Location Repo ----
class SupabaseLocationRepo implements ILocationRepo {
  async getAll(): Promise<Location[]> {
    const { data, error } = await getAdmin().from('locations').select('*').order('name')
    if (error) throw error
    return data as Location[]
  }
  async getById(id: string): Promise<Location | null> {
    const { data, error } = await getAdmin().from('locations').select('*').eq('id', id).single()
    if (error) return null
    return data as Location
  }
  async create(data: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    const { data: row, error } = await getAdmin().from('locations').insert(data).select().single()
    if (error) throw error
    return row as Location
  }
  async update(id: string, data: Partial<Location>): Promise<Location> {
    const { id: _, created_at: _c, updated_at: _u, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('locations').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as Location
  }
}

// ---- Employee Repo ----
class SupabaseEmployeeRepo implements IEmployeeRepo {
  async getAll(activeOnly = true): Promise<Employee[]> {
    let query = getAdmin().from('employees').select('*').order('name')
    if (activeOnly) query = query.eq('active', true)
    const { data, error } = await query
    if (error) throw error
    return data as Employee[]
  }
  async getById(id: string): Promise<Employee | null> {
    const { data, error } = await getAdmin().from('employees').select('*').eq('id', id).single()
    if (error) return null
    return data as Employee
  }
  async getByEmail(email: string): Promise<Employee | null> {
    const { data, error } = await getAdmin().from('employees').select('*').eq('email', email).single()
    if (error) return null
    return data as Employee
  }
  async getByLocationId(locationId: string, activeOnly = true): Promise<Employee[]> {
    let query = getAdmin().from('employees').select('*').eq('location_id', locationId).order('name')
    if (activeOnly) query = query.eq('active', true)
    const { data, error } = await query
    if (error) throw error
    return data as Employee[]
  }
  async create(data: CreateEmployee): Promise<Employee> {
    const admin = getAdmin()
    const pinHash = bcrypt.hashSync(data.pin, 10)
    // Create Supabase Auth user with random password
    const password = crypto.randomUUID() + crypto.randomUUID()
    const { data: authUser, error: authError } = await admin.auth.admin.createUser({
      email: data.email,
      password,
      email_confirm: true,
    })
    if (authError) throw authError

    const { data: row, error } = await admin.from('employees').insert({
      auth_user_id: authUser.user.id,
      name: data.name,
      email: data.email,
      pin_hash: pinHash,
      role: data.role,
      location_id: data.location_id || null,
      active: true,
    }).select().single()
    if (error) throw error
    return row as Employee
  }
  async update(id: string, data: Partial<Employee>): Promise<Employee> {
    const { id: _, created_at: _c, updated_at: _u, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('employees').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as Employee
  }
}

// ---- Customer Repo ----
class SupabaseCustomerRepo implements ICustomerRepo {
  async getAll(limit = 100, offset = 0): Promise<Customer[]> {
    const { data, error } = await getAdmin().from('customers').select('*').order('last_name').range(offset, offset + limit - 1)
    if (error) throw error
    return data as Customer[]
  }
  async getById(id: string): Promise<Customer | null> {
    const { data, error } = await getAdmin().from('customers').select('*').eq('id', id).single()
    if (error) return null
    return data as Customer
  }
  async search(query: string, limit = 20): Promise<Customer[]> {
    const { data, error } = await getAdmin().from('customers').select('*')
      .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,email.ilike.%${query}%,phone.ilike.%${query}%`)
      .order('last_name').limit(limit)
    if (error) throw error
    return data as Customer[]
  }
  async create(data: CreateCustomer): Promise<Customer> {
    const { data: row, error } = await getAdmin().from('customers').insert(data).select().single()
    if (error) throw error
    return row as Customer
  }
  async update(id: string, data: Partial<Customer>): Promise<Customer> {
    const { id: _, created_at: _c, updated_at: _u, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('customers').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as Customer
  }
}

// ---- Bike Repo ----
class SupabaseBikeRepo implements IBikeRepo {
  async getById(id: string): Promise<Bike | null> {
    const { data, error } = await getAdmin().from('bikes').select('*').eq('id', id).single()
    if (error) return null
    return data as Bike
  }
  async getBySerialNumber(serial: string): Promise<Bike | null> {
    const { data, error } = await getAdmin().from('bikes').select('*').eq('serial_number', serial).single()
    if (error) return null
    return data as Bike
  }
  async getByCustomerId(customerId: string): Promise<Bike[]> {
    const { data, error } = await getAdmin().from('bikes').select('*').eq('customer_id', customerId).order('created_at', { ascending: false })
    if (error) throw error
    return data as Bike[]
  }
  async create(data: CreateBike): Promise<Bike> {
    const { data: row, error } = await getAdmin().from('bikes').insert(data).select().single()
    if (error) throw error
    return row as Bike
  }
  async update(id: string, data: Partial<Bike>): Promise<Bike> {
    const { id: _, created_at: _c, updated_at: _u, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('bikes').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as Bike
  }
}

// ---- Status Repo ----
class SupabaseStatusRepo implements IStatusRepo {
  async getAll(activeOnly = true): Promise<WorkOrderStatusConfig[]> {
    let query = getAdmin().from('work_order_status_config').select('*').order('sort_order')
    if (activeOnly) query = query.eq('active', true)
    const { data, error } = await query
    if (error) throw error
    return data as WorkOrderStatusConfig[]
  }
  async getById(id: string): Promise<WorkOrderStatusConfig | null> {
    const { data, error } = await getAdmin().from('work_order_status_config').select('*').eq('id', id).single()
    if (error) return null
    return data as WorkOrderStatusConfig
  }
  async create(data: Omit<WorkOrderStatusConfig, 'id' | 'created_at'>): Promise<WorkOrderStatusConfig> {
    const { data: row, error } = await getAdmin().from('work_order_status_config').insert(data).select().single()
    if (error) throw error
    return row as WorkOrderStatusConfig
  }
  async update(id: string, data: Partial<WorkOrderStatusConfig>): Promise<WorkOrderStatusConfig> {
    const { id: _, created_at: _c, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('work_order_status_config').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as WorkOrderStatusConfig
  }
}

// ---- Work Order Repo ----
class SupabaseWorkOrderRepo implements IWorkOrderRepo {
  private readonly selectWithDetails = `*, customer:customers(*), bike:bikes(*), location:locations(*), technician:employees!work_orders_assigned_technician_id_fkey(*), status:work_order_status_config(*)`

  async getById(id: number): Promise<WorkOrderWithDetails | null> {
    const { data, error } = await getAdmin().from('work_orders').select(this.selectWithDetails).eq('id', id).single()
    if (error) return null
    return data as unknown as WorkOrderWithDetails
  }
  async list(filters: WorkOrderFilters): Promise<WorkOrderWithDetails[]> {
    let query = getAdmin().from('work_orders').select(this.selectWithDetails)
    if (filters.status_id) query = query.eq('status_id', filters.status_id)
    if (filters.technician_id) query = query.eq('assigned_technician_id', filters.technician_id)
    if (filters.location_id) query = query.eq('location_id', filters.location_id)
    if (filters.customer_id) query = query.eq('customer_id', filters.customer_id)
    if (filters.bike_id) query = query.eq('bike_id', filters.bike_id)
    if (filters.type) query = query.eq('type', filters.type)
    if (filters.payment_status) query = query.eq('payment_status', filters.payment_status)
    if (filters.date_start) query = query.gte('scheduled_start', filters.date_start)
    if (filters.date_end) query = query.lte('scheduled_start', filters.date_end)
    query = query.order('created_at', { ascending: false }).range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 100) - 1)
    const { data, error } = await query
    if (error) throw error
    return data as unknown as WorkOrderWithDetails[]
  }
  async create(data: CreateWorkOrder): Promise<WorkOrder> {
    const { data: row, error } = await getAdmin().from('work_orders').insert({ ...data, last_touched_by: data.created_by }).select().single()
    if (error) throw error
    return row as WorkOrder
  }
  async update(id: number, data: Partial<WorkOrder>): Promise<WorkOrder> {
    const { id: _, created_at: _c, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('work_orders').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as WorkOrder
  }
  async search(params: WorkOrderFilters): Promise<SearchResult[]> {
    const { data, error } = await getAdmin().rpc('search_work_orders', {
      search_term: params.search || null,
      filter_status: params.status_id || null,
      filter_technician: params.technician_id || null,
      filter_location: params.location_id || null,
      filter_date_start: params.date_start || null,
      filter_date_end: params.date_end || null,
      result_limit: params.limit || 50,
      result_offset: params.offset || 0,
    })
    if (error) throw error
    return data as SearchResult[]
  }
  async getByBikeId(bikeId: string): Promise<WorkOrderWithDetails[]> {
    const { data, error } = await getAdmin().from('work_orders').select(this.selectWithDetails).eq('bike_id', bikeId).order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as WorkOrderWithDetails[]
  }
  async getByCustomerId(customerId: string): Promise<WorkOrderWithDetails[]> {
    const { data, error } = await getAdmin().from('work_orders').select(this.selectWithDetails).eq('customer_id', customerId).order('created_at', { ascending: false })
    if (error) throw error
    return data as unknown as WorkOrderWithDetails[]
  }
}

// ---- Line Item Repo ----
class SupabaseLineItemRepo implements ILineItemRepo {
  async getByWorkOrderId(workOrderId: number): Promise<LineItem[]> {
    const { data, error } = await getAdmin().from('work_order_line_items').select('*').eq('work_order_id', workOrderId).order('sort_order')
    if (error) throw error
    return data as LineItem[]
  }
  async create(data: CreateLineItem): Promise<LineItem> {
    const { data: row, error } = await getAdmin().from('work_order_line_items').insert(data).select().single()
    if (error) throw error
    return row as LineItem
  }
  async update(id: string, data: Partial<LineItem>): Promise<LineItem> {
    const { id: _, created_at: _c, updated_at: _u, work_order_id: _w, ...updateData } = data as Record<string, unknown>
    const { data: row, error } = await getAdmin().from('work_order_line_items').update(updateData).eq('id', id).select().single()
    if (error) throw error
    return row as LineItem
  }
  async delete(id: string): Promise<void> {
    const { error } = await getAdmin().from('work_order_line_items').delete().eq('id', id)
    if (error) throw error
  }
}

// ---- Payment Repo ----
class SupabasePaymentRepo implements IPaymentRepo {
  async getByWorkOrderId(workOrderId: number): Promise<Payment[]> {
    const { data, error } = await getAdmin().from('work_order_payments').select('*').eq('work_order_id', workOrderId).order('created_at', { ascending: false })
    if (error) throw error
    return data as Payment[]
  }
  async create(data: CreatePayment): Promise<Payment> {
    const { data: row, error } = await getAdmin().from('work_order_payments').insert(data).select().single()
    if (error) throw error
    return row as Payment
  }
}

// ---- Note Repo ----
class SupabaseNoteRepo implements INoteRepo {
  async getByWorkOrderId(workOrderId: number): Promise<WorkOrderNote[]> {
    const { data, error } = await getAdmin().from('work_order_notes').select('*, created_by_employee:employees!work_order_notes_created_by_fkey(name)').eq('work_order_id', workOrderId).order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((n: Record<string, unknown>) => ({
      ...n,
      created_by_name: (n.created_by_employee as Record<string, unknown>)?.name || null,
    })) as WorkOrderNote[]
  }
  async create(data: { work_order_id: number; content: string; is_internal: boolean; created_by?: string | null }): Promise<WorkOrderNote> {
    const { data: row, error } = await getAdmin().from('work_order_notes').insert(data).select().single()
    if (error) throw error
    return row as WorkOrderNote
  }
}

// ---- Audit Repo ----
class SupabaseAuditRepo implements IAuditRepo {
  async getByRecord(tableName: string, recordId: string): Promise<AuditLogEntry[]> {
    const { data, error } = await getAdmin().from('audit_log').select('*').eq('table_name', tableName).eq('record_id', recordId).order('created_at', { ascending: false })
    if (error) throw error
    return data as AuditLogEntry[]
  }
  async getRecent(limit = 50): Promise<AuditLogEntry[]> {
    const { data, error } = await getAdmin().from('audit_log').select('*').order('created_at', { ascending: false }).limit(limit)
    if (error) throw error
    return data as AuditLogEntry[]
  }
}

// ---- Auth Adapter ----
class SupabaseAuthAdapter implements IAuthAdapter {
  async login(employeeId: string, pin: string): Promise<AuthSession> {
    const admin = getAdmin()
    // Get employee
    const { data: employee, error: empError } = await admin.from('employees').select('*').eq('id', employeeId).eq('active', true).single()
    if (empError || !employee) throw new Error('Employee not found or inactive')

    // Verify PIN
    const pinValid = bcrypt.compareSync(pin, employee.pin_hash)
    if (!pinValid) throw new Error('Invalid PIN')

    // Sign in via Supabase Auth using the auth_user_id's email
    // We need to get the auth user's email and stored password
    // Since we can't retrieve the password, we generate a magic link or use admin sign-in
    const { data: session, error: authError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: employee.email,
    })
    if (authError) throw authError

    return {
      employee_id: employee.id,
      employee_name: employee.name,
      role: employee.role,
      location_id: employee.location_id,
      token: session.properties?.hashed_token || '',
    }
  }

  async logout(_token: string): Promise<void> {
    // Supabase handles session invalidation client-side
  }

  async validateSession(_token: string): Promise<AuthSession | null> {
    // Validation happens via Supabase middleware
    return null
  }
}

// ---- Realtime Adapter ----
// Note: Realtime subscriptions are client-side only.
// This server-side adapter is a no-op; the actual realtime logic
// will be handled by client-side hooks using the Supabase browser client.
class SupabaseRealtimeAdapter implements IRealtimeAdapter {
  subscribe(_table: string, _filter: string | null, _callback: RealtimeCallback): string {
    // Server-side no-op. Client-side hooks handle realtime directly.
    return 'server-noop-' + Math.random().toString(36).slice(2)
  }

  unsubscribe(_subscriptionId: string): void {
    // Server-side no-op
  }
}

// ---- Main Database Adapter ----
export class SupabaseDatabase implements IDatabase {
  locations = new SupabaseLocationRepo()
  employees = new SupabaseEmployeeRepo()
  customers = new SupabaseCustomerRepo()
  bikes = new SupabaseBikeRepo()
  workOrders = new SupabaseWorkOrderRepo()
  lineItems = new SupabaseLineItemRepo()
  payments = new SupabasePaymentRepo()
  notes = new SupabaseNoteRepo()
  statuses = new SupabaseStatusRepo()
  audit = new SupabaseAuditRepo()
  auth = new SupabaseAuthAdapter()
  realtime = new SupabaseRealtimeAdapter()

  getMode(): 'sqlite' | 'supabase' {
    return 'supabase'
  }
}
