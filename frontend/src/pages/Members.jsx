import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { Plus, Search, Edit2, Trash2, Eye } from 'lucide-react'
import {
  PageHeader, DataTable, Modal, Field, Avatar,
  StatusBadge, SectionCard, FilterChips, ProgressBar
} from '../components/UI'

const COLORS = ['#ff4d00','#3d9eff','#00e676','#b388ff','#ffd740','#18ffff','#ff5252','#00b0ff']
const colorFor = (name) => COLORS[name?.charCodeAt(0) % COLORS.length] || '#ff4d00'

const PLAN_DAYS = { MONTHLY: 30, QUARTERLY: 90, BIANNUAL: 180, YEARLY: 365 }

function MemberForm({ initial, trainers, onSave, onClose }) {
  const isEdit = !!initial
  const [form, setForm] = useState({
    name: initial?.user?.name || '',
    email: initial?.user?.email || '',
    password: '',
    phone: initial?.user?.phone || '',
    trainerId: initial?.trainerId || '',
    planType: initial?.planType || 'MONTHLY',
    batch: initial?.batch || 'Morning',
    membershipStatus: initial?.membershipStatus || 'ACTIVE',
    weight: initial?.weight || '',
    height: initial?.height || '',
    healthNotes: initial?.healthNotes || '',
    emergencyContact: initial?.emergencyContact || '',
    isActive: initial?.user?.isActive ?? true,
  })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.name || !form.email) return toast.error('Name and email are required')
    if (!isEdit && !form.password) return toast.error('Password is required for new member')
    setLoading(true)
    try {
      if (isEdit) {
        await api.put(`/members/${initial.id}`, form)
        toast.success('Member updated!')
      } else {
        await api.post('/members', form)
        toast.success('Member added! 🎉')
      }
      onSave()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error saving member')
    } finally { setLoading(false) }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Full Name">
          <input className="input" placeholder="Rahul Sharma" value={form.name} onChange={e => set('name', e.target.value)} />
        </Field>
        <Field label="Phone">
          <input className="input" placeholder="+91 98765 43210" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </Field>
      </div>
      <Field label="Email" className="mb-3">
        <input className="input" type="email" placeholder="member@email.com" value={form.email}
          onChange={e => set('email', e.target.value)} disabled={isEdit} />
      </Field>
      {!isEdit && (
        <Field label="Password" className="mb-3">
          <input className="input" type="password" placeholder="Min 6 characters" value={form.password} onChange={e => set('password', e.target.value)} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Assigned Trainer">
          <select className="select" value={form.trainerId} onChange={e => set('trainerId', e.target.value)}>
            <option value="">No trainer</option>
            {trainers.map(t => <option key={t.id} value={t.id}>{t.user?.name}</option>)}
          </select>
        </Field>
        <Field label="Batch">
          <select className="select" value={form.batch} onChange={e => set('batch', e.target.value)}>
            {['Morning','Evening','Afternoon','Personal Training'].map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Membership Plan">
          <select className="select" value={form.planType} onChange={e => set('planType', e.target.value)}>
            {['MONTHLY','QUARTERLY','BIANNUAL','YEARLY'].map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        {isEdit && (
          <Field label="Status">
            <select className="select" value={form.membershipStatus} onChange={e => set('membershipStatus', e.target.value)}>
              {['ACTIVE','INACTIVE','PAUSED','EXPIRED'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Weight (kg)">
          <input className="input" type="number" placeholder="75" value={form.weight} onChange={e => set('weight', e.target.value)} />
        </Field>
        <Field label="Height (cm)">
          <input className="input" type="number" placeholder="175" value={form.height} onChange={e => set('height', e.target.value)} />
        </Field>
      </div>
      <Field label="Health Notes" className="mb-3">
        <textarea className="input resize-none" rows={2} placeholder="Injuries, conditions..." value={form.healthNotes} onChange={e => set('healthNotes', e.target.value)} />
      </Field>
      <Field label="Emergency Contact" className="mb-4">
        <input className="input" placeholder="+91 98765 43210" value={form.emergencyContact} onChange={e => set('emergencyContact', e.target.value)} />
      </Field>
      {isEdit && (
        <label className="flex items-center gap-2 text-sm text-white/60 cursor-pointer mb-4">
          <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} className="accent-accent w-4 h-4" />
          Account active
        </label>
      )}
      <div className="flex gap-3">
        <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 disabled:opacity-60">
          {loading ? 'Saving...' : isEdit ? 'Update Member' : 'Add Member'}
        </button>
      </div>
    </>
  )
}

export default function Members() {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editMember, setEditMember] = useState(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [mRes, tRes] = await Promise.all([
        api.get('/members', { params: { search: search || undefined, status: filter !== 'all' ? filter.toUpperCase() : undefined } }),
        api.get('/trainers'),
      ])
      setMembers(mRes.data)
      setTrainers(tRes.data)
    } catch { toast.error('Failed to load data') }
    finally { setLoading(false) }
  }, [filter, search])

  useEffect(() => { fetchData() }, [fetchData])

  const handleDelete = async (m) => {
    if (!confirm(`Deactivate ${m.user.name}?`)) return
    try {
      await api.delete(`/members/${m.id}`)
      toast.success('Member deactivated')
      fetchData()
    } catch { toast.error('Failed') }
  }

  const openAdd = () => { setEditMember(null); setModalOpen(true) }
  const openEdit = (m) => { setEditMember(m); setModalOpen(true) }

  const columns = [
    {
      key: 'member', label: 'Member',
      render: m => (
        <div className="flex items-center gap-3">
          <Avatar name={m.user.name} color={colorFor(m.user.name)} />
          <div>
            <div className="font-medium text-sm">{m.user.name}</div>
            <div className="text-xs text-white/30 font-mono">{m.user.email}</div>
          </div>
        </div>
      )
    },
    { key: 'plan', label: 'Plan', render: m => <span className="text-sm text-white/60">{m.planType}</span> },
    { key: 'trainer', label: 'Trainer', render: m => <span className="text-sm text-white/60">{m.trainer?.user?.name || '—'}</span> },
    { key: 'batch', label: 'Batch', render: m => <span className="text-sm text-white/60">{m.batch}</span> },
    { key: 'attendance', label: 'Attendance', render: m => <ProgressBar value={m.attendancePct || 0} /> },
    {
      key: 'expiry', label: 'Expiry',
      render: m => {
        const d = new Date(m.planEndDate)
        const diff = Math.ceil((d - new Date()) / (1000 * 60 * 60 * 24))
        return (
          <div>
            <div className="text-sm font-mono">{d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'2-digit' })}</div>
            {diff > 0 && diff <= 7 && <div className="text-[10px] text-brand-yellow">Expiring in {diff}d</div>}
            {diff <= 0 && <div className="text-[10px] text-brand-red">Expired</div>}
          </div>
        )
      }
    },
    { key: 'status', label: 'Status', render: m => <StatusBadge status={m.membershipStatus} /> },
    {
      key: 'actions', label: 'Actions',
      render: m => (
        <div className="flex gap-1.5">
          <button onClick={e => { e.stopPropagation(); navigate(`/members/${m.id}`) }}
            className="btn-sm bg-surface-2 hover:bg-white/10 text-white/40 hover:text-white border border-white/5 flex items-center gap-1">
            <Eye size={12} /> View
          </button>
          <button onClick={e => { e.stopPropagation(); openEdit(m) }}
            className="btn-sm bg-surface-2 hover:bg-white/10 text-white/40 hover:text-white border border-white/5 flex items-center gap-1">
            <Edit2 size={12} />
          </button>
          <button onClick={e => { e.stopPropagation(); handleDelete(m) }}
            className="btn-sm bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 flex items-center gap-1">
            <Trash2 size={12} />
          </button>
        </div>
      )
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="MEMBERS"
        subtitle="Manage gym members, plans, and assignments"
        action={<button onClick={openAdd} className="btn-primary flex items-center gap-2"><Plus size={16} /> Add Member</button>}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input className="input pl-8 text-sm" placeholder="Search members..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <FilterChips
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'active', label: '✅ Active' },
            { value: 'inactive', label: '⏸ Inactive' },
            { value: 'expired', label: '❌ Expired' },
          ]}
        />
      </div>

      <SectionCard>
        <DataTable columns={columns} data={members} loading={loading} emptyMessage="No members found" />
      </SectionCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editMember ? `✏️ Edit Member — ${editMember.user.name}` : '👤 Add New Member'}
        size="lg"
      >
        <MemberForm
          initial={editMember}
          trainers={trainers}
          onSave={() => { setModalOpen(false); fetchData() }}
          onClose={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  )
}
