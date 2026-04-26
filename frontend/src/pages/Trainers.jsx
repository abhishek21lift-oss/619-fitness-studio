import { useEffect, useState } from 'react'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { Plus, Trash2, Edit2, Users, Eye } from 'lucide-react'
import {
  PageHeader, DataTable, Modal, Field, Avatar, StatusBadge, SectionCard, Empty
} from '../components/UI'

const COLORS = ['#ff4d00','#3d9eff','#00e676','#b388ff','#ffd740','#18ffff']

function TrainerForm({ initial, trainers, onSave, onClose }) {
  const isEdit = !!initial
  const [form, setForm] = useState({
    name: initial?.user?.name || '',
    email: initial?.user?.email || '',
    password: '',
    phone: initial?.user?.phone || '',
    specialization: initial?.specialization || '',
    experience: initial?.experience || '',
    bio: initial?.bio || '',
    certifications: (initial?.certifications || []).join(', '),
    isAvailable: initial?.isAvailable ?? true,
    isActive: initial?.user?.isActive ?? true,
  })
  const [loading, setLoading] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async () => {
    if (!form.name || !form.email) return toast.error('Name and email are required')
    if (!isEdit && !form.password) return toast.error('Password is required')
    setLoading(true)
    try {
      const payload = {
        ...form,
        certifications: form.certifications ? form.certifications.split(',').map(c => c.trim()).filter(Boolean) : [],
        experience: parseInt(form.experience) || 0,
      }
      if (isEdit) {
        await api.put(`/trainers/${initial.id}`, payload)
        toast.success('Trainer updated!')
      } else {
        await api.post('/trainers', payload)
        toast.success('Trainer added! 🎉')
      }
      onSave()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error saving trainer')
    } finally { setLoading(false) }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Full Name">
          <input className="input" placeholder="Rajat Katiyar" value={form.name} onChange={e => set('name', e.target.value)} />
        </Field>
        <Field label="Phone">
          <input className="input" placeholder="+91 98765 43210" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </Field>
      </div>
      <Field label="Email" className="mb-3">
        <input className="input" type="email" placeholder="trainer@619fitness.com" value={form.email}
          onChange={e => set('email', e.target.value)} disabled={isEdit} />
      </Field>
      {!isEdit && (
        <Field label="Password" className="mb-3">
          <input className="input" type="password" placeholder="Min 6 characters" value={form.password} onChange={e => set('password', e.target.value)} />
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <Field label="Specialization">
          <input className="input" placeholder="Strength & Conditioning" value={form.specialization} onChange={e => set('specialization', e.target.value)} />
        </Field>
        <Field label="Experience (years)">
          <input className="input" type="number" min="0" placeholder="3" value={form.experience} onChange={e => set('experience', e.target.value)} />
        </Field>
      </div>
      <Field label="Bio" className="mb-3">
        <textarea className="input resize-none" rows={2} placeholder="Short bio..." value={form.bio} onChange={e => set('bio', e.target.value)} />
      </Field>
      <Field label="Certifications (comma separated)" className="mb-4">
        <input className="input" placeholder="ACE, NSCA, NASM" value={form.certifications} onChange={e => set('certifications', e.target.value)} />
      </Field>
      <div className="flex items-center gap-4 mb-5">
        <label className="flex items-center gap-2 text-sm text-white/60 cursor-pointer">
          <input type="checkbox" checked={form.isAvailable} onChange={e => set('isAvailable', e.target.checked)}
            className="accent-accent w-4 h-4" />
          Available for sessions
        </label>
        {isEdit && (
          <label className="flex items-center gap-2 text-sm text-white/60 cursor-pointer">
            <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)}
              className="accent-accent w-4 h-4" />
            Account active
          </label>
        )}
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
        <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 disabled:opacity-60">
          {loading ? 'Saving...' : isEdit ? 'Update Trainer' : 'Add Trainer'}
        </button>
      </div>
    </>
  )
}

