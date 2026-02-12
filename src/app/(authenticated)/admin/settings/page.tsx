'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Settings, Database, HardDrive, Download, CheckCircle, XCircle,
  Loader2, AlertTriangle, Plus, GripVertical, MapPin, Phone,
  ChevronRight, Info, Wrench, Globe, Shield, Server, FileCode,
  Palette, ToggleLeft, ToggleRight, Trash2, Building2
} from 'lucide-react'
import type { WorkOrderStatusConfig, Location } from '@/types'

// ─── Types ────────────────────────────────────────────────────────
type TabId = 'database' | 'schema' | 'statuses' | 'locations' | 'about'

interface DbConfig {
  mode: string
  supabase_url: string
  supabase_anon_key: string
  supabase_service_role_key: string
  has_supabase_url: boolean
  has_supabase_anon_key: boolean
  has_supabase_service_role_key: boolean
}

// ─── Tab Configuration ────────────────────────────────────────────
const TABS: { id: TabId; label: string; icon: typeof Settings }[] = [
  { id: 'database', label: 'Database', icon: Database },
  { id: 'schema', label: 'SQL Schema', icon: FileCode },
  { id: 'statuses', label: 'Statuses', icon: Palette },
  { id: 'locations', label: 'Locations', icon: MapPin },
  { id: 'about', label: 'About', icon: Info },
]

