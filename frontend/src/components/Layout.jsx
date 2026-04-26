import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  LayoutDashboard, Users, UserCheck, Calendar, BarChart3,
  ClipboardList, Settings, LogOut, Bell, Plus, Menu, X,
  Dumbbell, ChevronRight, Shield, UserCog
} from 'lucide-react'
import NotificationPanel from './NotificationPanel'
import QuickCheckinModal from './QuickCheckinModal'

const navConfig = {
  ADMIN: [
    { section: 'MAIN', items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
      { to: '/attendance', icon: UserCheck, label: 'Attendance' },
      { to: '/members', icon: Users, label: 'Members' },
      { to: '/trainers', icon: Dumbbell, label: 'Trainers' },
    ]},
    { section: 'MANAGE', items: [
      { to: '/schedule', icon: Calendar, label: 'Schedule' },
      { to: '/reports', icon: BarChart3, label: 'Reports & Analytics' },
      { to: '/requests', icon: ClipboardList, label: 'Requests', badge: true },
    ]},
    { section: 'SYSTEM', items: [
      { to: '/settings', icon: Settings, label: 'Settings' },
    ]},
  ],
  TRAINER: [
    { section: 'MAIN', items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
      { to: '/attendance', icon: UserCheck, label: 'Mark Attendance' },
      { to: '/members', icon: Users, label: 'My Members' },
    ]},
    { section: 'MANAGE', items: [
      { to: '/schedule', icon: Calendar, label: 'My Schedule' },
      { to: '/reports', icon: BarChart3, label: 'Reports' },
      { to: '/requests', icon: ClipboardList, label: 'Leave Request' },
    ]},
  ],
  MEMBER: [
    { section: 'MAIN', items: [
      { to: '/', icon: LayoutDashboard, label: 'My Dashboard', exact: true },
      { to: '/attendance', icon: UserCheck, label: 'My Attendance' },
    ]},
    { section: 'ACCOUNT', items: [
      { to: '/requests', icon: ClipboardList, label: 'Requests' },
      { to: '/settings', icon: Settings, label: 'My Profile' },
    ]},
  ],
}

const roleColors = { ADMIN: '#ff4d00', TRAINER: '#3d9eff', MEMBER: '#b388ff' }
const roleLabels = { ADMIN: 'Administrator', TRAINER: 'Trainer', MEMBER: 'Member' }

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [checkinOpen, setCheckinOpen] = useState(false)

  const nav = navConfig[user?.role] || navConfig.ADMIN
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 bottom-0 w-60 bg-bg-2 border-r border-white/5 z-50
        flex flex-col transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="p-5 border-b border-white/5">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-display text-2xl tracking-widest text-accent">619 FITNESS</div>
              <div className="text-white/30 text-[10px] tracking-[3px] uppercase">Attendance System</div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/40 hover:text-white">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* User pill */}
        <div className="mx-3 my-3 p-3 bg-bg-3 rounded-xl border border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
              style={{ background: `${roleColors[user?.role]}22`, color: roleColors[user?.role] }}>
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full inline-block"
                  style={{ background: roleColors[user?.role] }} />
                <span className="text-white/40">{roleLabels[user?.role]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3">
          {nav.map(section => (
            <div key={section.section} className="mb-4">
              <div className="text-[10px] font-bold text-white/20 uppercase tracking-[1.5px] px-2 mb-1.5">
                {section.section}
              </div>
              {section.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `nav-item mb-0.5 ${isActive ? 'active' : ''}`
                  }
                >
                  <item.icon size={16} className="flex-shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="bg-accent text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      !
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-white/5">
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-all text-sm font-medium">
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 lg:ml-60 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-14 bg-bg/90 backdrop-blur-xl border-b border-white/5 flex items-center gap-3 px-4">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-white/40 hover:text-white">
            <Menu size={20} />
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            {(user?.role === 'ADMIN' || user?.role === 'TRAINER') && (
              <button onClick={() => setCheckinOpen(true)}
                className="flex items-center gap-1.5 bg-accent/10 hover:bg-accent text-accent hover:text-white border border-accent/30 rounded-lg px-3 py-1.5 text-xs font-bold transition-all">
                <Plus size={13} />
                Check-In
              </button>
            )}

            <button onClick={() => setNotifOpen(true)}
              className="relative w-9 h-9 bg-surface hover:bg-surface-2 border border-white/5 rounded-lg flex items-center justify-center transition-all text-white/50 hover:text-white">
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-accent rounded-full" />
            </button>

            <div className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold cursor-pointer"
              style={{ background: `${roleColors[user?.role]}22`, color: roleColors[user?.role] }}
              onClick={() => navigate('/settings')}>
              {initials}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-5 page-enter">
          <Outlet />
        </main>
      </div>

      {/* Panels */}
      <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
      {checkinOpen && <QuickCheckinModal onClose={() => setCheckinOpen(false)} />}
    </div>
  )
}
