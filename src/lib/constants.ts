export const WORK_ORDER_TYPES = ['standard', 'otd', 'build_stock', 'box_ship'] as const
export type WorkOrderType = typeof WORK_ORDER_TYPES[number]

export const WORK_ORDER_TYPE_LABELS: Record<WorkOrderType, string> = {
  standard: 'Standard Service',
  otd: 'Out-the-Door',
  build_stock: 'Build for Stock',
  box_ship: 'Box to Ship',
}

export const EMPLOYEE_ROLES = ['admin', 'service_advisor', 'technician', 'salesperson'] as const
export type EmployeeRole = typeof EMPLOYEE_ROLES[number]

export const EMPLOYEE_ROLE_LABELS: Record<EmployeeRole, string> = {
  admin: 'Admin / Manager',
  service_advisor: 'Service Advisor',
  technician: 'Technician',
  salesperson: 'Salesperson',
}

export const PAYMENT_METHODS = ['cash', 'credit_card', 'debit_card', 'check', 'other'] as const
export type PaymentMethod = typeof PAYMENT_METHODS[number]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  credit_card: 'Credit Card',
  debit_card: 'Debit Card',
  check: 'Check',
  other: 'Other',
}

export const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid', 'refunded'] as const
export type PaymentStatus = typeof PAYMENT_STATUSES[number]

export const LINE_ITEM_TYPES = ['part', 'labor'] as const
export type LineItemType = typeof LINE_ITEM_TYPES[number]

export const DAY_START_HOUR = 7
export const DAY_END_HOUR = 20

export const DEFAULT_STATUSES = [
  { name: 'Pending', color_hex: '#9CA3AF', sort_order: 10, is_terminal: false },
  { name: 'Scheduled', color_hex: '#3B82F6', sort_order: 20, is_terminal: false },
  { name: 'In Progress', color_hex: '#F59E0B', sort_order: 30, is_terminal: false },
  { name: 'Waiting on Parts', color_hex: '#EF4444', sort_order: 40, is_terminal: false },
  { name: 'Ready for Pickup', color_hex: '#10B981', sort_order: 50, is_terminal: false },
  { name: 'Completed', color_hex: '#6366F1', sort_order: 60, is_terminal: true },
  { name: 'Closed', color_hex: '#6B7280', sort_order: 70, is_terminal: true },
] as const
