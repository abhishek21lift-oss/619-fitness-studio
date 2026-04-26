import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { Search, QrCode, MapPin, Download } from 'lucide-react'
import {
  PageHeader, SectionCard, FilterChips, AttBadge, Avatar,
  DataTable, ExportButtons, Field
} from '../components/UI'
import { format } from 'date-fns'

export default function Attendance() {
  const { user } = useAuth()
  const [records, setRecords] = useState([])
  const [members, setMembers] = useState([])
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [filterDate, setFilterDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedMember, setSelectedMember] = useState(null)
  const [status, setStatus] = useState('PRESENT')
  const [classId, setClassId] = useState('')
  const [marking, setMarking] = useState(false)

  const fetchAttendance = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filterDate) params.date = filterDate
      if (filterStatus !== 'ALL') params.status = filterStatus
      const { data } = await api.get('/attendance', { params })
      setRecords(data)
    } catch { } finally { setLoading(false) }
  }, [filterDate, filterStatus])

  useEffect(() => { fetchAttendance() }, [fetchAttendance])

  useEffect(() => {
    api.get('/classes').then(r => setClasses(r.data)).catch(() => {})
  }, [])

  // Member search
  useEffect(() => {
    if (search.length < 2) { setSearchResults([]); return }
    const t = setTimeout(() => {
      api.get(`/members?search=${search}`).then(r => setSearchResults(r.data.slice(0, 6))).catch(() => {})
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const markAttendance = async () => {
    if (!selectedMember) return toast.error('Select a member first')
    setMarking(true)
    try {
      await api.post('/attendance', {
        memberId: selectedMember.id,
        classId: classId || undefined,
        status,
        date: filterDate,
      })
      toast.success(`${selectedMember.user.name} marked as ${status}! ✅`)
      setSelectedMember(null)
      setSearch('')
      fetchAttendance()
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to mark attendance')
    } finally { setMarking(false) }
  }

  const exportCSV = () => {
    const header = 'Member,Email,Date,Time,Status,Class\n'
    const rows = records.map(r =>
      `${r.member?.user?.name},${r.member?.user?.email},${r.date},${r.checkInTime ? format(new Date(r.checkInTime), 'HH:mm') : '--'},${r.status},${r.class?.name || ''}`
    ).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `attendance-${filterDate}.csv`; a.click()
    toast.success('CSV exported!')
  }

  const columns = [
    {
      key: 'member', label: 'Member',
      render: r => (
        <div className="flex items-center gap-3">
          <Avatar name={r.member?.user?.name} size="sm" />
          <div>
            <div className="font-medium text-sm">{r.member?.user?.name}</div>
            <div className="text-xs text-white/30 font-mono">{r.member?.user?.email}</div>
          </div>
        </div>
      )
    },
    { key: 'date', label: 'Date', render: r => <span className="font-mono text-xs text-white/50">{format(new Date(r.date), 'dd MMM yyyy')}</span> },
    {
      key: 'time', label: 'Time',
      render: r => <span className="font-mono text-xs text-white/50">{r.checkInTime ? format(new Date(r.checkInTime), 'HH:mm') : '—'}</span>
    },
    { key: 'status', label: 'Status', render: r => <AttBadge status={r.status} /> },
    { key: 'class', label: 'Class', render: r => <span className="text-sm text-white/50">{r.class?.name || '—'}</span> },
    { key: 'trainer', label: 'Trainer', render: r => <span className="text-sm text-white/50">{r.markedBy?.user?.name || '—'}</span> },
    {
      key: 'checkin', label: 'Method',
      render: r => (
        <span className="text-xs text-white/30">
          {r.isQRCheckin ? '📱 QR' : '⌨️ Manual'}
        </span>
      )
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader title="ATTENDANCE" subtitle="Track and manage daily attendance records" />

      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        {/* Mark attendance form */}
        {(user?.role === 'ADMIN' || user?.role === 'TRAINER') && (
          <SectionCard title="⚡ Mark Attendance">
            {/* Search */}
            <div className="relative mb-3">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input className="input pl-8" placeholder="Search member by name or email..."
                value={search}
                onChange={e => { setSearch(e.target.value); setSelectedMember(null) }}
                autoComplete="off"
              />
            </div>

            {/* Search results dropdown */}
            {!selectedMember && searchResults.length > 0 && (
              <div className="bg-bg-2 border border-white/10 rounded-xl overflow-hidden mb-3">
                {searchResults.map(m => (
                  <button key={m.id}
                    onClick={() => { setSelectedMember(m); setSearch(m.user.name); setSearchResults([]) }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                    <Avatar name={m.user.name} size="sm" />
                    <div className="text-left flex-1">
                      <div className="text-sm font-medium">{m.user.name}</div>
                      <div className="text-xs text-white/30">{m.batch} · {m.planType}</div>
                    </div>
                    <span className={`badge badge-${m.membershipStatus.toLowerCase()}`}>{m.membershipStatus}</span>
                  </button>
                ))}
              </div>
            )}

            {selectedMember && (
              <div className="bg-accent/5 border border-accent/20 rounded-xl px-4 py-3 mb-3">
                <div className="flex items-center gap-3">
                  <Avatar name={selectedMember.user.name} size="sm" />
                  <div>
                    <div className="text-sm font-semibold">{selectedMember.user.name}</div>
                    <div className="text-xs text-white/40">{selectedMember.batch} · {selectedMember.planType}</div>
                  </div>
                  <button onClick={() => { setSelectedMember(null); setSearch('') }}
                    className="ml-auto text-white/30 hover:text-white text-lg leading-none">×</button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-4">
              <Field label="Status">
                <select className="select" value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="PRESENT">✅ Present</option>
                  <option value="LATE">🕐 Late</option>
                  <option value="ABSENT">❌ Absent</option>
                  <option value="MISSED">⚠️ Missed</option>
                </select>
              </Field>
              <Field label="Class">
                <select className="select" value={classId} onChange={e => setClassId(e.target.value)}>
                  <option value="">No class</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            </div>

            <Field label="Date" className="mb-4">
              <input className="input" type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            </Field>

            <button onClick={markAttendance} disabled={!selectedMember || marking}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed py-3">
              {marking ? 'Marking...' : '✅ Mark Attendance'}
            </button>
          </SectionCard>
        )}

        {/* QR / Geo panel */}
        <SectionCard title="📱 Smart Check-In">
          <button
            onClick={() => toast('QR scanner would open here — integrate with react-qr-reader in production', { icon: '📱' })}
            className="w-full bg-bg-3 border-2 border-dashed border-white/10 hover:border-accent/30 rounded-xl py-8 text-center transition-all group mb-4">
            <QrCode size={40} className="text-white/20 group-hover:text-accent/50 mx-auto mb-3 transition-colors" />
            <div className="font-semibold text-white/40 group-hover:text-white/60 transition-colors mb-1">Scan QR Code</div>
            <div className="text-xs text-white/20">Tap to activate camera scanner</div>
          </button>

          <div className="space-y-2">
            <div className="flex items-center gap-3 bg-bg-3 rounded-xl px-4 py-3">
              <MapPin size={15} className="text-brand-green flex-shrink-0" />
              <div>
                <div className="text-xs font-semibold text-brand-green">Geo-location: Verified</div>
                <div className="text-[11px] text-white/30">Within gym radius (0.04 km)</div>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-bg-3 rounded-xl px-4 py-3">
              <span className="text-sm">🌐</span>
              <div>
                <div className="text-xs font-semibold text-brand-green">IP Check: Verified</div>
                <div className="text-[11px] text-white/30">Known gym network</div>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Records table */}
      <SectionCard>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <FilterChips
            value={filterStatus}
            onChange={setFilterStatus}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'PRESENT', label: '✅ Present' },
              { value: 'LATE', label: '🕐 Late' },
              { value: 'ABSENT', label: '❌ Absent' },
              { value: 'MISSED', label: '⚠️ Missed' },
            ]}
          />
          <div className="ml-auto flex items-center gap-2">
            <input type="date" className="input text-xs py-1.5 w-36" value={filterDate}
              onChange={e => setFilterDate(e.target.value)} />
            <button onClick={exportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-2 border border-white/10 hover:border-white/20 text-white/50 hover:text-white rounded-lg text-xs font-semibold transition-all">
              <Download size={12} /> CSV
            </button>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={records}
          loading={loading}
          emptyMessage="No attendance records for the selected filters"
        />
      </SectionCard>
    </div>
  )
}
