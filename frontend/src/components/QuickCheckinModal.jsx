import { useState, useEffect } from 'react'
import { X, Search, CheckCircle } from 'lucide-react'
import api from '../utils/api'
import toast from 'react-hot-toast'

export default function QuickCheckinModal({ onClose }) {
  const [search, setSearch] = useState('')
  const [members, setMembers] = useState([])
  const [selected, setSelected] = useState(null)
  const [classes, setClasses] = useState([])
  const [classId, setClassId] = useState('')
  const [status, setStatus] = useState('PRESENT')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/classes').then(r => setClasses(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (search.length < 2) { setMembers([]); return }
    const t = setTimeout(() => {
      api.get(`/members?search=${search}`).then(r => setMembers(r.data.slice(0, 6))).catch(() => {})
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const handleCheckin = async () => {
    if (!selected) return toast.error('Select a member first')
    setLoading(true)
    try {
      await api.post('/attendance', { memberId: selected.id, classId: classId || undefined, status })
      toast.success(`${selected.user.name} marked as ${status}!`)
      onClose()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-lg">⚡ Quick Check-In</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white"><X size={18} /></button>
        </div>

        {/* Member search */}
        <div className="mb-3">
          <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-1.5">Search Member</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input className="input pl-8" placeholder="Name or email..."
              value={search} onChange={e => { setSearch(e.target.value); setSelected(null) }} autoFocus />
          </div>
        </div>

        {/* Results */}
        {!selected && members.length > 0 && (
          <div className="bg-bg-2 border border-white/10 rounded-xl overflow-hidden mb-3">
            {members.map(m => (
              <button key={m.id} onClick={() => { setSelected(m); setSearch(m.user.name); setMembers([]) }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                <div className="w-8 h-8 rounded-lg bg-accent/20 text-accent text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {m.user.name.split(' ').map(n=>n[0]).join('').slice(0,2)}
                </div>
                <div className="text-left">
                  <div className="text-sm font-medium">{m.user.name}</div>
                  <div className="text-xs text-white/30">{m.batch} · {m.planType}</div>
                </div>
                <span className={`badge badge-${m.membershipStatus.toLowerCase()} ml-auto`}>{m.membershipStatus}</span>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="bg-accent/5 border border-accent/20 rounded-xl px-4 py-3 mb-3 flex items-center gap-3">
            <CheckCircle size={16} className="text-accent flex-shrink-0" />
            <div>
              <div className="text-sm font-semibold">{selected.user.name}</div>
              <div className="text-xs text-white/40">{selected.batch} · {selected.planType}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-1.5">Status</label>
            <select className="select" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="PRESENT">✅ Present</option>
              <option value="LATE">🕐 Late</option>
              <option value="ABSENT">❌ Absent</option>
              <option value="MISSED">⚠️ Missed</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-1.5">Class</label>
            <select className="select" value={classId} onChange={e => setClassId(e.target.value)}>
              <option value="">No class</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleCheckin} disabled={!selected || loading}
            className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? 'Marking...' : '✅ Confirm Check-In'}
          </button>
        </div>
      </div>
    </div>
  )
}
