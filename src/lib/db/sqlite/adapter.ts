import { getDb } from './connection'
import { SQLiteAuthAdapter } from './auth'
import type {
  IDatabase, ILocationRepo, IEmployeeRepo, ICustomerRepo, IBikeRepo,
  IWorkOrderRepo, ILineItemRepo, IPaymentRepo, INoteRepo, IStatusRepo,
  IAuditRepo, IRealtimeAdapter, RealtimeCallback,
} from '../types'
import type {
  Location, Employee, Customer, Bike, WorkOrder, WorkOrderWithDetails,
  WorkOrderStatusConfig, LineItem, Payment, WorkOrderNote, AuditLogEntry,
  WorkOrderFilters, SearchResult, CreateWorkOrder, CreateLineItem,
  CreatePayment, CreateCustomer, CreateBike, CreateEmployee,
} from '@/types'
import bcrypt from 'bcryptjs'

// Helper: convert SQLite row booleans (0/1) to JS booleans
function toBool(val: number | boolean): boolean {
  return val === 1 || val === true
}

function mapLocation(row: Record<string, unknown>): Location {
  return { ...row, active: toBool(row.active as number), tax_rate: Number(row.tax_rate) } as Location
}

function mapEmployee(row: Record<string, unknown>): Employee {
  return { ...row, active: toBool(row.active as number) } as Employee
}

function mapStatus(row: Record<string, unknown>): WorkOrderStatusConfig {
  return { ...row, is_terminal: toBool(row.is_terminal as number), active: toBool(row.active as number) } as WorkOrderStatusConfig
}

function mapLineItem(row: Record<string, unknown>): LineItem {
  return row as unknown as LineItem
}

function mapNote(row: Record<string, unknown>): WorkOrderNote {
  return { ...row, is_internal: toBool(row.is_internal as number) } as WorkOrderNote
}

