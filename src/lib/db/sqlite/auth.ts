import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { getDb } from './connection'
import type { IAuthAdapter } from '../types'
import type { AuthSession, Employee } from '@/types'

const SECRET = new TextEncoder().encode(process.env.AUTH_SECRET || 'travis-bike-shop-dev-secret')
const TOKEN_EXPIRY = '24h'

export class SQLiteAuthAdapter implements IAuthAdapter {
  async login(employeeId: string, pin: string): Promise<AuthSession> {
    const db = getDb()
    const employee = db.prepare('SELECT * FROM employees WHERE id = ? AND active = 1').get(employeeId) as Employee | undefined

    if (!employee) {
      throw new Error('Employee not found or inactive')
    }

    const pinValid = bcrypt.compareSync(pin, employee.pin_hash)
    if (!pinValid) {
      throw new Error('Invalid PIN')
    }

    // Create JWT token
    const token = await new SignJWT({
      employee_id: employee.id,
      employee_name: employee.name,
      user_role: employee.role,
      location_id: employee.location_id,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(TOKEN_EXPIRY)
      .setSubject(employee.id)
      .sign(SECRET)

    // Store session
    const sessionId = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    db.prepare('INSERT INTO sessions (id, employee_id, token, expires_at) VALUES (?, ?, ?, ?)')
      .run(sessionId, employee.id, token, expiresAt)

    return {
      employee_id: employee.id,
      employee_name: employee.name,
      role: employee.role,
      location_id: employee.location_id,
      token,
    }
  }

  async logout(token: string): Promise<void> {
    const db = getDb()
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
  }

  async validateSession(token: string): Promise<AuthSession | null> {
    try {
      const { payload } = await jwtVerify(token, SECRET)

      // Check session exists and hasn't expired in DB
      const db = getDb()
      const session = db.prepare(
        'SELECT * FROM sessions WHERE token = ? AND expires_at > datetime(\'now\')'
      ).get(token) as { employee_id: string } | undefined

      if (!session) return null

      return {
        employee_id: payload.employee_id as string,
        employee_name: payload.employee_name as string,
        role: payload.user_role as AuthSession['role'],
        location_id: (payload.location_id as string) || null,
        token,
      }
    } catch {
      return null
    }
  }
}
