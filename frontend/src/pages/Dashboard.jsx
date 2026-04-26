import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import api from '../utils/api'
import { StatCard, SectionCard, ProgressBar, AttBadge, Avatar, Loader } from '../components/UI'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { format, subDays } from 'date-fns'
import { useNavigate } from 'react-router-dom'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-2 border border-white/10 rounded-lg px-3 py-2 text-xs">
      <div className="text-white/50 mb-0.5">{label}</div>
      <div className="text-accent font-bold">{payload[0]?.value} check-ins</div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader />

  // Admin dashboard
  if (user?.role === 'ADMIN') {
    const weeklyChart = data?.weeklyData?.map(d => ({
      day: format(new Date(d.date), 'EEE'),
      count: d.count,
    })) || []

    return (
      <div className="page-enter">
        <div className="mb-6">
          <h1 className="section-title">OVERVIEW</h1>
          <p className="text-white/30 text-sm">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard icon="👥" label="Total Members" value={data?.totalMembers || 0} delta={`${data?.activeMembers || 0} active`} deltaType="up" color="blue" />
          <StatCard icon="✅" label="Today's Check-Ins" value={data?.todayCheckins || 0} delta="Live count" deltaType="up" color="green" />
          <StatCard icon="⚠️" label="Expiring Soon" value={data?.expiringCount || 0} delta="Within 7 days" deltaType="down" color="orange" />
          <StatCard icon="📋" label="Pending Requests" value={data?.pendingRequests || 0} delta="Needs action" deltaType={data?.pendingRequests > 0 ? "down" : ""} color="purple" />
        </div>

        <div className="grid lg:grid-cols-2 gap-5 mb-5">
          {/* Weekly chart */}
          <SectionCard title="📊 Weekly Attendance" action={
            <button onClick={() => navigate('/reports')} className="text-accent text-xs font-semibold hover:underline">Full Report →</button>
          }>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={weeklyChart} barSize={28}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.3)' }} />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {weeklyChart.map((entry, i) => (
                    <Cell key={i} fill={entry.count >= 8 ? '#00e676' : entry.count >= 5 ? '#ffd740' : '#ff5252'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="flex gap-4 mt-2 text-xs text-white/30">
              <span><span style={{color:'#00e676'}}>●</span> High (≥8)</span>
              <span><span style={{color:'#ffd740'}}>●</span> Mid (5–7)</span>
              <span><span style={{color:'#ff5252'}}>●</span> Low (&lt;5)</span>
            </div>
          </SectionCard>

          {/* Live feed */}
          <SectionCard title="🔴 Live Check-Ins" action={<span className="text-[10px] text-white/20 font-mono">TODAY</span>}>
            {data?.recentActivity?.length === 0 && (
              <div className="text-white/20 text-sm text-center py-6">No check-ins yet today</div>
            )}
            <div className="space-y-0 divide-y divide-white/5">
              {(data?.recentActivity || []).slice(0, 7).map((a, i) => (
                <div key={i} className="flex items-center gap-3 py-2.5">
                  <div className="font-mono text-[10px] text-white/20 w-11 flex-shrink-0">
                    {a.checkInTime ? format(new Date(a.checkInTime), 'HH:mm') : '--:--'}
                  </div>
                  <Avatar name={a.member?.user?.name} size="sm" />
                  <div className="flex-1 text-sm font-medium truncate">{a.member?.user?.name}</div>
                  <AttBadge status={a.status} />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: '👤', label: 'Add Member', onClick: () => navigate('/members') },
            { icon: '💪', label: 'Add Trainer', onClick: () => navigate('/trainers') },
            { icon: '✅', label: 'Attendance', onClick: () => navigate('/attendance') },
            { icon: '📈', label: 'Reports', onClick: () => navigate('/reports') },
          ].map(a => (
            <button key={a.label} onClick={a.onClick}
              className="card flex flex-col items-center gap-2 py-5 hover:border-white/15 hover:-translate-y-0.5 transition-all cursor-pointer">
              <span className="text-2xl">{a.icon}</span>
              <span className="text-xs font-semibold text-white/50">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // Trainer dashboard
  if (user?.role === 'TRAINER') {
    return (
      <div className="page-enter">
        <div className="mb-6">
          <h1 className="section-title">MY DASHBOARD</h1>
          <p className="text-white/30 text-sm">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
        </div>
        <div className="grid grid-cols-3 gap-4 mb-6">
          <StatCard icon="👥" label="My Members" value={data?.myMembers || 0} color="blue" />
          <StatCard icon="🗓️" label="Active Classes" value={data?.todayClasses || 0} color="green" />
          <StatCard icon="✅" label="Marked Today" value={data?.todayAttendance || 0} color="orange" />
        </div>
        <div className="grid lg:grid-cols-2 gap-5">
          <SectionCard title="Quick Actions">
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: '✅', label: 'Mark Attendance', to: '/attendance' },
                { icon: '👥', label: 'My Members', to: '/members' },
                { icon: '🗓️', label: 'Schedule', to: '/schedule' },
                { icon: '📈', label: 'Reports', to: '/reports' },
              ].map(a => (
                <button key={a.label} onClick={() => navigate(a.to)}
                  className="card-sm flex flex-col items-center gap-2 py-4 hover:border-white/15 transition-all">
                  <span className="text-xl">{a.icon}</span>
                  <span className="text-xs text-white/40 font-medium">{a.label}</span>
                </button>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    )
  }

  // Member dashboard
  const pct = data?.pct || 0
  return (
    <div className="page-enter">
      <div className="mb-6">
        <h1 className="section-title">MY DASHBOARD</h1>
        <p className="text-white/30 text-sm">Welcome back, {user?.name?.split(' ')[0]}!</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="📊" label="Attendance Rate" value={`${pct}%`} color={pct >= 80 ? 'green' : pct >= 60 ? 'orange' : 'red'} />
        <StatCard icon="✅" label="Total Present" value={data?.present || 0} color="green" />
        <StatCard icon="📅" label="Total Sessions" value={data?.total || 0} color="blue" />
        <StatCard icon="🔥" label="This Month" value={data?.recentAttendance?.filter(a => a.status === 'PRESENT').length || 0} color="purple" />
      </div>
      <SectionCard title="Recent Attendance">
        <div className="divide-y divide-white/5">
          {(data?.recentAttendance || []).slice(0, 8).map((a, i) => (
            <div key={i} className="flex items-center gap-3 py-3">
              <span className="font-mono text-[11px] text-white/30 w-24 flex-shrink-0">
                {format(new Date(a.date), 'dd MMM yyyy')}
              </span>
              <div className="flex-1" />
              <AttBadge status={a.status} />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}
