-- ============================================================
-- Travis Bike Shop — Supabase (PostgreSQL) Schema
-- Run this in the Supabase SQL Editor or as a migration
-- ============================================================

-- ENUMS
CREATE TYPE employee_role AS ENUM ('admin', 'service_advisor', 'technician', 'salesperson');
CREATE TYPE work_order_type AS ENUM ('standard', 'otd', 'build_stock', 'box_ship');
CREATE TYPE line_item_type AS ENUM ('part', 'labor');
CREATE TYPE payment_method AS ENUM ('cash', 'credit_card', 'debit_card', 'check', 'other');
CREATE TYPE payment_status AS ENUM ('unpaid', 'partial', 'paid', 'refunded');
CREATE TYPE audit_action AS ENUM ('INSERT', 'UPDATE', 'DELETE');

-- ============================================================
-- TABLES
-- ============================================================

-- LOCATIONS
CREATE TABLE locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    phone TEXT,
    tax_rate DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_locations_active ON locations(active);

-- EMPLOYEES
CREATE TABLE employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    pin_hash TEXT NOT NULL,
    role employee_role NOT NULL DEFAULT 'technician',
    location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_employees_auth_user ON employees(auth_user_id);
CREATE INDEX idx_employees_location ON employees(location_id);
CREATE INDEX idx_employees_active ON employees(active);
CREATE INDEX idx_employees_role ON employees(role);

-- CUSTOMERS
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_customers_name ON customers(last_name, first_name);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_search ON customers
    USING GIN (to_tsvector('english',
        coalesce(first_name, '') || ' ' ||
        coalesce(last_name, '') || ' ' ||
        coalesce(email, '') || ' ' ||
        coalesce(phone, '')));

-- BIKES
CREATE TABLE bikes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial_number TEXT UNIQUE,
    make TEXT,
    model TEXT,
    year INTEGER,
    color TEXT,
    description TEXT,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bikes_serial ON bikes(serial_number) WHERE serial_number IS NOT NULL;
CREATE INDEX idx_bikes_customer ON bikes(customer_id);

-- WORK ORDER STATUS CONFIG
CREATE TABLE work_order_status_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    color_hex TEXT NOT NULL DEFAULT '#6B7280',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_terminal BOOLEAN NOT NULL DEFAULT false,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_status_config_sort ON work_order_status_config(sort_order);

-- WORK ORDERS
CREATE TABLE work_orders (
    id BIGSERIAL PRIMARY KEY,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    bike_id UUID REFERENCES bikes(id) ON DELETE SET NULL,
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
    assigned_technician_id UUID REFERENCES employees(id) ON DELETE SET NULL,
    status_id UUID NOT NULL REFERENCES work_order_status_config(id),
    type work_order_type NOT NULL DEFAULT 'standard',
    bay_number TEXT,
    scheduled_start TIMESTAMPTZ,
    scheduled_end TIMESTAMPTZ,
    work_description TEXT,
    external_notes TEXT,
    internal_notes TEXT,
    payment_status payment_status NOT NULL DEFAULT 'unpaid',
    total_charges DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_paid DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    balance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    pos_transaction_ref TEXT,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    last_touched_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ
);

CREATE INDEX idx_wo_customer ON work_orders(customer_id);
CREATE INDEX idx_wo_bike ON work_orders(bike_id);
CREATE INDEX idx_wo_location ON work_orders(location_id);
CREATE INDEX idx_wo_technician ON work_orders(assigned_technician_id);
CREATE INDEX idx_wo_status ON work_orders(status_id);
CREATE INDEX idx_wo_scheduled ON work_orders(scheduled_start, scheduled_end);
CREATE INDEX idx_wo_created ON work_orders(created_at DESC);
CREATE INDEX idx_wo_type ON work_orders(type);
CREATE INDEX idx_wo_payment_status ON work_orders(payment_status);

-- WORK ORDER LINE ITEMS
CREATE TABLE work_order_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_id BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    type line_item_type NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax_rate DECIMAL(5,4) NOT NULL DEFAULT 0.0000,
    tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_line_items_wo ON work_order_line_items(work_order_id);

-- WORK ORDER PAYMENTS
CREATE TABLE work_order_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_id BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    method payment_method NOT NULL,
    reference TEXT,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_wo ON work_order_payments(work_order_id);

-- WORK ORDER NOTES
CREATE TABLE work_order_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_id BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT true,
    created_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notes_wo ON work_order_notes(work_order_id);
