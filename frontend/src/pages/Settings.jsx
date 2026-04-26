import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { PageHeader, SectionCard, Field } from '../components/UI'
import { Shield, Bell, Link, User } from 'lucide-react'

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between cursor-pointer py-2">
      <span className="text-sm text-white/60">{label}</span>
      <div className={`relative w-9 h-5 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-surface-2'}`} onClick={() => onChange(!checked)}>
        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </div>
    </label>
  )
}

export default function Settings() {
  const { user, refreshUser } = useAuth()
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' })
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [notifs, setNotifs] = useState({ missed: true, expiry: true, lowAttendance: true, sms: false, email: true })
  const [security, setSecurity] = useState({ geoLocation: true, ipCheck: true, faceRecog: false, auditLog: true })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPw, setSavingPw] = useState(false)

  const saveProfile = async () => {
    setSavingProfile(true)
    try {
      await api.put('/users/profile', profile)
      await refreshUser()
      toast.success('Profile updated!')
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    finally { setSavingProfile(false) }
  }

  const changePassword = async () => {
    if (!passwords.currentPassword || !passwords.newPassword) return toast.error('All fields required')
    if (passwords.newPassword !== passwords.confirm) return toast.error('Passwords do not match')
    if (passwords.newPassword.length < 6) return toast.error('Min 6 characters')
    setSavingPw(true)
    try {
      await api.post('/auth/change-password', { currentPassword: passwords.currentPassword, newPassword: passwords.newPassword })
      toast.success('Password changed!')
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    finally { setSavingPw(false) }
  }

  const roleColors = { ADMIN: '#ff4d00', TRAINER: '#3d9eff', MEMBER: '#b388ff' }
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="page-enter">
      <PageHeader title="SETTINGS" subtitle="Manage your profile and system configuration" />

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          {/* Profile */}
          <SectionCard title={<span className="flex items-center gap-2"><User size={14} /> Profile</span>}>
            <div className="flex items-center gap-4 mb-5 pb-5 border-b border-white/5">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold"
                style={{ background: `${roleColors[user?.role]}22`, color: roleColors[user?.role] }}>
                {initials}
              </div>
              <div>
                <div className="font-bold">{user?.name}</div>
                <div className="text-sm text-white/40">{user?.email}</div>
                <div className="text-xs text-white/30 mt-0.5">{user?.role}</div>
              </div>
            </div>
            <Field label="Display Name" className="mb-3">
              <input className="input" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
            </Field>
            <Field label="Phone Number" className="mb-4">
              <input className="input" value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
            </Field>
            <button onClick={saveProfile} disabled={savingProfile} className="btn-primary w-full disabled:opacity-60">
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </SectionCard>

          {/* Change password */}
          <SectionCard title={<span className="flex items-center gap-2"><Shield size={14} /> Change Password</span>}>
            <Field label="Current Password" className="mb-3">
              <input className="input" type="password" placeholder="••••••••" value={passwords.currentPassword} onChange={e => setPasswords(p => ({ ...p, currentPassword: e.target.value }))} />
            </Field>
            <Field label="New Password" className="mb-3">
              <input className="input" type="password" placeholder="Min 6 characters" value={passwords.newPassword} onChange={e => setPasswords(p => ({ ...p, newPassword: e.target.value }))} />
            </Field>
            <Field label="Confirm Password" className="mb-4">
              <input className="input" type="password" placeholder="Repeat new password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
            </Field>
            <button onClick={changePassword} disabled={savingPw} className="btn-primary w-full disabled:opacity-60">
              {savingPw ? 'Changing...' : 'Change Password'}
            </button>
          </SectionCard>
        </div>

        <div className="space-y-5">
          {/* Notifications */}
          <SectionCard title={<span className="flex items-center gap-2"><Bell size={14} /> Notifications</span>}>
            <div className="divide-y divide-white/5">
              <Toggle label="Missed session alerts" checked={notifs.missed} onChange={v => setNotifs(n => ({ ...n, missed: v }))} />
              <Toggle label="Membership expiry reminders (7 days)" checked={notifs.expiry} onChange={v => setNotifs(n => ({ ...n, expiry: v }))} />
              <Toggle label="Low attendance warnings (<60%)" checked={notifs.lowAttendance} onChange={v => setNotifs(n => ({ ...n, lowAttendance: v }))} />
              <Toggle label="SMS notifications" checked={notifs.sms} onChange={v => setNotifs(n => ({ ...n, sms: v }))} />
              <Toggle label="Email notifications" checked={notifs.email} onChange={v => setNotifs(n => ({ ...n, email: v }))} />
            </div>
            <button onClick={() => toast.success('Notification settings saved!')} className="btn-secondary w-full mt-4">Save Preferences</button>
          </SectionCard>

          {/* Security (Admin only) */}
          {user?.role === 'ADMIN' && (
            <SectionCard title={<span className="flex items-center gap-2"><Shield size={14} /> Security</span>}>
              <div className="divide-y divide-white/5">
                <Toggle label="Geo-location verification" checked={security.geoLocation} onChange={v => setSecurity(s => ({ ...s, geoLocation: v }))} />
                <Toggle label="IP-based restriction" checked={security.ipCheck} onChange={v => setSecurity(s => ({ ...s, ipCheck: v }))} />
                <Toggle label="Face recognition (coming soon)" checked={security.faceRecog} onChange={v => setSecurity(s => ({ ...s, faceRecog: v }))} />
                <Toggle label="Audit log all actions" checked={security.auditLog} onChange={v => setSecurity(s => ({ ...s, auditLog: v }))} />
              </div>
              <button onClick={() => toast.success('Security settings saved!')} className="btn-secondary w-full mt-4">Save Security Settings</button>
            </SectionCard>
          )}

          {/* Integrations (Admin only) */}
          {user?.role === 'ADMIN' && (
            <SectionCard title={<span className="flex items-center gap-2"><Link size={14} /> Integrations</span>}>
              {[
                { name: 'Razorpay', icon: '💳', status: 'connected' },
                { name: 'SendGrid Email', icon: '📧', status: 'connected' },
                { name: 'Twilio SMS', icon: '📱', status: 'disconnected' },
                { name: 'Face Recognition API', icon: '🤖', status: 'placeholder' },
              ].map(integration => (
                <div key={integration.name} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{integration.icon}</span>
                    <span className="text-sm font-medium">{integration.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${integration.status === 'connected' ? 'badge-active' : 'badge-inactive'}`}>
                      {integration.status}
                    </span>
                    {integration.status !== 'placeholder' && (
                      <button onClick={() => toast(integration.status === 'connected' ? 'Already connected!' : 'Connect integration in backend config', { icon: '🔌' })}
                        className="text-xs text-accent hover:underline">
                        {integration.status === 'connected' ? 'Manage' : 'Connect'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  )
}