// ---- Location Repo ----
class SQLiteLocationRepo implements ILocationRepo {
  async getAll(): Promise<Location[]> {
    return getDb().prepare('SELECT * FROM locations ORDER BY name').all().map(r => mapLocation(r as Record<string, unknown>))
  }
  async getById(id: string): Promise<Location | null> {
    const row = getDb().prepare('SELECT * FROM locations WHERE id = ?').get(id)
    return row ? mapLocation(row as Record<string, unknown>) : null
  }
  async create(data: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location> {
    const id = crypto.randomUUID()
    getDb().prepare(
      'INSERT INTO locations (id, name, address, city, state, zip_code, phone, tax_rate, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, data.name, data.address, data.city, data.state, data.zip_code, data.phone, data.tax_rate, data.active ? 1 : 0)
    return (await this.getById(id))!
  }
  async update(id: string, data: Partial<Location>): Promise<Location> {
    const fields: string[] = []
    const values: unknown[] = []
    for (const [key, val] of Object.entries(data)) {
      if (key === 'id' || key === 'created_at' || key === 'updated_at') continue
      fields.push(`${key} = ?`)
      values.push(key === 'active' ? (val ? 1 : 0) : val)
    }
    if (fields.length > 0) {
      values.push(id)
      getDb().prepare(`UPDATE locations SET ${fields.join(', ')} WHERE id = ?`).run(...values)
    }
    return (await this.getById(id))!
  }
}

// ---- Employee Repo ----
class SQLiteEmployeeRepo implements IEmployeeRepo {
  async getAll(activeOnly = true): Promise<Employee[]> {
    const q = activeOnly ? 'SELECT * FROM employees WHERE active = 1 ORDER BY name' : 'SELECT * FROM employees ORDER BY name'
    return getDb().prepare(q).all().map(r => mapEmployee(r as Record<string, unknown>))
  }
  async getById(id: string): Promise<Employee | null> {
    const row = getDb().prepare('SELECT * FROM employees WHERE id = ?').get(id)
    return row ? mapEmployee(row as Record<string, unknown>) : null
  }
  async getByEmail(email: string): Promise<Employee | null> {
    const row = getDb().prepare('SELECT * FROM employees WHERE email = ?').get(email)
    return row ? mapEmployee(row as Record<string, unknown>) : null
  }
  async getByLocationId(locationId: string, activeOnly = true): Promise<Employee[]> {
    const q = activeOnly
      ? 'SELECT * FROM employees WHERE location_id = ? AND active = 1 ORDER BY name'
      : 'SELECT * FROM employees WHERE location_id = ? ORDER BY name'
    return getDb().prepare(q).all(locationId).map(r => mapEmployee(r as Record<string, unknown>))
  }
  async create(data: CreateEmployee): Promise<Employee> {
    const id = crypto.randomUUID()
    const pinHash = bcrypt.hashSync(data.pin, 10)
    getDb().prepare(
      'INSERT INTO employees (id, auth_user_id, name, email, pin_hash, role, location_id, active) VALUES (?, NULL, ?, ?, ?, ?, ?, 1)'
    ).run(id, data.name, data.email, pinHash, data.role, data.location_id || null)
    return (await this.getById(id))!
  }
  async update(id: string, data: Partial<Employee>): Promise<Employee> {
    const fields: string[] = []
    const values: unknown[] = []
    for (const [key, val] of Object.entries(data)) {
      if (key === 'id' || key === 'created_at' || key === 'updated_at') continue
      if (key === 'active') { fields.push('active = ?'); values.push(val ? 1 : 0); continue }
      fields.push(`${key} = ?`)
      values.push(val)
    }
    if (fields.length > 0) {
      values.push(id)
      getDb().prepare(`UPDATE employees SET ${fields.join(', ')} WHERE id = ?`).run(...values)
    }
    return (await this.getById(id))!
  }
}

// ---- Customer Repo ----
class SQLiteCustomerRepo implements ICustomerRepo {
  async getAll(limit = 100, offset = 0): Promise<Customer[]> {
    return getDb().prepare('SELECT * FROM customers ORDER BY last_name, first_name LIMIT ? OFFSET ?').all(limit, offset) as Customer[]
  }
  async getById(id: string): Promise<Customer | null> {
    return (getDb().prepare('SELECT * FROM customers WHERE id = ?').get(id) as Customer) || null
  }
  async search(query: string, limit = 20): Promise<Customer[]> {
    const pattern = `%${query}%`
    return getDb().prepare(
      `SELECT * FROM customers WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone LIKE ?
       ORDER BY last_name, first_name LIMIT ?`
    ).all(pattern, pattern, pattern, pattern, limit) as Customer[]
  }
  async create(data: CreateCustomer): Promise<Customer> {
    const id = crypto.randomUUID()
    getDb().prepare(
      'INSERT INTO customers (id, first_name, last_name, email, phone, address, city, state, zip_code, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, data.first_name, data.last_name, data.email || null, data.phone || null, data.address || null, data.city || null, data.state || null, data.zip_code || null, data.notes || null)
    return (await this.getById(id))!
  }
  async update(id: string, data: Partial<Customer>): Promise<Customer> {
    const fields: string[] = []
    const values: unknown[] = []
    for (const [key, val] of Object.entries(data)) {
      if (key === 'id' || key === 'created_at' || key === 'updated_at') continue
      fields.push(`${key} = ?`)
      values.push(val)
    }
    if (fields.length > 0) {
      values.push(id)
      getDb().prepare(`UPDATE customers SET ${fields.join(', ')} WHERE id = ?`).run(...values)
    }
    return (await this.getById(id))!
  }
}

// ---- Bike Repo ----
class SQLiteBikeRepo implements IBikeRepo {
  async getById(id: string): Promise<Bike | null> {
    return (getDb().prepare('SELECT * FROM bikes WHERE id = ?').get(id) as Bike) || null
  }
  async getBySerialNumber(serial: string): Promise<Bike | null> {
    return (getDb().prepare('SELECT * FROM bikes WHERE serial_number = ?').get(serial) as Bike) || null
  }
  async getByCustomerId(customerId: string): Promise<Bike[]> {
    return getDb().prepare('SELECT * FROM bikes WHERE customer_id = ? ORDER BY created_at DESC').all(customerId) as Bike[]
  }
  async create(data: CreateBike): Promise<Bike> {
    const id = crypto.randomUUID()
    getDb().prepare(
      'INSERT INTO bikes (id, serial_number, make, model, year, color, description, customer_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, data.serial_number || null, data.make || null, data.model || null, data.year || null, data.color || null, data.description || null, data.customer_id)
    return (await this.getById(id))!
  }
  async update(id: string, data: Partial<Bike>): Promise<Bike> {
    const fields: string[] = []
    const values: unknown[] = []
    for (const [key, val] of Object.entries(data)) {
      if (key === 'id' || key === 'created_at' || key === 'updated_at') continue
      fields.push(`${key} = ?`)
      values.push(val)
    }
    if (fields.length > 0) {
      values.push(id)
      getDb().prepare(`UPDATE bikes SET ${fields.join(', ')} WHERE id = ?`).run(...values)
    }
    return (await this.getById(id))!
  }
}

// ---- Status Repo ----
class SQLiteStatusRepo implements IStatusRepo {
  async getAll(activeOnly = true): Promise<WorkOrderStatusConfig[]> {
    const q = activeOnly
      ? 'SELECT * FROM work_order_status_config WHERE active = 1 ORDER BY sort_order'
      : 'SELECT * FROM work_order_status_config ORDER BY sort_order'
    return getDb().prepare(q).all().map(r => mapStatus(r as Record<string, unknown>))
  }
  async getById(id: string): Promise<WorkOrderStatusConfig | null> {
    const row = getDb().prepare('SELECT * FROM work_order_status_config WHERE id = ?').get(id)
    return row ? mapStatus(row as Record<string, unknown>) : null
  }
  async create(data: Omit<WorkOrderStatusConfig, 'id' | 'created_at'>): Promise<WorkOrderStatusConfig> {
    const id = crypto.randomUUID()
    getDb().prepare(
      'INSERT INTO work_order_status_config (id, name, color_hex, sort_order, is_terminal, active) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, data.name, data.color_hex, data.sort_order, data.is_terminal ? 1 : 0, data.active ? 1 : 0)
    return (await this.getById(id))!
  }
  async update(id: string, data: Partial<WorkOrderStatusConfig>): Promise<WorkOrderStatusConfig> {
    const fields: string[] = []
    const values: unknown[] = []
    for (const [key, val] of Object.entries(data)) {
      if (key === 'id' || key === 'created_at') continue
      if (key === 'is_terminal' || key === 'active') { fields.push(`${key} = ?`); values.push(val ? 1 : 0); continue }
      fields.push(`${key} = ?`)
      values.push(val)
    }
    if (fields.length > 0) {
      values.push(id)
      getDb().prepare(`UPDATE work_order_status_config SET ${fields.join(', ')} WHERE id = ?`).run(...values)
    }
    return (await this.getById(id))!
  }
}

// ---- Work Order Repo ----
class SQLiteWorkOrderRepo implements IWorkOrderRepo {
  private enrichWorkOrder(row: Record<string, unknown>): WorkOrderWithDetails {
    const db = getDb()
    const wo = row as unknown as WorkOrder
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(wo.customer_id) as Customer | undefined
    const bike = wo.bike_id ? db.prepare('SELECT * FROM bikes WHERE id = ?').get(wo.bike_id) as Bike | undefined : undefined
    const location = db.prepare('SELECT * FROM locations WHERE id = ?').get(wo.location_id)
    const technician = wo.assigned_technician_id ? db.prepare('SELECT * FROM employees WHERE id = ?').get(wo.assigned_technician_id) : undefined
    const status = db.prepare('SELECT * FROM work_order_status_config WHERE id = ?').get(wo.status_id)
    return {
      ...wo,
      customer: customer || undefined,
      bike: bike || undefined,
      location: location ? mapLocation(location as Record<string, unknown>) : undefined,
      technician: technician ? mapEmployee(technician as Record<string, unknown>) : undefined,
      status: status ? mapStatus(status as Record<string, unknown>) : undefined,
    }
  }

  async getById(id: number): Promise<WorkOrderWithDetails | null> {
    const row = getDb().prepare('SELECT * FROM work_orders WHERE id = ?').get(id)
    return row ? this.enrichWorkOrder(row as Record<string, unknown>) : null
  }

  async list(filters: WorkOrderFilters): Promise<WorkOrderWithDetails[]> {
    const conditions: string[] = []
    const params: unknown[] = []

    if (filters.status_id) { conditions.push('status_id = ?'); params.push(filters.status_id) }
    if (filters.technician_id) { conditions.push('assigned_technician_id = ?'); params.push(filters.technician_id) }
    if (filters.location_id) { conditions.push('location_id = ?'); params.push(filters.location_id) }
    if (filters.customer_id) { conditions.push('customer_id = ?'); params.push(filters.customer_id) }
    if (filters.bike_id) { conditions.push('bike_id = ?'); params.push(filters.bike_id) }
    if (filters.type) { conditions.push('type = ?'); params.push(filters.type) }
    if (filters.payment_status) { conditions.push('payment_status = ?'); params.push(filters.payment_status) }
    if (filters.date_start) { conditions.push('scheduled_start >= ?'); params.push(filters.date_start) }
    if (filters.date_end) { conditions.push('scheduled_start <= ?'); params.push(filters.date_end) }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const limit = filters.limit || 100
    const offset = filters.offset || 0

    const rows = getDb().prepare(
      `SELECT * FROM work_orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    ).all(...params, limit, offset)

    return rows.map(r => this.enrichWorkOrder(r as Record<string, unknown>))
  }

  async create(data: CreateWorkOrder): Promise<WorkOrder> {
    const db = getDb()
    const result = db.prepare(
      `INSERT INTO work_orders (customer_id, bike_id, location_id, assigned_technician_id, status_id, type,
        bay_number, scheduled_start, scheduled_end, work_description, external_notes, internal_notes, created_by, last_touched_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      data.customer_id, data.bike_id || null, data.location_id, data.assigned_technician_id || null,
      data.status_id, data.type, data.bay_number || null, data.scheduled_start || null,
      data.scheduled_end || null, data.work_description || null, data.external_notes || null,
      data.internal_notes || null, data.created_by || null, data.created_by || null
    )
    return (await this.getById(Number(result.lastInsertRowid)))! as WorkOrder
  }

  async update(id: number, data: Partial<WorkOrder>): Promise<WorkOrder> {
    const fields: string[] = []
    const values: unknown[] = []
    for (const [key, val] of Object.entries(data)) {
      if (key === 'id' || key === 'created_at') continue
      fields.push(`${key} = ?`)
      values.push(val)
    }
    if (fields.length > 0) {
      values.push(id)
      getDb().prepare(`UPDATE work_orders SET ${fields.join(', ')} WHERE id = ?`).run(...values)
    }
    return (await this.getById(id))! as WorkOrder
  }

  async search(params: WorkOrderFilters): Promise<SearchResult[]> {
    const db = getDb()
    const term = params.search ? `%${params.search}%` : null
    const conditions: string[] = []
    const queryParams: unknown[] = []

    if (term) {
      conditions.push(`(CAST(wo.id AS TEXT) LIKE ? OR c.first_name LIKE ? OR c.last_name LIKE ? OR b.serial_number LIKE ? OR e.name LIKE ?)`)
      queryParams.push(term, term, term, term, term)
    }
    if (params.status_id) { conditions.push('wo.status_id = ?'); queryParams.push(params.status_id) }
    if (params.technician_id) { conditions.push('wo.assigned_technician_id = ?'); queryParams.push(params.technician_id) }
    if (params.location_id) { conditions.push('wo.location_id = ?'); queryParams.push(params.location_id) }
    if (params.date_start) { conditions.push('wo.scheduled_start >= ?'); queryParams.push(params.date_start) }
    if (params.date_end) { conditions.push('wo.scheduled_start <= ?'); queryParams.push(params.date_end) }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    return db.prepare(`
      SELECT wo.id, (c.first_name || ' ' || c.last_name) as customer_name,
        (COALESCE(b.make, '') || ' ' || COALESCE(b.model, '')) as bike_info,
        b.serial_number, sc.name as status_name, sc.color_hex as status_color,
        e.name as technician_name, wo.scheduled_start, wo.type, wo.payment_status, wo.balance
      FROM work_orders wo
      LEFT JOIN customers c ON c.id = wo.customer_id
      LEFT JOIN bikes b ON b.id = wo.bike_id
      LEFT JOIN employees e ON e.id = wo.assigned_technician_id
      LEFT JOIN work_order_status_config sc ON sc.id = wo.status_id
      ${where}
      ORDER BY wo.created_at DESC LIMIT ? OFFSET ?
    `).all(...queryParams, params.limit || 50, params.offset || 0) as SearchResult[]
  }

  async getByBikeId(bikeId: string): Promise<WorkOrderWithDetails[]> {
    const rows = getDb().prepare('SELECT * FROM work_orders WHERE bike_id = ? ORDER BY created_at DESC').all(bikeId)
    return rows.map(r => this.enrichWorkOrder(r as Record<string, unknown>))
  }

  async getByCustomerId(customerId: string): Promise<WorkOrderWithDetails[]> {
    const rows = getDb().prepare('SELECT * FROM work_orders WHERE customer_id = ? ORDER BY created_at DESC').all(customerId)
    return rows.map(r => this.enrichWorkOrder(r as Record<string, unknown>))
  }
}

// ---- Line Item Repo (ACID: uses transactions for recalculation) ----
class SQLiteLineItemRepo implements ILineItemRepo {
  async getByWorkOrderId(workOrderId: number): Promise<LineItem[]> {
    return getDb().prepare('SELECT * FROM work_order_line_items WHERE work_order_id = ? ORDER BY sort_order').all(workOrderId).map(r => mapLineItem(r as Record<string, unknown>))
  }

  async create(data: CreateLineItem): Promise<LineItem> {
    const db = getDb()
    const id = crypto.randomUUID()

    // ACID transaction: insert line item + recalculate WO totals
    const insertAndRecalc = db.transaction(() => {
      // Get tax rate from WO's location
      const wo = db.prepare('SELECT location_id FROM work_orders WHERE id = ?').get(data.work_order_id) as { location_id: string }
      const location = db.prepare('SELECT tax_rate FROM locations WHERE id = ?').get(wo.location_id) as { tax_rate: number }
      const taxRate = location?.tax_rate || 0
      const taxAmount = Math.round(data.quantity * data.unit_price * taxRate * 100) / 100
      const total = Math.round((data.quantity * data.unit_price + taxAmount) * 100) / 100
      const sortOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 as next FROM work_order_line_items WHERE work_order_id = ?').get(data.work_order_id) as { next: number }).next

      db.prepare(
        'INSERT INTO work_order_line_items (id, work_order_id, description, type, quantity, unit_price, tax_rate, tax_amount, total, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(id, data.work_order_id, data.description, data.type, data.quantity, data.unit_price, taxRate, taxAmount, total, sortOrder)

      // Recalculate WO totals
      this.recalcWorkOrderTotals(db, data.work_order_id)
    })
    insertAndRecalc()

    return (db.prepare('SELECT * FROM work_order_line_items WHERE id = ?').get(id)) as LineItem
  }

  async update(id: string, data: Partial<LineItem>): Promise<LineItem> {
    const db = getDb()
    const existing = db.prepare('SELECT * FROM work_order_line_items WHERE id = ?').get(id) as LineItem

    const updateAndRecalc = db.transaction(() => {
      const fields: string[] = []
      const values: unknown[] = []
      for (const [key, val] of Object.entries(data)) {
        if (key === 'id' || key === 'created_at' || key === 'updated_at' || key === 'work_order_id') continue
        fields.push(`${key} = ?`)
        values.push(val)
      }

      // Recalculate tax if quantity or unit_price changed
      const qty = (data.quantity ?? existing.quantity) as number
      const price = (data.unit_price ?? existing.unit_price) as number
      const taxRate = existing.tax_rate
      const taxAmount = Math.round(qty * price * taxRate * 100) / 100
      const total = Math.round((qty * price + taxAmount) * 100) / 100
      fields.push('tax_amount = ?', 'total = ?')
      values.push(taxAmount, total)

      values.push(id)
      db.prepare(`UPDATE work_order_line_items SET ${fields.join(', ')} WHERE id = ?`).run(...values)
      this.recalcWorkOrderTotals(db, existing.work_order_id)
    })
    updateAndRecalc()

    return db.prepare('SELECT * FROM work_order_line_items WHERE id = ?').get(id) as LineItem
  }

  async delete(id: string): Promise<void> {
    const db = getDb()
    const item = db.prepare('SELECT work_order_id FROM work_order_line_items WHERE id = ?').get(id) as { work_order_id: number }

    const deleteAndRecalc = db.transaction(() => {
      db.prepare('DELETE FROM work_order_line_items WHERE id = ?').run(id)
      if (item) this.recalcWorkOrderTotals(db, item.work_order_id)
    })
    deleteAndRecalc()
  }

  private recalcWorkOrderTotals(db: ReturnType<typeof getDb>, workOrderId: number) {
    const charges = (db.prepare('SELECT COALESCE(SUM(total), 0) as sum FROM work_order_line_items WHERE work_order_id = ?').get(workOrderId) as { sum: number }).sum
    const paid = (db.prepare('SELECT COALESCE(SUM(amount), 0) as sum FROM work_order_payments WHERE work_order_id = ?').get(workOrderId) as { sum: number }).sum
    const balance = Math.round((charges - paid) * 100) / 100
    const paymentStatus = paid >= charges && charges > 0 ? 'paid' : paid > 0 && paid < charges ? 'partial' : 'unpaid'

    db.prepare('UPDATE work_orders SET total_charges = ?, total_paid = ?, balance = ?, payment_status = ? WHERE id = ?')
      .run(charges, paid, balance, paymentStatus, workOrderId)
  }
}

// ---- Payment Repo ----
class SQLitePaymentRepo implements IPaymentRepo {
  async getByWorkOrderId(workOrderId: number): Promise<Payment[]> {
    return getDb().prepare('SELECT * FROM work_order_payments WHERE work_order_id = ? ORDER BY created_at DESC').all(workOrderId) as Payment[]
  }

  async create(data: CreatePayment): Promise<Payment> {
    const db = getDb()
    const id = crypto.randomUUID()

    const insertAndRecalc = db.transaction(() => {
      db.prepare(
        'INSERT INTO work_order_payments (id, work_order_id, amount, method, reference, created_by) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, data.work_order_id, data.amount, data.method, data.reference || null, data.created_by || null)

      // Recalculate WO totals
      const charges = (db.prepare('SELECT COALESCE(SUM(total), 0) as sum FROM work_order_line_items WHERE work_order_id = ?').get(data.work_order_id) as { sum: number }).sum
      const paid = (db.prepare('SELECT COALESCE(SUM(amount), 0) as sum FROM work_order_payments WHERE work_order_id = ?').get(data.work_order_id) as { sum: number }).sum
      const balance = Math.round((charges - paid) * 100) / 100
      const paymentStatus = paid >= charges && charges > 0 ? 'paid' : paid > 0 && paid < charges ? 'partial' : 'unpaid'

      db.prepare('UPDATE work_orders SET total_charges = ?, total_paid = ?, balance = ?, payment_status = ? WHERE id = ?')
        .run(charges, paid, balance, paymentStatus, data.work_order_id)
    })
    insertAndRecalc()

    return db.prepare('SELECT * FROM work_order_payments WHERE id = ?').get(id) as Payment
  }
}

// ---- Note Repo ----
class SQLiteNoteRepo implements INoteRepo {
  async getByWorkOrderId(workOrderId: number): Promise<WorkOrderNote[]> {
    const rows = getDb().prepare(
      `SELECT n.*, e.name as created_by_name FROM work_order_notes n
       LEFT JOIN employees e ON e.id = n.created_by
       WHERE n.work_order_id = ? ORDER BY n.created_at DESC`
    ).all(workOrderId)
    return rows.map(r => mapNote(r as Record<string, unknown>))
  }

  async create(data: { work_order_id: number; content: string; is_internal: boolean; created_by?: string | null }): Promise<WorkOrderNote> {
    const id = crypto.randomUUID()
    getDb().prepare(
      'INSERT INTO work_order_notes (id, work_order_id, content, is_internal, created_by) VALUES (?, ?, ?, ?, ?)'
    ).run(id, data.work_order_id, data.content, data.is_internal ? 1 : 0, data.created_by || null)
    const row = getDb().prepare(
      `SELECT n.*, e.name as created_by_name FROM work_order_notes n LEFT JOIN employees e ON e.id = n.created_by WHERE n.id = ?`
    ).get(id)
    return mapNote(row as Record<string, unknown>)
  }
}

// ---- Audit Repo ----
class SQLiteAuditRepo implements IAuditRepo {
  async getByRecord(tableName: string, recordId: string): Promise<AuditLogEntry[]> {
    return getDb().prepare('SELECT * FROM audit_log WHERE table_name = ? AND record_id = ? ORDER BY created_at DESC').all(tableName, recordId) as AuditLogEntry[]
  }
  async getRecent(limit = 50): Promise<AuditLogEntry[]> {
    return getDb().prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?').all(limit) as AuditLogEntry[]
  }
}

// ---- Realtime Adapter (no-op for SQLite) ----
class SQLiteRealtimeAdapter implements IRealtimeAdapter {
  subscribe(_table: string, _filter: string | null, _callback: RealtimeCallback): string {
    // No-op: SQLite doesn't support real-time subscriptions
    return 'noop-' + crypto.randomUUID()
  }
  unsubscribe(_subscriptionId: string): void {
    // No-op
  }
}

// ---- Main Database Adapter ----
export class SQLiteDatabase implements IDatabase {
  locations = new SQLiteLocationRepo()
  employees = new SQLiteEmployeeRepo()
  customers = new SQLiteCustomerRepo()
  bikes = new SQLiteBikeRepo()
  workOrders = new SQLiteWorkOrderRepo()
  lineItems = new SQLiteLineItemRepo()
  payments = new SQLitePaymentRepo()
  notes = new SQLiteNoteRepo()
  statuses = new SQLiteStatusRepo()
  audit = new SQLiteAuditRepo()
  auth = new SQLiteAuthAdapter()
  realtime = new SQLiteRealtimeAdapter()

  getMode(): 'sqlite' | 'supabase' {
    return 'sqlite'
  }
}
