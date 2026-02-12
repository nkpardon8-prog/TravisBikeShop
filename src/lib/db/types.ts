import type {
  Location, Employee, Customer, Bike, WorkOrder, WorkOrderWithDetails,
  WorkOrderStatusConfig, LineItem, Payment, WorkOrderNote, AuditLogEntry,
  WorkOrderFilters, SearchResult, CreateWorkOrder, CreateLineItem,
  CreatePayment, CreateCustomer, CreateBike, CreateEmployee, AuthSession,
} from '@/types'

export interface ILocationRepo {
  getAll(): Promise<Location[]>
  getById(id: string): Promise<Location | null>
  create(data: Omit<Location, 'id' | 'created_at' | 'updated_at'>): Promise<Location>
  update(id: string, data: Partial<Location>): Promise<Location>
}

export interface IEmployeeRepo {
  getAll(activeOnly?: boolean): Promise<Employee[]>
  getById(id: string): Promise<Employee | null>
  getByEmail(email: string): Promise<Employee | null>
  getByLocationId(locationId: string, activeOnly?: boolean): Promise<Employee[]>
  create(data: CreateEmployee): Promise<Employee>
  update(id: string, data: Partial<Employee>): Promise<Employee>
}

export interface ICustomerRepo {
  getAll(limit?: number, offset?: number): Promise<Customer[]>
  getById(id: string): Promise<Customer | null>
  search(query: string, limit?: number): Promise<Customer[]>
  create(data: CreateCustomer): Promise<Customer>
  update(id: string, data: Partial<Customer>): Promise<Customer>
}

export interface IBikeRepo {
  getById(id: string): Promise<Bike | null>
  getBySerialNumber(serial: string): Promise<Bike | null>
  getByCustomerId(customerId: string): Promise<Bike[]>
  create(data: CreateBike): Promise<Bike>
  update(id: string, data: Partial<Bike>): Promise<Bike>
}

export interface IWorkOrderRepo {
  getById(id: number): Promise<WorkOrderWithDetails | null>
  list(filters: WorkOrderFilters): Promise<WorkOrderWithDetails[]>
  create(data: CreateWorkOrder): Promise<WorkOrder>
  update(id: number, data: Partial<WorkOrder>): Promise<WorkOrder>
  search(params: WorkOrderFilters): Promise<SearchResult[]>
  getByBikeId(bikeId: string): Promise<WorkOrderWithDetails[]>
  getByCustomerId(customerId: string): Promise<WorkOrderWithDetails[]>
}

export interface ILineItemRepo {
  getByWorkOrderId(workOrderId: number): Promise<LineItem[]>
  create(data: CreateLineItem): Promise<LineItem>
  update(id: string, data: Partial<LineItem>): Promise<LineItem>
  delete(id: string): Promise<void>
}

export interface IPaymentRepo {
  getByWorkOrderId(workOrderId: number): Promise<Payment[]>
  create(data: CreatePayment): Promise<Payment>
}

export interface INoteRepo {
  getByWorkOrderId(workOrderId: number): Promise<WorkOrderNote[]>
  create(data: { work_order_id: number; content: string; is_internal: boolean; created_by?: string | null }): Promise<WorkOrderNote>
}

export interface IStatusRepo {
  getAll(activeOnly?: boolean): Promise<WorkOrderStatusConfig[]>
  getById(id: string): Promise<WorkOrderStatusConfig | null>
  create(data: Omit<WorkOrderStatusConfig, 'id' | 'created_at'>): Promise<WorkOrderStatusConfig>
  update(id: string, data: Partial<WorkOrderStatusConfig>): Promise<WorkOrderStatusConfig>
}

export interface IAuditRepo {
  getByRecord(tableName: string, recordId: string): Promise<AuditLogEntry[]>
  getRecent(limit?: number): Promise<AuditLogEntry[]>
}

export interface IAuthAdapter {
  login(employeeId: string, pin: string): Promise<AuthSession>
  logout(token: string): Promise<void>
  validateSession(token: string): Promise<AuthSession | null>
}

export type RealtimeCallback = (payload: {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  new: Record<string, unknown>
  old: Record<string, unknown>
}) => void

export interface IRealtimeAdapter {
  subscribe(table: string, filter: string | null, callback: RealtimeCallback): string
  unsubscribe(subscriptionId: string): void
}

export interface IDatabase {
  locations: ILocationRepo
  employees: IEmployeeRepo
  customers: ICustomerRepo
  bikes: IBikeRepo
  workOrders: IWorkOrderRepo
  lineItems: ILineItemRepo
  payments: IPaymentRepo
  notes: INoteRepo
  statuses: IStatusRepo
  audit: IAuditRepo
  auth: IAuthAdapter
  realtime: IRealtimeAdapter
  getMode(): 'sqlite' | 'supabase'
}