// ─── Color Presets ────────────────────────────────────────────────
const COLOR_PRESETS = [
  '#9CA3AF', '#3B82F6', '#F59E0B', '#EF4444', '#10B981',
  '#6366F1', '#6B7280', '#e85d04', '#8B5CF6', '#EC4899',
  '#14B8A6', '#F97316',
]

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════
export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('database')
  const [config, setConfig] = useState<DbConfig | null>(null)
  const [loading, setLoading] = useState(true)

  // Database form state
  const [dbMode, setDbMode] = useState<'sqlite' | 'supabase'>('sqlite')
  const [supabaseUrl, setSupabaseUrl] = useState('')
  const [supabaseAnonKey, setSupabaseAnonKey] = useState('')
  const [supabaseServiceKey, setSupabaseServiceKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [testing, setTesting] = useState(false)

  // Schema state
  const [schemaContent, setSchemaContent] = useState('')
  const [schemaType, setSchemaType] = useState<'supabase' | 'sqlite'>('supabase')
  const [schemaLoading, setSchemaLoading] = useState(false)

  // Statuses state
  const [statuses, setStatuses] = useState<WorkOrderStatusConfig[]>([])
  const [statusesLoading, setStatusesLoading] = useState(false)
  const [showNewStatus, setShowNewStatus] = useState(false)
  const [newStatus, setNewStatus] = useState({ name: '', color_hex: '#e85d04', sort_order: 0, is_terminal: false })
  const [statusSaving, setStatusSaving] = useState(false)

  // Locations state
  const [locations, setLocations] = useState<Location[]>([])
  const [locationsLoading, setLocationsLoading] = useState(false)
  const [showNewLocation, setShowNewLocation] = useState(false)
  const [newLocation, setNewLocation] = useState({ name: '', address: '', city: '', state: '', zip_code: '', phone: '', tax_rate: 0 })
  const [locationSaving, setLocationSaving] = useState(false)

  // ─── Fetch Config ─────────────────────────────────────────────
  useEffect(() => {
    fetchConfig()
  }, [])

  async function fetchConfig() {
    try {
      const res = await fetch('/api/admin/config')
      const data = await res.json()
      setConfig(data)
      setDbMode(data.mode)
      if (data.has_supabase_url) setSupabaseUrl(data.supabase_url)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  // ─── Database Actions ─────────────────────────────────────────
  async function handleTestConnection() {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/admin/config/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supabase_url: supabaseUrl, supabase_anon_key: supabaseAnonKey }),
      })
      const data = await res.json()
      setTestResult({ success: data.success, message: data.message || data.error })
    } catch {
      setTestResult({ success: false, message: 'Connection test failed' })
    } finally {
      setTesting(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    setSaveMessage(null)
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: dbMode,
          supabase_url: supabaseUrl,
          supabase_anon_key: supabaseAnonKey,
          supabase_service_role_key: supabaseServiceKey,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setSaveMessage({ type: 'success', text: data.message })
        fetchConfig()
      } else {
        setSaveMessage({ type: 'error', text: data.error })
      }
    } catch {
      setSaveMessage({ type: 'error', text: 'Failed to save configuration' })
    } finally {
      setSaving(false)
    }
  }

  // ─── Schema Actions ───────────────────────────────────────────
  const loadSchema = useCallback(async (type: 'supabase' | 'sqlite') => {
    setSchemaLoading(true)
    try {
      const res = await fetch(`/api/admin/schema?type=${type}`)
      const data = await res.json()
      setSchemaContent(data.content)
    } catch {
      setSchemaContent('Failed to load schema')
    } finally {
      setSchemaLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'schema') loadSchema(schemaType)
  }, [activeTab, schemaType, loadSchema])

  // ─── Statuses Actions ─────────────────────────────────────────
  const fetchStatuses = useCallback(async () => {
    setStatusesLoading(true)
    try {
      const res = await fetch('/api/statuses?active_only=false')
      const data = await res.json()
      setStatuses(data)
    } catch { /* ignore */ }
    finally { setStatusesLoading(false) }
  }, [])

  useEffect(() => {
    if (activeTab === 'statuses' && statuses.length === 0) fetchStatuses()
  }, [activeTab, statuses.length, fetchStatuses])

  async function handleCreateStatus() {
    setStatusSaving(true)
    try {
      const res = await fetch('/api/statuses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newStatus, active: true }),
      })
      if (res.ok) {
        setShowNewStatus(false)
        setNewStatus({ name: '', color_hex: '#e85d04', sort_order: 0, is_terminal: false })
        fetchStatuses()
      }
    } catch { /* ignore */ }
    finally { setStatusSaving(false) }
  }

  async function handleToggleStatus(status: WorkOrderStatusConfig) {
    try {
      await fetch(`/api/statuses/${status.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !status.active }),
      })
      fetchStatuses()
    } catch { /* ignore */ }
  }

  async function handleUpdateStatusColor(status: WorkOrderStatusConfig, color: string) {
    try {
      await fetch(`/api/statuses/${status.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color_hex: color }),
      })
      fetchStatuses()
    } catch { /* ignore */ }
  }

  // ─── Locations Actions ────────────────────────────────────────
  const fetchLocations = useCallback(async () => {
    setLocationsLoading(true)
    try {
      const res = await fetch('/api/locations')
      const data = await res.json()
      setLocations(data)
    } catch { /* ignore */ }
    finally { setLocationsLoading(false) }
  }, [])

  useEffect(() => {
    if (activeTab === 'locations' && locations.length === 0) fetchLocations()
  }, [activeTab, locations.length, fetchLocations])

  async function handleCreateLocation() {
    setLocationSaving(true)
    try {
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newLocation, active: true, tax_rate: Number(newLocation.tax_rate) || 0 }),
      })
      if (res.ok) {
        setShowNewLocation(false)
        setNewLocation({ name: '', address: '', city: '', state: '', zip_code: '', phone: '', tax_rate: 0 })
        fetchLocations()
      }
    } catch { /* ignore */ }
    finally { setLocationSaving(false) }
  }

  async function handleToggleLocation(loc: Location) {
    try {
      await fetch(`/api/locations/${loc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !loc.active }),
      })
      fetchLocations()
    } catch { /* ignore */ }
  }

  // ─── Loading State ────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-[#e85d04]" />
      </div>
    )
  }

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════
  return (
    <div className="space-y-6 max-w-5xl">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#e85d04] flex items-center justify-center shadow-lg shadow-[#e85d04]/20">
          <Settings className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500">Manage database, statuses, locations, and system configuration</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1">
          {TABS.map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 pb-3 pt-1 text-sm font-medium border-b-2 transition-colors
                  ${activeTab === tab.id
                    ? 'border-[#e85d04] text-[#e85d04]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* ─── DATABASE TAB ──────────────────────────────────────── */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          {/* Current Mode Banner */}
          <div className={`flex items-center gap-4 p-4 rounded-xl border
            ${config?.mode === 'supabase'
              ? 'bg-green-50 border-green-200'
              : 'bg-amber-50 border-amber-200'}`}
          >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center
              ${config?.mode === 'supabase' ? 'bg-green-100' : 'bg-amber-100'}`}>
              {config?.mode === 'supabase'
                ? <Globe className="h-5 w-5 text-green-600" />
                : <HardDrive className="h-5 w-5 text-amber-600" />}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">
                {config?.mode === 'supabase' ? 'Supabase (Cloud)' : 'SQLite (Local)'} Mode Active
              </p>
              <p className="text-sm text-gray-500">
                {config?.mode === 'supabase'
                  ? 'Connected to Supabase PostgreSQL — real-time sync across all locations'
                  : 'Running on embedded SQLite — single-device, no real-time sync'}
              </p>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
              ${config?.mode === 'supabase' ? 'bg-green-200 text-green-800' : 'bg-amber-200 text-amber-800'}`}>
              {config?.mode === 'supabase' ? 'Cloud' : 'Local'}
            </div>
          </div>

          {/* Mode Selector */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Server className="h-5 w-5 text-gray-400" />
              Database Mode
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setDbMode('sqlite')}
                className={`p-5 rounded-xl border-2 text-left transition-all
                  ${dbMode === 'sqlite'
                    ? 'border-[#e85d04] bg-[#e85d04]/5 shadow-sm shadow-[#e85d04]/10'
                    : 'border-gray-200 hover:border-gray-300'}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center
                    ${dbMode === 'sqlite' ? 'bg-[#e85d04]/15' : 'bg-gray-100'}`}>
                    <HardDrive className={`h-4 w-4 ${dbMode === 'sqlite' ? 'text-[#e85d04]' : 'text-gray-500'}`} />
                  </div>
                  <span className="font-semibold text-gray-900">SQLite (Local)</span>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Embedded database. No setup required. Works offline. Single device only.
                </p>
              </button>

              <button
                onClick={() => setDbMode('supabase')}
                className={`p-5 rounded-xl border-2 text-left transition-all
                  ${dbMode === 'supabase'
                    ? 'border-[#e85d04] bg-[#e85d04]/5 shadow-sm shadow-[#e85d04]/10'
                    : 'border-gray-200 hover:border-gray-300'}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center
                    ${dbMode === 'supabase' ? 'bg-[#e85d04]/15' : 'bg-gray-100'}`}>
                    <Globe className={`h-4 w-4 ${dbMode === 'supabase' ? 'text-[#e85d04]' : 'text-gray-500'}`} />
                  </div>
                  <span className="font-semibold text-gray-900">Supabase (Cloud)</span>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed">
                  PostgreSQL cloud database. Real-time sync. Multi-location support.
                </p>
              </button>
            </div>

            {/* Supabase Credentials */}
            {dbMode === 'supabase' && (
              <div className="space-y-4 pt-5 border-t border-gray-100">
                <h3 className="font-medium text-gray-900 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-gray-400" />
                  Supabase Credentials
                </h3>

                <div className="grid gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Project URL
                    </label>
                    <input
                      type="url"
                      value={supabaseUrl}
                      onChange={e => setSupabaseUrl(e.target.value)}
                      placeholder="https://your-project.supabase.co"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Anon / Publishable Key
                    </label>
                    <input
                      type="password"
                      value={supabaseAnonKey}
                      onChange={e => setSupabaseAnonKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIs..."
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                    {config?.has_supabase_anon_key && !supabaseAnonKey && (
                      <p className="text-xs text-gray-400 mt-1">Currently set (masked): {config.supabase_anon_key}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Service Role Key
                    </label>
                    <input
                      type="password"
                      value={supabaseServiceKey}
                      onChange={e => setSupabaseServiceKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIs..."
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                    {config?.has_supabase_service_role_key && !supabaseServiceKey && (
                      <p className="text-xs text-gray-400 mt-1">Currently set (masked): {config.supabase_service_role_key}</p>
                    )}
                    <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Keep this key secret. Never expose it in client-side code.
                    </p>
                  </div>
                </div>

                {/* Test Connection */}
                <div className="flex items-center gap-4 pt-2">
                  <button
                    onClick={handleTestConnection}
                    disabled={testing || !supabaseUrl || !supabaseAnonKey}
                    className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 disabled:opacity-50 flex items-center gap-2 transition-colors"
                  >
                    {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                    Test Connection
                  </button>
                  {testResult && (
                    <div className={`flex items-center gap-2 text-sm ${testResult.success ? 'text-green-600' : 'text-red-600'}`}>
                      {testResult.success ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      <span>{testResult.message}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Save */}
            <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
              <button
                onClick={handleSave}
                disabled={saving || (dbMode === 'supabase' && (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey))}
                className="px-6 py-2.5 bg-[#e85d04] text-white rounded-lg text-sm font-semibold hover:bg-[#d45304] disabled:opacity-50 flex items-center gap-2 transition-colors shadow-sm"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save Configuration
              </button>
              {dbMode !== config?.mode && (
                <p className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Server restart required after changing database mode
                </p>
              )}
              {saveMessage && (
                <p className={`text-sm font-medium ${saveMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {saveMessage.text}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── SCHEMA TAB ────────────────────────────────────────── */}
      {activeTab === 'schema' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            {/* Schema header + download buttons */}
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Database Schema Files</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Download or preview the SQL needed to set up your database.
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href="/api/admin/schema?type=supabase&download=true"
                  className="px-4 py-2 bg-[#e85d04] text-white rounded-lg text-sm font-medium hover:bg-[#d45304] flex items-center gap-2 transition-colors shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  Supabase SQL
                </a>
                <a
                  href="/api/admin/schema?type=sqlite&download=true"
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 flex items-center gap-2 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  SQLite SQL
                </a>
              </div>
            </div>

            {/* Schema type toggle */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setSchemaType('supabase')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors
                  ${schemaType === 'supabase'
                    ? 'bg-[#e85d04] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                Supabase (PostgreSQL)
              </button>
              <button
                onClick={() => setSchemaType('sqlite')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors
                  ${schemaType === 'sqlite'
                    ? 'bg-[#e85d04] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                SQLite
              </button>
            </div>

            {/* Schema code preview */}
            <div className="bg-[#1a1a2e] rounded-xl p-4 max-h-[450px] overflow-auto border border-gray-700">
              {schemaLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-[#e85d04]" />
                </div>
              ) : (
                <pre className="text-xs text-green-400 font-mono whitespace-pre overflow-x-auto leading-relaxed">
                  {schemaContent}
                </pre>
              )}
            </div>

            {/* Copy button */}
            <div className="mt-3 flex justify-end">
              <button
                onClick={() => { navigator.clipboard.writeText(schemaContent) }}
                className="px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Copy to Clipboard
              </button>
            </div>
          </div>

          {/* Setup Instructions */}
          <div className="bg-[#e85d04]/5 rounded-xl border border-[#e85d04]/20 p-6">
            <h3 className="font-semibold text-[#d45304] mb-3 flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Supabase Setup Instructions
            </h3>
            <ol className="text-sm text-gray-700 space-y-2">
              {[
                'Create a new project at supabase.com',
                'Go to SQL Editor in your Supabase dashboard',
                'Click "Download Supabase SQL" above and paste the contents into the editor',
                'Click "Run" to create all tables, functions, triggers, and RLS policies',
                'Go to Authentication → Hooks and enable the Custom Access Token hook',
                <>Point it to <code className="bg-[#e85d04]/10 text-[#d45304] px-1.5 py-0.5 rounded text-xs font-mono">public.custom_access_token_hook</code></>,
                'Copy your credentials from Project Settings → API',
                'Enter them in the Database tab above, switch to Supabase mode, and save',
              ].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#e85d04]/15 text-[#e85d04] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* ─── STATUSES TAB ──────────────────────────────────────── */}
      {activeTab === 'statuses' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Work Order Statuses</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Configure the workflow stages for work orders. Terminal statuses mark a work order as complete.
                </p>
              </div>
              <button
                onClick={() => setShowNewStatus(true)}
                className="px-4 py-2 bg-[#e85d04] text-white rounded-lg text-sm font-medium hover:bg-[#d45304] flex items-center gap-2 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Add Status
              </button>
            </div>

            {/* New Status Form */}
            {showNewStatus && (
              <div className="mb-5 p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
                <h3 className="font-medium text-gray-900 text-sm">New Status</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                    <input
                      value={newStatus.name}
                      onChange={e => setNewStatus(s => ({ ...s, name: e.target.value }))}
                      placeholder="e.g. Quality Check"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Sort Order</label>
                    <input
                      type="number"
                      value={newStatus.sort_order}
                      onChange={e => setNewStatus(s => ({ ...s, sort_order: Number(e.target.value) }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>
                  <div className="flex items-end gap-4">
                    <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newStatus.is_terminal}
                        onChange={e => setNewStatus(s => ({ ...s, is_terminal: e.target.checked }))}
                        className="rounded border-gray-300 text-[#e85d04] focus:ring-[#e85d04]"
                      />
                      Terminal
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-2">Color</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {COLOR_PRESETS.map(c => (
                      <button
                        key={c}
                        onClick={() => setNewStatus(s => ({ ...s, color_hex: c }))}
                        className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110
                          ${newStatus.color_hex === c ? 'border-gray-900 scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input
                      type="color"
                      value={newStatus.color_hex}
                      onChange={e => setNewStatus(s => ({ ...s, color_hex: e.target.value }))}
                      className="w-7 h-7 rounded-full cursor-pointer border-0 p-0"
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={handleCreateStatus}
                    disabled={statusSaving || !newStatus.name}
                    className="px-4 py-2 bg-[#e85d04] text-white rounded-lg text-sm font-medium hover:bg-[#d45304] disabled:opacity-50 flex items-center gap-2"
                  >
                    {statusSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Create Status
                  </button>
                  <button
                    onClick={() => setShowNewStatus(false)}
                    className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Status List */}
            {statusesLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#e85d04]" />
              </div>
            ) : (
              <div className="space-y-2">
                {statuses.sort((a, b) => a.sort_order - b.sort_order).map(status => (
                  <div
                    key={status.id}
                    className={`flex items-center gap-4 p-3.5 rounded-xl border transition-colors
                      ${status.active ? 'bg-white border-gray-200 hover:border-gray-300' : 'bg-gray-50 border-gray-100 opacity-60'}`}
                  >
                    <GripVertical className="h-4 w-4 text-gray-300" />

                    {/* Color swatch with picker */}
                    <div className="relative group">
                      <div
                        className="w-5 h-5 rounded-full border border-gray-200 cursor-pointer"
                        style={{ backgroundColor: status.color_hex }}
                      />
                      <div className="hidden group-hover:flex absolute top-8 left-0 z-10 bg-white rounded-lg shadow-xl border border-gray-200 p-2 gap-1.5 flex-wrap w-[160px]">
                        {COLOR_PRESETS.map(c => (
                          <button
                            key={c}
                            onClick={() => handleUpdateStatusColor(status, c)}
                            className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110
                              ${status.color_hex === c ? 'border-gray-900' : 'border-transparent'}`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <span className={`flex-1 text-sm font-medium ${status.active ? 'text-gray-900' : 'text-gray-500 line-through'}`}>
                      {status.name}
                    </span>

                    <span className="text-xs text-gray-400 w-16 text-center">
                      Order: {status.sort_order}
                    </span>

                    {status.is_terminal && (
                      <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded text-xs font-medium">
                        Terminal
                      </span>
                    )}

                    <button
                      onClick={() => handleToggleStatus(status)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                      title={status.active ? 'Deactivate' : 'Activate'}
                    >
                      {status.active
                        ? <ToggleRight className="h-5 w-5 text-green-500" />
                        : <ToggleLeft className="h-5 w-5 text-gray-400" />}
                    </button>
                  </div>
                ))}

                {statuses.length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    <Palette className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No statuses configured</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── LOCATIONS TAB ─────────────────────────────────────── */}
      {activeTab === 'locations' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Shop Locations</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Manage your bike shop locations. Each work order is assigned to a location.
                </p>
              </div>
              <button
                onClick={() => setShowNewLocation(true)}
                className="px-4 py-2 bg-[#e85d04] text-white rounded-lg text-sm font-medium hover:bg-[#d45304] flex items-center gap-2 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Add Location
              </button>
            </div>

            {/* New Location Form */}
            {showNewLocation && (
              <div className="mb-5 p-5 bg-gray-50 rounded-xl border border-gray-200 space-y-4">
                <h3 className="font-medium text-gray-900 text-sm">New Location</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Location Name *</label>
                    <input
                      value={newLocation.name}
                      onChange={e => setNewLocation(l => ({ ...l, name: e.target.value }))}
                      placeholder="e.g. Downtown Shop"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                    <input
                      value={newLocation.phone}
                      onChange={e => setNewLocation(l => ({ ...l, phone: e.target.value }))}
                      placeholder="(555) 123-4567"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Street Address</label>
                    <input
                      value={newLocation.address}
                      onChange={e => setNewLocation(l => ({ ...l, address: e.target.value }))}
                      placeholder="123 Main Street"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">City</label>
                    <input
                      value={newLocation.city}
                      onChange={e => setNewLocation(l => ({ ...l, city: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">State</label>
                      <input
                        value={newLocation.state}
                        onChange={e => setNewLocation(l => ({ ...l, state: e.target.value }))}
                        maxLength={2}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ZIP</label>
                      <input
                        value={newLocation.zip_code}
                        onChange={e => setNewLocation(l => ({ ...l, zip_code: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Tax %</label>
                      <input
                        type="number"
                        step="0.01"
                        value={newLocation.tax_rate}
                        onChange={e => setNewLocation(l => ({ ...l, tax_rate: Number(e.target.value) }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e85d04] focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={handleCreateLocation}
                    disabled={locationSaving || !newLocation.name}
                    className="px-4 py-2 bg-[#e85d04] text-white rounded-lg text-sm font-medium hover:bg-[#d45304] disabled:opacity-50 flex items-center gap-2"
                  >
                    {locationSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Create Location
                  </button>
                  <button
                    onClick={() => setShowNewLocation(false)}
                    className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Location List */}
            {locationsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#e85d04]" />
              </div>
            ) : (
              <div className="space-y-3">
                {locations.map(loc => (
                  <div
                    key={loc.id}
                    className={`p-4 rounded-xl border transition-colors
                      ${loc.active ? 'bg-white border-gray-200 hover:border-gray-300' : 'bg-gray-50 border-gray-100 opacity-60'}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center mt-0.5
                          ${loc.active ? 'bg-[#e85d04]/10' : 'bg-gray-100'}`}>
                          <Building2 className={`h-4 w-4 ${loc.active ? 'text-[#e85d04]' : 'text-gray-400'}`} />
                        </div>
                        <div>
                          <h3 className={`font-semibold text-sm ${loc.active ? 'text-gray-900' : 'text-gray-500'}`}>
                            {loc.name}
                          </h3>
                          {(loc.address || loc.city) && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              {[loc.address, loc.city, loc.state, loc.zip_code].filter(Boolean).join(', ')}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-1.5">
                            {loc.phone && (
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Phone className="h-3 w-3" /> {loc.phone}
                              </span>
                            )}
                            <span className="text-xs text-gray-400">
                              Tax: {(loc.tax_rate * 100).toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleLocation(loc)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        title={loc.active ? 'Deactivate' : 'Activate'}
                      >
                        {loc.active
                          ? <ToggleRight className="h-5 w-5 text-green-500" />
                          : <ToggleLeft className="h-5 w-5 text-gray-400" />}
                      </button>
                    </div>
                  </div>
                ))}

                {locations.length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No locations configured</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── ABOUT TAB ─────────────────────────────────────────── */}
      {activeTab === 'about' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-[#e85d04] flex items-center justify-center shadow-lg shadow-[#e85d04]/20">
                <Wrench className="h-7 w-7 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Travis Bike Shop WOS</h2>
                <p className="text-sm text-gray-500">Work Order & Scheduling System</p>
              </div>
            </div>

            <div className="chain-divider mb-6" />

            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <InfoRow label="Version" value="1.0.0" />
              <InfoRow label="Framework" value="Next.js 15 (App Router)" />
              <InfoRow label="Database" value={config?.mode === 'supabase' ? 'Supabase (PostgreSQL)' : 'SQLite (Embedded)'} />
              <InfoRow label="Language" value="TypeScript" />
              <InfoRow label="Styling" value="TailwindCSS" />
              <InfoRow label="Auth" value="PIN-based (bcrypt + JWT)" />
              <InfoRow label="ACID Compliance" value="Yes (both SQLite & PostgreSQL)" />
              <InfoRow label="Real-time" value={config?.mode === 'supabase' ? 'Supabase Realtime' : 'Polling (5s)'} />
            </div>

            <div className="chain-divider my-6" />

            <div>
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">Features</h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  'Multi-location support',
                  'Color-coded calendar (day/week/month)',
                  'Role-based access control',
                  'Work order lifecycle tracking',
                  'Customer & bike management',
                  'Serial number tracking',
                  'Line items (parts & labor)',
                  'Independent payment tracking',
                  'Print receipts',
                  'Global search & filters',
                  'Audit logging',
                  'SQLite ↔ Supabase toggle',
                ].map(feature => (
                  <div key={feature} className="flex items-center gap-2 text-sm text-gray-600">
                    <ChevronRight className="h-3 w-3 text-[#e85d04] shrink-0" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Helper Components ──────────────────────────────────────────
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="text-sm font-medium text-gray-900 mt-0.5">{value}</p>
    </div>
  )
}