CREATE INDEX idx_notes_created ON work_order_notes(created_at DESC);

-- AUDIT LOG
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    action audit_action NOT NULL,
    changed_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    old_data JSONB,
    new_data JSONB,
    changes JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_table_record ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_created ON audit_log(created_at DESC);
CREATE INDEX idx_audit_changed_by ON audit_log(changed_by);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Recalculate work order financial totals
CREATE OR REPLACE FUNCTION recalculate_work_order_totals(wo_id BIGINT)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_charges DECIMAL(10,2);
    v_paid DECIMAL(10,2);
BEGIN
    SELECT COALESCE(SUM(total), 0) INTO v_charges
    FROM work_order_line_items WHERE work_order_id = wo_id;

    SELECT COALESCE(SUM(amount), 0) INTO v_paid
    FROM work_order_payments WHERE work_order_id = wo_id;

    UPDATE work_orders SET
        total_charges = v_charges,
        total_paid = v_paid,
        balance = v_charges - v_paid,
        payment_status = CASE
            WHEN v_paid >= v_charges AND v_charges > 0 THEN 'paid'::payment_status
            WHEN v_paid > 0 AND v_paid < v_charges THEN 'partial'::payment_status
            ELSE 'unpaid'::payment_status
        END,
        updated_at = now()
    WHERE id = wo_id;
END;
$$;

-- Auto-calculate line item totals with tax
CREATE OR REPLACE FUNCTION calculate_line_item_total()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    loc_tax_rate DECIMAL(5,4);
BEGIN
    SELECT l.tax_rate INTO loc_tax_rate
    FROM work_orders wo JOIN locations l ON l.id = wo.location_id
    WHERE wo.id = NEW.work_order_id;

    NEW.tax_rate := COALESCE(loc_tax_rate, 0);
    NEW.tax_amount := ROUND(NEW.quantity * NEW.unit_price * NEW.tax_rate, 2);
    NEW.total := ROUND(NEW.quantity * NEW.unit_price + NEW.tax_amount, 2);
    RETURN NEW;
END;
$$;

-- Search work orders
CREATE OR REPLACE FUNCTION search_work_orders(
    search_term TEXT DEFAULT NULL,
    filter_status UUID DEFAULT NULL,
    filter_technician UUID DEFAULT NULL,
    filter_location UUID DEFAULT NULL,
    filter_date_start TIMESTAMPTZ DEFAULT NULL,
    filter_date_end TIMESTAMPTZ DEFAULT NULL,
    result_limit INTEGER DEFAULT 50,
    result_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id BIGINT, customer_name TEXT, bike_info TEXT, serial_number TEXT,
    status_name TEXT, status_color TEXT, technician_name TEXT,
    scheduled_start TIMESTAMPTZ, type work_order_type,
    wo_payment_status payment_status, balance DECIMAL
) LANGUAGE plpgsql STABLE SECURITY DEFINER AS $$
BEGIN
    RETURN QUERY
    SELECT wo.id,
        (c.first_name || ' ' || c.last_name)::TEXT,
        (COALESCE(b.make, '') || ' ' || COALESCE(b.model, ''))::TEXT,
        b.serial_number,
        sc.name, sc.color_hex, e.name,
        wo.scheduled_start, wo.type, wo.payment_status, wo.balance
    FROM work_orders wo
    LEFT JOIN customers c ON c.id = wo.customer_id
    LEFT JOIN bikes b ON b.id = wo.bike_id
    LEFT JOIN employees e ON e.id = wo.assigned_technician_id
    LEFT JOIN work_order_status_config sc ON sc.id = wo.status_id
    WHERE (search_term IS NULL OR (
        wo.id::TEXT ILIKE '%' || search_term || '%'
        OR c.first_name ILIKE '%' || search_term || '%'
        OR c.last_name ILIKE '%' || search_term || '%'
        OR b.serial_number ILIKE '%' || search_term || '%'
        OR e.name ILIKE '%' || search_term || '%'))
    AND (filter_status IS NULL OR wo.status_id = filter_status)
    AND (filter_technician IS NULL OR wo.assigned_technician_id = filter_technician)
    AND (filter_location IS NULL OR wo.location_id = filter_location)
    AND (filter_date_start IS NULL OR wo.scheduled_start >= filter_date_start)
    AND (filter_date_end IS NULL OR wo.scheduled_start <= filter_date_end)
    ORDER BY wo.created_at DESC
    LIMIT result_limit OFFSET result_offset;
