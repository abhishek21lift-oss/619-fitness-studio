// Requests.jsx
import { useEffect, useState } from 'react'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { PageHeader, SectionCard, StatusBadge, DataTable, Modal, Field } from '../components/UI'
import { format } from 'date-fns'
import { CheckCircle, XCircle } from 'lucide-react'

function RequestCard({ title, items, onApprove, onReject, renderDetail }) {
  return (
    <SectionCard title={title}>
      {items.length === 0 && <div className="text-white/20 text-sm text-center py-8">No pending requests</div>}
      <div className="divide-y divide-white/5">
        {items.map((r, i) => (
          <div key={r.id || i} className="py-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-brand-yellow/10 rounded-xl flex items-center justify-center text-base flex-shrink-0">⏳</div>
              <div className="flex-1">
                <div className="font-semibold text-sm">{r.member?.user?.name || r.trainer?.user?.name}</div>
                <div className="text-xs text-white/40 mt-0.5">{renderDetail(r)}</div>
                <div className="text-xs text-white/30 mt-0.5 font-mono">
                  {format(new Date(r.startDate || r.createdAt), 'dd MMM')} – {r.endDate ? format(new Date(r.endDate), 'dd MMM yyyy') : ''}
                </div>
                {r.reason && <div className="text-xs text-white/40 mt-1 bg-bg-3 rounded-lg px-2 py-1">{r.reason}</div>}
                <div className="flex gap-2 mt-2">
                  <button onClick={() => onApprove(r.id)}
                    className="flex items-center gap-1 px-3 py-1 bg-brand-green/10 border border-brand-green/30 text-brand-green rounded-lg text-xs font-bold hover:bg-brand-green/20 transition-all">
                    <CheckCircle size={12} /> Approve
                  </button>
                  <button onClick={() => onReject(r.id)}
                    className="flex items-center gap-1 px-3 py-1 bg-brand-red/10 border border-brand-red/30 text-brand-red rounded-lg text-xs font-bold hover:bg-brand-red/20 transition-all">
                    <XCircle size={12} /> Reject
                  </button>
                </div>
              </div>
              <StatusBadge status={r.status} />
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}

export function Requests() {
  const { user } = useAuth()
  const [data, setData] = useState({ pauseRequests: [], leaveRequests: [], corrections: [] })
  const [loading, setLoading] = useState(true)
  const [pauseModal, setPauseModal] = useState(false)
  const [leaveModal, setLeaveModal] = useState(false)
  const [form, setForm] = useState({ startDate: '', endDate: '', reason: '', type: 'Annual' })
  const isAdmin = user?.role === 'ADMIN'

  const fetchRequests = async () => {
    setLoading(true)
    try {
      const { data: d } = await api.get('/requests')
      setData(d)
    } catch { } finally { setLoading(false) }
  }

  useEffect(() => { fetchRequests() }, [])

  const handleAction = async (type, id, action) => {
    try {
      await api.patch(`/requests/${type}/${id}`, { action })
      toast.success(`Request ${action.toLowerCase()}`)
      fetchRequests()
    } catch { toast.error('Action failed') }
  }

  const submitPause = async () => {
    if (!form.startDate || !form.endDate || !form.reason) return toast.error('All fields required')
    try {
      await api.post('/requests/pause', form)
      toast.success('Pause request submitted!')
      setPauseModal(false)
      setForm({ startDate: '', endDate: '', reason: '', type: 'Annual' })
      fetchRequests()
    } catch (e) { toast.error(e.response?.data?.error || 'Error') }
  }

  const submitLeave = async () => {
    if (!form.startDate || !form.endDate || !form.reason) return toast.error('All fields required')
    try {
      await api.post('/requests/leave', form)
      toast.success('Leave request submitted!')
      setLeaveModal(false)
      setForm({ startDate: '', endDate: '', reason: '', type: 'Annual' })
      fetchRequests()
    } catch (e) { toast.error(e.response?.data?.error || 'Error') }
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="REQUESTS"
        subtitle="Manage leave requests, membership pauses, and corrections"
        action={
          <div className="flex gap-2">
            {user?.role === 'MEMBER' && (
              <button onClick={() => setPauseModal(true)} className="btn-primary">⏸ Pause Membership</button>
            )}
            {user?.role === 'TRAINER' && (
              <button onClick={() => setLeaveModal(true)} className="btn-primary">🏖️ Request Leave</button>
            )}
          </div>
        }
      />

      {isAdmin ? (
        <>
          <div className="grid lg:grid-cols-2 gap-5 mb-5">
            <RequestCard
              title="⏸ Membership Pause Requests"
              items={data.pauseRequests}
              onApprove={(id) => handleAction('pause', id, 'APPROVED')}
              onReject={(id) => handleAction('pause', id, 'REJECTED')}
              renderDetail={r => `Pause request · ${r.member?.user?.name}`}
            />
            <RequestCard
              title="🏖️ Trainer Leave Requests"
              items={data.leaveRequests}
              onApprove={(id) => handleAction('leave', id, 'APPROVED')}
              onReject={(id) => handleAction('leave', id, 'REJECTED')}
              renderDetail={r => `${r.type} leave · ${r.trainer?.user?.name}`}
            />
          </div>

          <SectionCard title="✏️ Attendance Correction Requests">
            <DataTable
              loading={loading}
              data={data.corrections}
              emptyMessage="No correction requests"
              columns={[
                { key: 'member', label: 'Member', render: r => <span className="font-medium text-sm">{r.member?.user?.name}</span> },
                { key: 'date', label: 'Date', render: r => <span className="font-mono text-xs text-white/50">{r.createdAt ? format(new Date(r.createdAt), 'dd MMM yyyy') : '—'}</span> },
                { key: 'from', label: 'From', render: r => <span className={`badge badge-${r.originalStatus?.toLowerCase()}`}>{r.originalStatus}</span> },
                { key: 'to', label: 'To', render: r => <span className={`badge badge-${r.requestedStatus?.toLowerCase()}`}>{r.requestedStatus}</span> },
                { key: 'reason', label: 'Reason', render: r => <span className="text-xs text-white/40 max-w-xs truncate block">{r.reason}</span> },
                { key: 'status', label: 'Status', render: r => <StatusBadge status={r.status} /> },
                { key: 'actions', label: 'Actions', render: r => r.status === 'PENDING' && (
                  <div className="flex gap-1.5">
                    <button onClick={() => handleAction('correction', r.id, 'APPROVED')} className="btn-sm bg-brand-green/10 text-brand-green border border-brand-green/20 flex items-center gap-1"><CheckCircle size={11} /> Approve</button>
                    <button onClick={() => handleAction('correction', r.id, 'REJECTED')} className="btn-sm bg-brand-red/10 text-brand-red border border-brand-red/20 flex items-center gap-1"><XCircle size={11} /> Reject</button>
                  </div>
                )},
              ]}
            />
          </SectionCard>
        </>
      ) : (
        <SectionCard title="My Requests">
          <div className="text-white/40 text-sm text-center py-12">
            Use the buttons above to submit new requests. Your requests will appear here once submitted.
          </div>
        </SectionCard>
      )}

      {/* Pause modal */}
      <Modal open={pauseModal} onClose={() => setPauseModal(false)} title="⏸ Request Membership Pause">
        <Field label="Start Date" className="mb-3"><input className="input" type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></Field>
        <Field label="End Date" className="mb-3"><input className="input" type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
        <Field label="Reason" className="mb-4"><textarea className="input resize-none" rows={3} value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></Field>
        <div className="flex gap-3"><button onClick={() => setPauseModal(false)} className="btn-secondary flex-1">Cancel</button><button onClick={submitPause} className="btn-primary flex-1">Submit Request</button></div>
      </Modal>

      {/* Leave modal */}
      <Modal open={leaveModal} onClose={() => setLeaveModal(false)} title="🏖️ Request Leave">
        <Field label="Leave Type" className="mb-3"><select className="select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}><option>Annual</option><option>Medical</option><option>Emergency</option></select></Field>
        <Field label="Start Date" className="mb-3"><input className="input" type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></Field>
        <Field label="End Date" className="mb-3"><input className="input" type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
        <Field label="Reason" className="mb-4"><textarea className="input resize-none" rows={3} value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></Field>
        <div className="flex gap-3"><button onClick={() => setLeaveModal(false)} className="btn-secondary flex-1">Cancel</button><button onClick={submitLeave} className="btn-primary flex-1">Submit Request</button></div>
      </Modal>
    </div>
  )
}

export default Requests
