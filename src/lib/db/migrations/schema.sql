-- ============================================================
-- Travis Bike Shop — Database Schema
-- Compatible with SQLite (embedded) and PostgreSQL (Supabase)
-- ============================================================

-- LOCATIONS
CREATE TABLE IF NOT EXISTS locations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    phone TEXT,
    tax_rate REAL NOT NULL DEFAULT 0.0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- EMPLOYEES
CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    auth_user_id TEXT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    pin_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'technician' CHECK(role IN ('admin', 'service_advisor', 'technician', 'salesperson')),
    location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_employees_location ON employees(location_id);
CREATE INDEX IF NOT EXISTS idx_employees_active ON employees(active);
CREATE INDEX IF NOT EXISTS idx_employees_role ON employees(role);

-- CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

-- BIKES
CREATE TABLE IF NOT EXISTS bikes (
    id TEXT PRIMARY KEY,
    serial_number TEXT UNIQUE,
    make TEXT,
    model TEXT,
    year INTEGER,
    color TEXT,
    description TEXT,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bikes_serial ON bikes(serial_number);
CREATE INDEX IF NOT EXISTS idx_bikes_customer ON bikes(customer_id);

-- WORK ORDER STATUS CONFIG
CREATE TABLE IF NOT EXISTS work_order_status_config (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color_hex TEXT NOT NULL DEFAULT '#6B7280',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_terminal INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- WORK ORDERS
CREATE TABLE IF NOT EXISTS work_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    bike_id TEXT REFERENCES bikes(id) ON DELETE SET NULL,
    location_id TEXT NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    assigned_technician_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
    status_id TEXT NOT NULL REFERENCES work_order_status_config(id),
    type TEXT NOT NULL DEFAULT 'standard' CHECK(type IN ('standard', 'otd', 'build_stock', 'box_ship')),
    bay_number TEXT,
    scheduled_start TEXT,
    scheduled_end TEXT,
    work_description TEXT,
    external_notes TEXT,
    internal_notes TEXT,
    payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid', 'partial', 'paid', 'refunded')),
    total_charges REAL NOT NULL DEFAULT 0.00,
    total_paid REAL NOT NULL DEFAULT 0.00,
    balance REAL NOT NULL DEFAULT 0.00,
    pos_transaction_ref TEXT,
    created_by TEXT REFERENCES employees(id) ON DELETE SET NULL,
    last_touched_by TEXT REFERENCES employees(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT,
    closed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_wo_customer ON work_orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_wo_bike ON work_orders(bike_id);
CREATE INDEX IF NOT EXISTS idx_wo_location ON work_orders(location_id);
CREATE INDEX IF NOT EXISTS idx_wo_technician ON work_orders(assigned_technician_id);
CREATE INDEX IF NOT EXISTS idx_wo_status ON work_orders(status_id);
CREATE INDEX IF NOT EXISTS idx_wo_scheduled ON work_orders(scheduled_start, scheduled_end);
CREATE INDEX IF NOT EXISTS idx_wo_created ON work_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_wo_type ON work_orders(type);

-- WORK ORDER LINE ITEMS
CREATE TABLE IF NOT EXISTS work_order_line_items (
    id TEXT PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('part', 'labor')),
    quantity REAL NOT NULL DEFAULT 1.0,
    unit_price REAL NOT NULL DEFAULT 0.00,
    tax_rate REAL NOT NULL DEFAULT 0.0,
    tax_amount REAL NOT NULL DEFAULT 0.00,
    total REAL NOT NULL DEFAULT 0.00,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_line_items_wo ON work_order_line_items(work_order_id);

-- WORK ORDER PAYMENTS
CREATE TABLE IF NOT EXISTS work_order_payments (
    id TEXT PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    method TEXT NOT NULL CHECK(method IN ('cash', 'credit_card', 'debit_card', 'check', 'other')),
    reference TEXT,
    created_by TEXT REFERENCES employees(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_wo ON work_order_payments(work_order_id);

-- WORK ORDER NOTES
CREATE TABLE IF NOT EXISTS work_order_notes (
    id TEXT PRIMARY KEY,
    work_order_id INTEGER NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_internal INTEGER NOT NULL DEFAULT 1,
    created_by TEXT REFERENCES employees(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notes_wo ON work_order_notes(work_order_id);

-- AUDIT LOG
CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK(action IN ('INSERT', 'UPDATE', 'DELETE')),
    changed_by TEXT REFERENCES employees(id) ON DELETE SET NULL,
    old_data TEXT,
    new_data TEXT,
    changes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_table_record ON audit_log(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);

-- SESSIONS (for SQLite auth mode)
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- AUTO-UPDATE updated_at TRIGGER
CREATE TRIGGER IF NOT EXISTS trg_locations_updated_at AFTER UPDATE ON locations
BEGIN UPDATE locations SET updated_at = datetime('now') WHERE id = NEW.id; END;

CREATE TRIGGER IF NOT EXISTS trg_employees_updated_at AFTER UPDATE ON employees
BEGIN UPDATE employees SET updated_at = datetime('now') WHERE id = NEW.id; END;

CREATE TRIGGER IF NOT EXISTS trg_customers_updated_at AFTER UPDATE ON customers
BEGIN UPDATE customers SET updated_at = datetime('now') WHERE id = NEW.id; END;

CREATE TRIGGER IF NOT EXISTS trg_bikes_updated_at AFTER UPDATE ON bikes
BEGIN UPDATE bikes SET updated_at = datetime('now') WHERE id = NEW.id; END;

CREATE TRIGGER IF NOT EXISTS trg_work_orders_updated_at AFTER UPDATE ON work_orders
BEGIN UPDATE work_orders SET updated_at = datetime('now') WHERE id = NEW.id; END;

CREATE TRIGGER IF NOT EXISTS trg_line_items_updated_at AFTER UPDATE ON work_order_line_items
BEGIN UPDATE work_order_line_items SET updated_at = datetime('now') WHERE id = NEW.id; END;
