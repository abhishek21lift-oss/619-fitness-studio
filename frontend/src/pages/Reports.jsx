import { useEffect, useState } from 'react'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line, CartesianGrid } from 'recharts'
import { PageHeader, StatCard, SectionCard, ProgressBar, ExportButtons, DataTable } from '../components/UI'
import { format, subMonths } from 'date-fns'

const CT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-2 border border-white/10 rounded-lg px-3 py-2 text-xs">
      <div className="text-white/40 mb-0.5">{label}</div>
      {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</div>)}
    </div>
  )
}

export default function Reports() {
  const [report, setReport] = useState([])
  const [monthly, setMonthly] = useState([])
  const [loading, setLoading] = useState(true)
  const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), 'yyyy-MM-dd'))
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))

  useEffect(() => { fetchData() }, [startDate, endDate])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [rRes, mRes] = await Promise.all([
        api.get('/reports/attendance', { params: { startDate, endDate } }),
        api.get('/reports/monthly', { params: { year: new Date().getFullYear(), month: new Date().getMonth() + 1 } }),
      ])
      setReport(rRes.data)
      // Process monthly data into chart format
      const byDate = {}
      mRes.data.forEach(d => {
        const date = d.date?.split('T')[0]
        if (!byDate[date]) byDate[date] = { date, PRESENT: 0, ABSENT: 0, LATE: 0, MISSED: 0 }
        byDate[date][d.status] = d._count.status
      })
      setMonthly(Object.values(byDate).sort((a,b) => a.date.localeCompare(b.date)).map(d => ({ ...d, day: d.date?.split('-')[2] })))
    } catch (e) { toast.error('Failed to load report') }
    finally { setLoading(false) }
  }

  const exportCSV = () => {
    const header = 'Member,Email,Total,Present,Absent,Late,Missed,Attendance%\n'
    const rows = report.map(r => `${r.name},${r.email},${r.total},${r.present},${r.absent},${r.late},${r.missed},${r.pct}%`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `report-${startDate}-to-${endDate}.csv`; a.click()
    toast.success('Report exported!')
  }

  const totalPresent = report.reduce((s, r) => s + r.present, 0)
  const totalSessions = report.reduce((s, r) => s + r.total, 0)
  const avgPct = report.length ? Math.round(report.reduce((s, r) => s + r.pct, 0) / report.length) : 0
  const top = [...report].sort((a,b) => b.pct - a.pct).slice(0, 3)
  const lowAttendance = report.filter(r => r.pct < 60)

  return (
    <div className="page-enter">
      <PageHeader title="REPORTS & ANALYTICS" subtitle="Detailed attendance analytics and data exports" />

      {/* Date range filter */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-xs text-white/40 font-bold uppercase tracking-wider">From</label>
          <input type="date" className="input text-sm py-1.5 w-40" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-white/40 font-bold uppercase tracking-wider">To</label>
          <input type="date" className="input text-sm py-1.5 w-40" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
        <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-2 border border-white/10 hover:border-white/20 text-white/50 hover:text-white rounded-lg text-xs font-semibold transition-all ml-auto">
          📄 Export CSV
        </button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard icon="📊" label="Avg Attendance" value={`${avgPct}%`} color={avgPct >= 80 ? 'green' : avgPct >= 60 ? 'orange' : 'red'} />
        <StatCard icon="✅" label="Total Present" value={totalPresent} color="green" />
        <StatCard icon="📅" label="Total Sessions" value={totalSessions} color="blue" />
        <StatCard icon="⚠️" label="Low Attendance" value={lowAttendance.length} delta="Below 60%" deltaType={lowAttendance.length > 0 ? 'down' : ''} color="red" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        {/* Monthly trend chart */}
        <SectionCard title="📈 Daily Trend This Month">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.2)' }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip content={<CT />} />
              <Line type="monotone" dataKey="PRESENT" stroke="#00e676" strokeWidth={2} dot={false} name="Present" />
              <Line type="monotone" dataKey="ABSENT" stroke="#ff5252" strokeWidth={2} dot={false} name="Absent" />
              <Line type="monotone" dataKey="LATE" stroke="#ffd740" strokeWidth={2} dot={false} name="Late" />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-1 text-xs text-white/30">
            <span><span className="text-brand-green">—</span> Present</span>
            <span><span className="text-brand-red">—</span> Absent</span>
            <span><span className="text-brand-yellow">—</span> Late</span>
          </div>
        </SectionCard>

        {/* Top performers */}
        <SectionCard title="🏆 Top Performers">
          {top.map((m, i) => (
            <div key={m.id} className="flex items-center gap-3 py-3 border-b border-white/5 last:border-0">
              <div className="font-display text-2xl text-white/20 w-7">{i + 1}</div>
              <div className="flex-1">
                <div className="text-sm font-semibold">{m.name}</div>
                <div className="mt-1"><ProgressBar value={m.pct} /></div>
              </div>
              <div className="font-display text-2xl" style={{ color: m.pct >= 80 ? '#00e676' : m.pct >= 60 ? '#ffd740' : '#ff5252' }}>
                {m.pct}%
              </div>
            </div>
          ))}
          {top.length === 0 && <div className="text-white/20 text-sm text-center py-8">No data for this period</div>}
        </SectionCard>
      </div>

      {/* Low attendance alert */}
      {lowAttendance.length > 0 && (
        <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-4 mb-5">
          <div className="font-bold text-sm text-red-400 mb-3">⚠️ Members Below 60% Attendance</div>
          <div className="flex flex-wrap gap-2">
            {lowAttendance.map(m => (
              <div key={m.id} className="bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-1.5 flex items-center gap-2">
                <span className="text-sm font-medium">{m.name}</span>
                <span className="text-xs font-bold text-red-400">{m.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full report table */}
      <SectionCard title="📋 Full Member Report">
        <DataTable
          loading={loading}
          data={report}
          emptyMessage="No data for selected range"
          columns={[
            { key: 'name', label: 'Member', render: r => <span className="font-medium text-sm">{r.name}</span> },
            { key: 'total', label: 'Total', render: r => <span className="text-sm">{r.total}</span> },
            { key: 'present', label: 'Present', render: r => <span className="text-sm text-brand-green font-semibold">{r.present}</span> },
            { key: 'absent', label: 'Absent', render: r => <span className="text-sm text-brand-red">{r.absent}</span> },
            { key: 'late', label: 'Late', render: r => <span className="text-sm text-brand-yellow">{r.late}</span> },
            { key: 'missed', label: 'Missed', render: r => <span className="text-sm text-accent-2">{r.missed}</span> },
            { key: 'pct', label: 'Attendance %', render: r => <ProgressBar value={r.pct} /> },
          ]}
        />
      </SectionCard>
    </div>
  )
}
