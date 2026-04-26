import { useEffect, useState } from 'react'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { Plus, Edit2, Trash2 } from 'lucide-react'
import { PageHeader, SectionCard, DataTable, Modal, Field, StatusBadge } from '../components/UI'
import { useAuth } from '../contexts/AuthContext'

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const COLORS = { orange: '#ff4d00', blue: '#3d9eff', green: '#00e676', purple: '#b388ff', red: '#ff5252', cyan: '#18ffff' }
const colorBg = (c) => `${COLORS[c] || COLORS.orange}20`
const colorBorder = (c) => `${COLORS[c] || COLORS.orange}50`

function ClassForm({ initial, trainers, onSave, onClose }) {
  const isEdit = !!initial
  const [form, setForm] = useState({
    name: initial?.name || '',
    trainerId: initial?.trainerId || '',
    batch: initial?.batch || 'Morning',
    startTime: initial?.startTime || '06:00',
    endTime: initial?.endTime || '07:30',
    daysOfWeek: initial?.daysOfWeek || [1,2,3,4,5],
    capacity: initial?.capacity || 15,
    color: initial?.color || 'orange',
    isActive: initial?.isActive ?? true,
  })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const toggleDay = (d) => set('daysOfWeek', form.daysOfWeek.includes(d) ? form.daysOfWeek.filter(x=>x!==d) : [...form.daysOfWeek, d].sort())

  const handleSubmit = async () => {
    if (!form.name || !form.trainerId) return toast.error('Name and trainer required')
    setLoading(true)
    try {
      if (isEdit) {
        await api.put(`/classes/${initial.id}`, form)
        toast.success('Class updated!')
      } else {
        await api.post('/classes', form)
        toast.success('Class added!')
      }
      onSave()
    } catch (e) { toast.error(e.response?.data?.error || 'Error') }
    finally { setLoading(false) }
  }

  return (
    <>
      <Field label="Class Name" className="mb-3">
        <input className="input" placeholder="Morning Powerlifting" value={form.name} onChange={e => set('name', e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Trainer">
          <select className="select" value={form.trainerId} onChange={e => set('trainerId', e.target.value)}>
            <option value="">Select trainer</option>
            {trainers.map(t => <option key={t.id} value={t.id}>{t.user?.name}</option>)}
          </select>
        </Field>
        <Field label="Batch">
          <select className="select" value={form.batch} onChange={e => set('batch', e.target.value)}>
            {['Morning','Afternoon','Evening','Night'].map(b => <option key={b}>{b}</option>)}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-3">
        <Field label="Start Time">
          <input className="input" type="time" value={form.startTime} onChange={e => set('startTime', e.target.value)} />
        </Field>
        <Field label="End Time">
          <input className="input" type="time" value={form.endTime} onChange={e => set('endTime', e.target.value)} />
        </Field>
        <Field label="Capacity">
          <input className="input" type="number" min="1" max="100" value={form.capacity} onChange={e => set('capacity', e.target.value)} />
        </Field>
      </div>
      <Field label="Color" className="mb-3">
        <div className="flex gap-2 mt-1">
          {Object.entries(COLORS).map(([name, hex]) => (
            <button key={name} onClick={() => set('color', name)}
              className={`w-7 h-7 rounded-lg border-2 transition-all ${form.color === name ? 'border-white scale-110' : 'border-transparent'}`}
              style={{ background: hex }} />
          ))}
        </div>
      </Field>
      <Field label="Days" className="mb-4">
        <div className="flex gap-2 mt-1 flex-wrap">
          {DAYS.map((d, i) => (
            <button key={d} onClick={() => toggleDay(i)}
              className={`w-10 h-10 rounded-lg text-xs font-bold border transition-all ${form.daysOfWeek.includes(i) ? 'bg-accent text-white border-accent' : 'bg-bg-3 text-white/30 border-white/10 hover:border-white/20'}`}>
              {d}
            </button>
          ))}
        </div>
      </Field>
      <div className="flex gap-3">
        <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 disabled:opacity-60">
          {loading ? 'Saving...' : isEdit ? 'Update' : 'Add Class'}
        </button>
      </div>
    </>
  )
}

export default function Schedule() {
  const { user } = useAuth()
  const [classes, setClasses] = useState([])
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editClass, setEditClass] = useState(null)
  const isAdmin = user?.role === 'ADMIN'

  const fetchClasses = async () => {
    setLoading(true)
    try {
      const [cRes, tRes] = await Promise.all([api.get('/classes'), api.get('/trainers')])
      setClasses(cRes.data)
      setTrainers(tRes.data)
    } catch { } finally { setLoading(false) }
  }

  useEffect(() => { fetchClasses() }, [])

  const handleDelete = async (cls) => {
    if (!confirm(`Deactivate "${cls.name}"?`)) return
    try { await api.delete(`/classes/${cls.id}`); toast.success('Class deactivated'); fetchClasses() }
    catch { toast.error('Failed') }
  }

  // Group classes by batch
  const batches = [...new Set(classes.map(c => c.batch))]

  return (
    <div className="page-enter">
      <PageHeader
        title="SCHEDULE"
        subtitle="Manage class schedules and trainer assignments"
        action={isAdmin && (
          <button onClick={() => { setEditClass(null); setModalOpen(true) }} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Class
          </button>
        )}
      />

      {/* Today's schedule */}
      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <SectionCard title="📅 Today's Classes">
          {classes.length === 0 && !loading && <div className="text-white/20 text-sm text-center py-8">No classes scheduled</div>}
          <div className="space-y-3">
            {classes.filter(c => c.isActive).map(cls => (
              <div key={cls.id}
                className="flex items-center gap-4 p-3 rounded-xl border transition-all"
                style={{ background: colorBg(cls.color), borderColor: colorBorder(cls.color) }}>
                <div className="w-1 self-stretch rounded-full" style={{ background: COLORS[cls.color] || COLORS.orange }} />
                <div className="flex-1">
                  <div className="font-semibold text-sm">{cls.name}</div>
                  <div className="text-xs text-white/40 mt-0.5">
                    {cls.trainer?.user?.name} · {cls.startTime}–{cls.endTime}
                  </div>
                  <div className="text-xs text-white/30 mt-0.5">
                    {cls.daysOfWeek.map(d => DAYS[d]).join(', ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-white/60">{cls._count?.attendance || 0}</div>
                  <div className="text-[10px] text-white/20">sessions</div>
                </div>
                {isAdmin && (
                  <div className="flex gap-1">
                    <button onClick={() => { setEditClass(cls); setModalOpen(true) }}
                      className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-all">
                      <Edit2 size={12} />
                    </button>
                    <button onClick={() => handleDelete(cls)}
                      className="w-7 h-7 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center text-red-400 transition-all">
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Weekly grid */}
        <SectionCard title="🗓️ Weekly Overview">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {DAYS.map(d => (
              <div key={d} className="text-center text-[10px] text-white/20 font-bold py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DAYS.map((_, dayIdx) => (
              <div key={dayIdx} className="space-y-1">
                {classes.filter(c => c.isActive && c.daysOfWeek.includes(dayIdx)).map(cls => (
                  <div key={cls.id} className="rounded p-1 text-center"
                    style={{ background: colorBg(cls.color), borderLeft: `2px solid ${COLORS[cls.color]}` }}>
                    <div className="text-[9px] font-bold leading-tight" style={{ color: COLORS[cls.color] }}>
                      {cls.startTime}
                    </div>
                    <div className="text-[8px] text-white/40 truncate">{cls.name.split(' ')[0]}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* All classes table */}
      <SectionCard title="All Classes">
        <DataTable
          loading={loading}
          data={classes}
          columns={[
            { key: 'name', label: 'Class', render: c => (
              <div className="flex items-center gap-3">
                <div className="w-3 h-8 rounded" style={{ background: COLORS[c.color] || COLORS.orange }} />
                <div>
                  <div className="font-medium text-sm">{c.name}</div>
                  <div className="text-xs text-white/30">{c.batch}</div>
                </div>
              </div>
            )},
            { key: 'trainer', label: 'Trainer', render: c => <span className="text-sm text-white/60">{c.trainer?.user?.name}</span> },
            { key: 'time', label: 'Time', render: c => <span className="font-mono text-xs text-white/50">{c.startTime}–{c.endTime}</span> },
            { key: 'days', label: 'Days', render: c => <span className="text-xs text-white/50">{c.daysOfWeek.map(d=>DAYS[d]).join(', ')}</span> },
            { key: 'cap', label: 'Capacity', render: c => <span className="text-sm">{c.capacity}</span> },
            { key: 'status', label: 'Status', render: c => <StatusBadge status={c.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
            { key: 'actions', label: 'Actions', render: c => isAdmin && (
              <div className="flex gap-1.5">
                <button onClick={() => { setEditClass(c); setModalOpen(true) }} className="btn-sm bg-surface-2 border border-white/5 text-white/40 hover:text-white flex items-center gap-1"><Edit2 size={12} /></button>
                <button onClick={() => handleDelete(c)} className="btn-sm bg-red-500/10 text-red-400 border border-red-500/20"><Trash2 size={12} /></button>
              </div>
            )},
          ]}
        />
      </SectionCard>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editClass ? `✏️ Edit Class` : '🏋️ Add Class'} size="lg">
        <ClassForm initial={editClass} trainers={trainers} onSave={() => { setModalOpen(false); fetchClasses() }} onClose={() => setModalOpen(false)} />
      </Modal>
    </div>
  )
}
