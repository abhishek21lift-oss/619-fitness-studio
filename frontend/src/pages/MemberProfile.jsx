// MemberProfile.jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { ArrowLeft } from 'lucide-react'
import { StatCard, SectionCard, AttBadge, ProgressBar, Loader, Avatar, StatusBadge } from '../components/UI'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay } from 'date-fns'

export default function MemberProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [member, setMember] = useState(null)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get(`/members/${id}`),
      api.get(`/attendance/summary/${id}`),
    ]).then(([mRes, sRes]) => {
      setMember(mRes.data)
      setSummary(sRes.data)
    }).catch(() => toast.error('Failed to load profile'))
    .finally(() => setLoading(false))
  }, [id])

  if (loading) return <Loader />
  if (!member) return <div className="text-white/40 p-8">Member not found</div>

  const today = new Date()
  const monthDays = eachDayOfInterval({ start: startOfMonth(today), end: endOfMonth(today) })
  const attByDate = {}
  member.attendance?.forEach(a => { attByDate[a.date?.split('T')[0]] = a.status })

  const calDays = monthDays.map(d => {
    const key = format(d, 'yyyy-MM-dd')
    const st = attByDate[key]
    const isToday = format(d, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')
    return { d, st, isToday, key }
  })

  const statusColor = { PRESENT: 'bg-brand-green/15 text-brand-green border-brand-green/30', ABSENT: 'bg-brand-red/15 text-brand-red border-brand-red/30', LATE: 'bg-brand-yellow/15 text-brand-yellow border-brand-yellow/30', MISSED: 'bg-accent/15 text-accent-2 border-accent/30' }

  return (
    <div className="page-enter">
      <button onClick={() => navigate('/members')} className="flex items-center gap-2 text-white/40 hover:text-white mb-5 text-sm transition-colors">
        <ArrowLeft size={16} /> Back to Members
      </button>

      {/* Profile header */}
      <div className="card mb-5">
        <div className="flex gap-5 items-start">
          <Avatar name={member.user.name} size="xl" />
          <div className="flex-1">
            <h1 className="text-2xl font-bold mb-1">{member.user.name}</h1>
            <div className="flex gap-2 mb-3 flex-wrap">
              <StatusBadge status={member.membershipStatus} />
              <span className="badge badge-member">Member</span>
              <span className="badge bg-surface-2 text-white/40">{member.planType}</span>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-white/40">
              <span>📧 {member.user.email}</span>
              {member.user.phone && <span>📱 {member.user.phone}</span>}
              {member.trainer && <span>💪 {member.trainer.user?.name}</span>}
              <span>🕐 {member.batch}</span>
              <span>📅 Expires {format(new Date(member.planEndDate), 'dd MMM yyyy')}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => toast('Edit member coming soon')} className="btn-secondary text-xs">✏️ Edit</button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard icon="📊" label="Attendance Rate" value={`${summary?.percentage || 0}%`} color={summary?.percentage >= 80 ? 'green' : summary?.percentage >= 60 ? 'orange' : 'red'} />
        <StatCard icon="✅" label="Present" value={summary?.PRESENT || 0} color="green" />
        <StatCard icon="❌" label="Absent" value={summary?.ABSENT || 0} color="red" />
        <StatCard icon="📅" label="Total Sessions" value={summary?.total || 0} color="blue" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Attendance Calendar */}
        <SectionCard title={`📅 ${format(today, 'MMMM yyyy')} Attendance`}>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
              <div key={d} className="text-center text-[10px] text-white/20 font-bold py-1">{d}</div>
            ))}
          </div>
          {/* Empty cells for first week */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: getDay(startOfMonth(today)) }).map((_, i) => <div key={i} />)}
            {calDays.map(({ d, st, isToday, key }) => (
              <div key={key}
                className={`aspect-square rounded-lg flex items-center justify-center text-[11px] font-semibold border transition-all cursor-default
                  ${isToday ? 'border-accent' : 'border-transparent'}
                  ${st ? statusColor[st] : 'bg-bg-3 text-white/20'}
                `}
                title={st || 'No record'}>
                {format(d, 'd')}
              </div>
            ))}
          </div>
          <div className="flex gap-4 mt-3 text-xs text-white/30">
            <span><span className="text-brand-green">●</span> Present</span>
            <span><span className="text-brand-red">●</span> Absent</span>
            <span><span className="text-brand-yellow">●</span> Late</span>
            <span><span className="text-accent-2">●</span> Missed</span>
          </div>
        </SectionCard>

        {/* Recent records */}
        <SectionCard title="📋 Recent Records">
          <div className="divide-y divide-white/5">
            {member.attendance?.slice(0, 10).map((a, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5">
                <span className="font-mono text-xs text-white/30 w-24 flex-shrink-0">
                  {format(new Date(a.date), 'dd MMM yyyy')}
                </span>
                <div className="flex-1" />
                <AttBadge status={a.status} />
              </div>
            ))}
            {!member.attendance?.length && <div className="text-white/20 text-sm text-center py-8">No records yet</div>}
          </div>
        </SectionCard>
      </div>

      {/* Health info */}
      {(member.weight || member.height || member.healthNotes) && (
        <div className="card mt-5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/30 mb-4">Health Info</h3>
          <div className="grid grid-cols-3 gap-4">
            {member.weight && <div><div className="text-2xl font-display text-accent-2">{member.weight}kg</div><div className="text-xs text-white/30">Weight</div></div>}
            {member.height && <div><div className="text-2xl font-display text-brand-blue">{member.height}cm</div><div className="text-xs text-white/30">Height</div></div>}
            {member.emergencyContact && <div><div className="text-sm font-semibold">{member.emergencyContact}</div><div className="text-xs text-white/30">Emergency Contact</div></div>}
          </div>
          {member.healthNotes && <div className="mt-3 text-sm text-white/40 bg-bg-3 rounded-xl p-3">{member.healthNotes}</div>}
        </div>
      )}
    </div>
  )
}
