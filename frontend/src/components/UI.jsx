import { X, Loader2 } from 'lucide-react'

// ── Stat Card ──
export function StatCard({ icon, label, value, delta, deltaType, color }) {
  const colors = {
    orange: { bar: 'from-accent to-accent-2', icon: 'bg-accent/10 text-accent-2', val: 'text-accent-2' },
    blue:   { bar: 'from-blue-600 to-brand-blue', icon: 'bg-brand-blue/10 text-brand-blue', val: 'text-brand-blue' },
    green:  { bar: 'from-green-600 to-brand-green', icon: 'bg-brand-green/10 text-brand-green', val: 'text-brand-green' },
    purple: { bar: 'from-purple-600 to-brand-purple', icon: 'bg-brand-purple/10 text-brand-purple', val: 'text-brand-purple' },
    red:    { bar: 'from-red-600 to-brand-red', icon: 'bg-brand-red/10 text-brand-red', val: 'text-brand-red' },
  }
  const c = colors[color] || colors.orange
  return (
    <div className="stat-card group">
      <div className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r ${c.bar}`} />
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3 ${c.icon}`}>{icon}</div>
      <div className={`font-display text-4xl tracking-wide mb-1 ${c.val}`}>{value}</div>
      <div className="text-white/40 text-xs font-medium uppercase tracking-wider">{label}</div>
      {delta && (
        <div className={`text-xs mt-1.5 ${deltaType === 'up' ? 'text-brand-green' : deltaType === 'down' ? 'text-brand-red' : 'text-white/30'}`}>
          {delta}
        </div>
      )}
    </div>
  )
}

// ── Page Header ──
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="section-title">{title}</h1>
        {subtitle && <p className="text-white/40 text-sm mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

// ── Data Table ──
export function DataTable({ columns, data, loading, emptyMessage = 'No records found', onRowClick }) {
  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 size={24} className="text-accent animate-spin" />
    </div>
  )
  if (!data?.length) return (
    <div className="text-center py-16">
      <div className="text-4xl mb-3">📭</div>
      <div className="text-white/30 text-sm">{emptyMessage}</div>
    </div>
  )
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key} className="table-header" style={col.width ? { width: col.width } : {}}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={row.id || i} className={`table-row ${onRowClick ? 'cursor-pointer' : ''}`}
              onClick={() => onRowClick?.(row)}>
              {columns.map(col => (
                <td key={col.key} className="table-cell">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Modal ──
export function Modal({ open, onClose, title, children, size = 'default' }) {
  if (!open) return null
  const sizes = { sm: 'max-w-sm', default: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal animate-slide-up ${sizes[size]}`}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-lg">{title}</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ── Form Field ──
export function Field({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-1.5">{label}</label>
      {children}
    </div>
  )
}

// ── Avatar ──
export function Avatar({ name, color = '#ff4d00', size = 'md' }) {
  const initials = name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??'
  const sizes = { sm: 'w-7 h-7 text-[10px]', md: 'w-9 h-9 text-xs', lg: 'w-12 h-12 text-sm', xl: 'w-16 h-16 text-lg' }
  return (
    <div className={`${sizes[size]} rounded-xl flex items-center justify-center font-bold flex-shrink-0`}
      style={{ background: `${color}22`, color }}>
      {initials}
    </div>
  )
}

// ── Progress Bar ──
export function ProgressBar({ value, max = 100, color }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  const cls = color || (pct >= 80 ? 'bg-brand-green' : pct >= 60 ? 'bg-brand-yellow' : 'bg-brand-red')
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-bg-3 rounded-full h-1.5 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${cls}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold w-9 text-right" style={{ color: pct >= 80 ? '#00e676' : pct >= 60 ? '#ffd740' : '#ff5252' }}>
        {pct}%
      </span>
    </div>
  )
}

// ── Attendance Badge ──
export function AttBadge({ status }) {
  const map = {
    PRESENT: 'badge-present', ABSENT: 'badge-absent',
    LATE: 'badge-late', MISSED: 'badge-missed'
  }
  const icons = { PRESENT: '✅', ABSENT: '❌', LATE: '🕐', MISSED: '⚠️' }
  return <span className={`badge ${map[status] || ''}`}>{icons[status]} {status}</span>
}

// ── Status Badge ──
export function StatusBadge({ status }) {
  const map = {
    ACTIVE: 'badge-active', INACTIVE: 'badge-inactive',
    PAUSED: 'badge-paused', EXPIRED: 'badge-expired',
    PENDING: 'badge-pending', APPROVED: 'badge-approved', REJECTED: 'badge-rejected',
    ADMIN: 'badge-admin', TRAINER: 'badge-trainer', MEMBER: 'badge-member',
  }
  return <span className={`badge ${map[status] || 'badge-inactive'}`}>{status}</span>
}

// ── Filter Chips ──
export function FilterChips({ options, value, onChange }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map(opt => (
        <button key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
            value === opt.value
              ? 'bg-accent/10 text-accent border-accent/40'
              : 'bg-transparent text-white/40 border-white/10 hover:border-white/20 hover:text-white/60'
          }`}>
          {opt.label}
        </button>
      ))}
    </div>
  )
}

// ── Export Buttons ──
export function ExportButtons({ onExport }) {
  return (
    <div className="flex gap-2">
      {['CSV', 'Excel', 'PDF'].map(type => (
        <button key={type} onClick={() => onExport(type.toLowerCase())}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-2 border border-white/10 hover:border-white/20 text-white/50 hover:text-white rounded-lg text-xs font-semibold transition-all">
          {type === 'CSV' ? '📄' : type === 'Excel' ? '📊' : '📑'} {type}
        </button>
      ))}
    </div>
  )
}

// ── Section Card ──
export function SectionCard({ title, action, children, className = '' }) {
  return (
    <div className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

// ── Loader ──
export function Loader() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 size={28} className="text-accent animate-spin" />
    </div>
  )
}

// ── Empty State ──
export function Empty({ icon = '📭', message, action }) {
  return (
    <div className="text-center py-14">
      <div className="text-4xl mb-3">{icon}</div>
      <div className="text-white/30 text-sm mb-4">{message}</div>
      {action}
    </div>
  )
}