END;
$$;

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Line item tax calculation
CREATE TRIGGER trg_line_item_calc
    BEFORE INSERT OR UPDATE ON work_order_line_items
    FOR EACH ROW EXECUTE FUNCTION calculate_line_item_total();

-- Recalc WO totals on line item changes
CREATE OR REPLACE FUNCTION trg_recalc_wo_on_line_item()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM recalculate_work_order_totals(OLD.work_order_id);
    ELSE
        PERFORM recalculate_work_order_totals(NEW.work_order_id);
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_wo_line_item_totals
    AFTER INSERT OR UPDATE OR DELETE ON work_order_line_items
    FOR EACH ROW EXECUTE FUNCTION trg_recalc_wo_on_line_item();

-- Recalc WO totals on payment changes
CREATE OR REPLACE FUNCTION trg_recalc_wo_on_payment()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM recalculate_work_order_totals(OLD.work_order_id);
    ELSE
        PERFORM recalculate_work_order_totals(NEW.work_order_id);
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_wo_payment_totals
    AFTER INSERT OR UPDATE OR DELETE ON work_order_payments
    FOR EACH ROW EXECUTE FUNCTION trg_recalc_wo_on_payment();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER trg_locations_updated BEFORE UPDATE ON locations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_employees_updated BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_bikes_updated BEFORE UPDATE ON bikes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_work_orders_updated BEFORE UPDATE ON work_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_line_items_updated BEFORE UPDATE ON work_order_line_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Audit log trigger
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    employee_uuid UUID;
    old_json JSONB; new_json JSONB; diff_json JSONB; record_pk TEXT;
BEGIN
    BEGIN
        employee_uuid := (current_setting('request.jwt.claims', true)::JSONB ->> 'employee_id')::UUID;
    EXCEPTION WHEN OTHERS THEN employee_uuid := NULL;
    END;

    IF TG_OP = 'INSERT' THEN
        new_json := to_jsonb(NEW);
        record_pk := COALESCE(new_json->>'id', (NEW).id::TEXT);
        INSERT INTO audit_log (id, table_name, record_id, action, changed_by, new_data)
        VALUES (gen_random_uuid(), TG_TABLE_NAME, record_pk, 'INSERT', employee_uuid, new_json);
    ELSIF TG_OP = 'UPDATE' THEN
        old_json := to_jsonb(OLD); new_json := to_jsonb(NEW);
        SELECT jsonb_object_agg(key, new_json->key) INTO diff_json
        FROM jsonb_each(new_json) WHERE new_json->key IS DISTINCT FROM old_json->key AND key NOT IN ('updated_at');
        record_pk := COALESCE(new_json->>'id', (NEW).id::TEXT);
        IF diff_json IS NOT NULL THEN
            INSERT INTO audit_log (id, table_name, record_id, action, changed_by, old_data, new_data, changes)
            VALUES (gen_random_uuid(), TG_TABLE_NAME, record_pk, 'UPDATE', employee_uuid, old_json, new_json, diff_json);
        END IF;
    ELSIF TG_OP = 'DELETE' THEN
        old_json := to_jsonb(OLD);
        record_pk := COALESCE(old_json->>'id', (OLD).id::TEXT);
        INSERT INTO audit_log (id, table_name, record_id, action, changed_by, old_data)
        VALUES (gen_random_uuid(), TG_TABLE_NAME, record_pk, 'DELETE', employee_uuid, old_json);
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER audit_work_orders AFTER INSERT OR UPDATE OR DELETE ON work_orders FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_customers AFTER INSERT OR UPDATE OR DELETE ON customers FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_bikes AFTER INSERT OR UPDATE OR DELETE ON bikes FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_employees AFTER INSERT OR UPDATE OR DELETE ON employees FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bikes ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_order_status_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION auth.employee_role() RETURNS employee_role AS $$
  SELECT (auth.jwt() ->> 'user_role')::employee_role;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION auth.employee_id() RETURNS UUID AS $$
  SELECT (auth.jwt() ->> 'employee_id')::UUID;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Policies: locations
CREATE POLICY "locations_select" ON locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "locations_admin" ON locations FOR ALL TO authenticated
    USING (auth.employee_role() = 'admin') WITH CHECK (auth.employee_role() = 'admin');

-- Policies: employees
CREATE POLICY "employees_select" ON employees FOR SELECT TO authenticated USING (true);
CREATE POLICY "employees_admin" ON employees FOR ALL TO authenticated
    USING (auth.employee_role() = 'admin') WITH CHECK (auth.employee_role() = 'admin');