export default function Trainers() {
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editTrainer, setEditTrainer] = useState(null)
  const [viewTrainer, setViewTrainer] = useState(null)

  const fetchTrainers = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/trainers')
      setTrainers(data)
    } catch { toast.error('Failed to load trainers') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchTrainers() }, [])

  const handleDelete = async (trainer) => {
    if (!confirm(`Deactivate ${trainer.user.name}?`)) return
    try {
      await api.delete(`/trainers/${trainer.id}`)
      toast.success('Trainer deactivated')
      fetchTrainers()
    } catch { toast.error('Failed') }
  }

  const openAdd = () => { setEditTrainer(null); setModalOpen(true) }
  const openEdit = (t) => { setEditTrainer(t); setModalOpen(true) }

  const columns = [
    {
      key: 'name', label: 'Trainer',
      render: t => (
        <div className="flex items-center gap-3">
          <Avatar name={t.user.name} color={COLORS[trainers.indexOf(t) % COLORS.length]} />
          <div>
            <div className="font-medium text-sm">{t.user.name}</div>
            <div className="text-xs text-white/30 font-mono">{t.user.email}</div>
          </div>
        </div>
      )
    },
    { key: 'specialization', label: 'Specialization', render: t => <span className="text-white/60 text-sm">{t.specialization || '—'}</span> },
    { key: 'experience', label: 'Experience', render: t => <span className="text-sm">{t.experience}y</span> },
    { key: 'members', label: 'Members', render: t => (
      <div className="flex items-center gap-1.5 text-sm">
        <Users size={13} className="text-white/30" />
        {t._count?.assignedMembers || 0}
      </div>
    )},
    { key: 'classes', label: 'Classes', render: t => <span className="text-sm">{t._count?.classes || 0}</span> },
    { key: 'status', label: 'Status', render: t => (
      <div className="flex items-center gap-2">
        <StatusBadge status={t.user.isActive ? 'ACTIVE' : 'INACTIVE'} />
        {t.isAvailable && <span className="badge badge-active text-[10px]">Available</span>}
      </div>
    )},
    { key: 'actions', label: 'Actions', render: t => (
      <div className="flex items-center gap-2">
        <button onClick={e => { e.stopPropagation(); setViewTrainer(t) }}
          className="btn-sm bg-surface-2 hover:bg-white/10 text-white/40 hover:text-white border border-white/5 flex items-center gap-1">
          <Eye size={12} /> View
        </button>
        <button onClick={e => { e.stopPropagation(); openEdit(t) }}
          className="btn-sm bg-surface-2 hover:bg-white/10 text-white/40 hover:text-white border border-white/5 flex items-center gap-1">
          <Edit2 size={12} /> Edit
        </button>
        <button onClick={e => { e.stopPropagation(); handleDelete(t) }}
          className="btn-sm bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 flex items-center gap-1">
          <Trash2 size={12} />
        </button>
      </div>
    )},
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="TRAINERS"
        subtitle="Manage gym trainers and their assignments"
        action={
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Trainer
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div className="card-sm text-center">
          <div className="font-display text-3xl text-brand-blue mb-1">{trainers.length}</div>
          <div className="text-xs text-white/30 uppercase tracking-wider">Total Trainers</div>
        </div>
        <div className="card-sm text-center">
          <div className="font-display text-3xl text-brand-green mb-1">{trainers.filter(t => t.user.isActive).length}</div>
          <div className="text-xs text-white/30 uppercase tracking-wider">Active</div>
        </div>
        <div className="card-sm text-center">
          <div className="font-display text-3xl text-accent-2 mb-1">{trainers.reduce((s, t) => s + (t._count?.assignedMembers || 0), 0)}</div>
          <div className="text-xs text-white/30 uppercase tracking-wider">Total Members Assigned</div>
        </div>
      </div>

      <SectionCard>
        <DataTable columns={columns} data={trainers} loading={loading} emptyMessage="No trainers found" />
      </SectionCard>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTrainer ? `✏️ Edit Trainer — ${editTrainer.user.name}` : '💪 Add New Trainer'}
        size="lg"
      >
        <TrainerForm
          initial={editTrainer}
          onSave={() => { setModalOpen(false); fetchTrainers() }}
          onClose={() => setModalOpen(false)}
        />
      </Modal>

      {/* View Trainer Modal */}
      {viewTrainer && (
        <Modal open={!!viewTrainer} onClose={() => setViewTrainer(null)} title="Trainer Profile" size="lg">
          <div className="flex gap-4 mb-5 pb-5 border-b border-white/5">
            <Avatar name={viewTrainer.user.name} size="xl" color={COLORS[trainers.indexOf(viewTrainer) % COLORS.length]} />
            <div>
              <div className="text-xl font-bold mb-1">{viewTrainer.user.name}</div>
              <div className="text-white/40 text-sm mb-1">{viewTrainer.user.email}</div>
              {viewTrainer.user.phone && <div className="text-white/30 text-sm">{viewTrainer.user.phone}</div>}
              <div className="flex gap-2 mt-2 flex-wrap">
                <StatusBadge status={viewTrainer.user.isActive ? 'ACTIVE' : 'INACTIVE'} />
                {viewTrainer.isAvailable && <span className="badge badge-active">Available</span>}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="card-sm text-center">
              <div className="font-display text-2xl text-brand-blue mb-1">{viewTrainer._count?.assignedMembers || 0}</div>
              <div className="text-xs text-white/30">Members</div>
            </div>
            <div className="card-sm text-center">
              <div className="font-display text-2xl text-brand-green mb-1">{viewTrainer._count?.classes || 0}</div>
              <div className="text-xs text-white/30">Classes</div>
            </div>
            <div className="card-sm text-center">
              <div className="font-display text-2xl text-accent-2 mb-1">{viewTrainer.experience}y</div>
              <div className="text-xs text-white/30">Experience</div>
            </div>
          </div>
          {viewTrainer.specialization && <div className="mb-3"><span className="text-xs text-white/30">Specialization: </span><span className="text-sm">{viewTrainer.specialization}</span></div>}
          {viewTrainer.bio && <div className="mb-3 text-sm text-white/50 bg-bg-3 rounded-xl p-3">{viewTrainer.bio}</div>}
          {viewTrainer.certifications?.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {viewTrainer.certifications.map(c => (
                <span key={c} className="bg-brand-blue/10 text-brand-blue border border-brand-blue/20 text-xs px-2 py-0.5 rounded-full">{c}</span>
              ))}
            </div>
          )}
          <div className="flex gap-3 mt-5">
            <button onClick={() => { setViewTrainer(null); openEdit(viewTrainer) }} className="btn-secondary flex-1">Edit</button>
            <button onClick={() => setViewTrainer(null)} className="btn-primary flex-1">Close</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
