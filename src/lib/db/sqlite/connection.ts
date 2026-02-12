import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (db) return db

  const dataDir = path.join(process.cwd(), 'data')
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }

  const dbPath = path.join(dataDir, 'travis-bike-shop.db')
  db = new Database(dbPath)

  // ACID compliance settings
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('synchronous = NORMAL')
  db.pragma('busy_timeout = 5000')

  // Run migrations
  const schemaPath = path.join(process.cwd(), 'src', 'lib', 'db', 'migrations', 'schema.sql')
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf-8')
    db.exec(schema)
  }

  // Seed default data if empty
  seedDefaults(db)

  return db
}

function seedDefaults(db: Database.Database) {
  const statusCount = db.prepare('SELECT COUNT(*) as count FROM work_order_status_config').get() as { count: number }
  if (statusCount.count === 0) {
    const insert = db.prepare(
      'INSERT INTO work_order_status_config (id, name, color_hex, sort_order, is_terminal, active) VALUES (?, ?, ?, ?, ?, 1)'
    )
    const seedStatuses = db.transaction(() => {
      insert.run(crypto.randomUUID(), 'Pending', '#9CA3AF', 10, 0)
      insert.run(crypto.randomUUID(), 'Scheduled', '#3B82F6', 20, 0)
      insert.run(crypto.randomUUID(), 'In Progress', '#F59E0B', 30, 0)
      insert.run(crypto.randomUUID(), 'Waiting on Parts', '#EF4444', 40, 0)
      insert.run(crypto.randomUUID(), 'Ready for Pickup', '#10B981', 50, 0)
      insert.run(crypto.randomUUID(), 'Completed', '#6366F1', 60, 1)
      insert.run(crypto.randomUUID(), 'Closed', '#6B7280', 70, 1)
    })
    seedStatuses()
  }

  // Seed default admin if no employees exist
  const empCount = db.prepare('SELECT COUNT(*) as count FROM employees').get() as { count: number }
  if (empCount.count === 0) {
    // We need bcryptjs for hashing - import dynamically since this is server-only
    const bcrypt = require('bcryptjs')
    const pinHash = bcrypt.hashSync('1234', 10)

    // Seed a default location first
    const locationId = crypto.randomUUID()
    db.prepare(
      'INSERT INTO locations (id, name, address, city, state, zip_code, tax_rate, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)'
    ).run(locationId, 'Main Shop', '123 Bike Lane', 'Austin', 'TX', '78701', 0.0825)

    // Seed admin employee
    db.prepare(
      'INSERT INTO employees (id, auth_user_id, name, email, pin_hash, role, location_id, active) VALUES (?, NULL, ?, ?, ?, ?, ?, 1)'
    ).run(crypto.randomUUID(), 'Admin', 'admin@bikeshop.local', pinHash, 'admin', locationId)
  }
}

export function closeDb() {
  if (db) {
    db.close()
    db = null
  }
}