-- Policies: customers & bikes (all staff can CRUD)
CREATE POLICY "customers_all" ON customers FOR ALL TO authenticated USING (true);
CREATE POLICY "bikes_all" ON bikes FOR ALL TO authenticated USING (true);

-- Policies: work orders
CREATE POLICY "wo_select" ON work_orders FOR SELECT TO authenticated
    USING (auth.employee_role() IN ('admin', 'service_advisor', 'salesperson')
           OR assigned_technician_id = auth.employee_id());
CREATE POLICY "wo_insert" ON work_orders FOR INSERT TO authenticated
    WITH CHECK (auth.employee_role() IN ('admin', 'service_advisor'));
CREATE POLICY "wo_update" ON work_orders FOR UPDATE TO authenticated
    USING (auth.employee_role() IN ('admin', 'service_advisor')
           OR assigned_technician_id = auth.employee_id());

-- Policies: WO sub-tables (follow parent WO access)
CREATE POLICY "li_all" ON work_order_line_items FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM work_orders wo WHERE wo.id = work_order_id
        AND (auth.employee_role() IN ('admin','service_advisor','salesperson')
             OR wo.assigned_technician_id = auth.employee_id())));

CREATE POLICY "pay_all" ON work_order_payments FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM work_orders wo WHERE wo.id = work_order_id
        AND (auth.employee_role() IN ('admin','service_advisor','salesperson')
             OR wo.assigned_technician_id = auth.employee_id())));

CREATE POLICY "notes_all" ON work_order_notes FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM work_orders wo WHERE wo.id = work_order_id
        AND (auth.employee_role() IN ('admin','service_advisor','salesperson')
             OR wo.assigned_technician_id = auth.employee_id())));

-- Policies: status config
CREATE POLICY "sc_select" ON work_order_status_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "sc_admin" ON work_order_status_config FOR ALL TO authenticated
    USING (auth.employee_role() = 'admin') WITH CHECK (auth.employee_role() = 'admin');

-- Policies: audit log (admin read-only)
CREATE POLICY "audit_select" ON audit_log FOR SELECT TO authenticated
    USING (auth.employee_role() = 'admin');

-- ============================================================
-- CUSTOM AUTH HOOK (inject claims into JWT)
-- ============================================================

CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event JSONB)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    claims JSONB; emp RECORD;
BEGIN
    claims := event->'claims';
    SELECT e.id, e.role, e.location_id INTO emp
    FROM employees e WHERE e.auth_user_id = (event->>'user_id')::UUID AND e.active = true;

    IF emp IS NOT NULL THEN
        claims := jsonb_set(claims, '{user_role}', to_jsonb(emp.role::TEXT));
        claims := jsonb_set(claims, '{employee_id}', to_jsonb(emp.id::TEXT));
        claims := jsonb_set(claims, '{location_id}', to_jsonb(emp.location_id::TEXT));
    ELSE
        claims := jsonb_set(claims, '{user_role}', '"none"');
    END IF;

    event := jsonb_set(event, '{claims}', claims);
    RETURN event;
END;
$$;

GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook TO supabase_auth_admin;
GRANT SELECT ON TABLE public.employees TO supabase_auth_admin;

-- ============================================================
-- ENABLE REALTIME
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE work_orders;
ALTER PUBLICATION supabase_realtime ADD TABLE work_order_notes;
ALTER PUBLICATION supabase_realtime ADD TABLE work_order_line_items;
ALTER PUBLICATION supabase_realtime ADD TABLE work_order_payments;

ALTER TABLE work_orders REPLICA IDENTITY FULL;
ALTER TABLE work_order_notes REPLICA IDENTITY FULL;
ALTER TABLE work_order_line_items REPLICA IDENTITY FULL;
ALTER TABLE work_order_payments REPLICA IDENTITY FULL;

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO work_order_status_config (id, name, color_hex, sort_order, is_terminal) VALUES
    (gen_random_uuid(), 'Pending',           '#9CA3AF', 10, false),
    (gen_random_uuid(), 'Scheduled',         '#3B82F6', 20, false),
    (gen_random_uuid(), 'In Progress',       '#F59E0B', 30, false),
    (gen_random_uuid(), 'Waiting on Parts',  '#EF4444', 40, false),
    (gen_random_uuid(), 'Ready for Pickup',  '#10B981', 50, false),
    (gen_random_uuid(), 'Completed',         '#6366F1', 60, true),
    (gen_random_uuid(), 'Closed',            '#6B7280', 70, true);
