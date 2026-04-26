import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Loader2 } from 'lucide-react'

const demoLogins = [
  { role: 'Admin', email: 'admin@619fitness.com', password: 'admin123', icon: '🛡️', color: '#ff4d00' },
  { role: 'Trainer', email: 'rajat@619fitness.com', password: 'trainer123', icon: '💪', color: '#3d9eff' },
  { role: 'Member', email: 'rahul@gmail.com', password: 'member123', icon: '👤', color: '#b388ff' },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@619fitness.com')
  const [password, setPassword] = useState('admin123')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e?.preventDefault()
    if (!email || !password) return toast.error('Enter email and password')
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success(`Welcome back, ${user.name}! 👋`)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed')
    } finally { setLoading(false) }
  }

  const quickLogin = async (demo) => {
    setEmail(demo.email)
    setPassword(demo.password)
    setLoading(true)
    try {
      const user = await login(demo.email, demo.password)
      toast.success(`Welcome, ${user.name}!`)
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 grid-bg opacity-50" />
      <div className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 80% 80% at 60% 40%, rgba(255,77,0,0.1) 0%, transparent 60%), radial-gradient(ellipse 50% 60% at 20% 80%, rgba(61,158,255,0.06) 0%, transparent 50%)' }} />

      {/* Floating elements */}
      <div className="absolute top-20 left-20 w-64 h-64 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,77,0,0.06) 0%, transparent 70%)' }} />
      <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(61,158,255,0.04) 0%, transparent 70%)' }} />

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Card */}
        <div className="bg-surface border border-white/8 rounded-2xl p-8 shadow-2xl">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/30 rounded-full px-5 py-2 mb-4">
              <span className="text-accent font-display text-xl tracking-widest">619 FITNESS STUDIO</span>
            </div>
            <p className="text-white/30 text-sm">Attendance Management System</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-1.5">Email Address</label>
              <input className="input" type="email" placeholder="you@619fitness.com"
                value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <label className="text-xs font-bold text-white/40 uppercase tracking-wider block mb-1.5">Password</label>
              <div className="relative">
                <input className="input pr-10" type={showPw ? 'text' : 'password'}
                  placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base mt-2 disabled:opacity-60">
              {loading ? <Loader2 size={18} className="animate-spin" /> : '→'}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo logins */}
          <div className="mt-6 pt-5 border-t border-white/5">
            <p className="text-[10px] text-white/20 text-center uppercase tracking-[2px] mb-3">Quick Demo Login</p>
            <div className="grid grid-cols-3 gap-2">
              {demoLogins.map(demo => (
                <button key={demo.role} onClick={() => quickLogin(demo)} disabled={loading}
                  className="flex flex-col items-center gap-1.5 p-3 bg-bg-2 hover:bg-bg-3 border border-white/8 hover:border-white/15 rounded-xl transition-all group disabled:opacity-50">
                  <span className="text-xl">{demo.icon}</span>
                  <span className="text-xs font-semibold text-white/50 group-hover:text-white transition-colors">{demo.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-white/15 text-xs mt-6">
          619 Fitness Studio © 2026 · Jaipur, Rajasthan
        </p>
      </div>
    </div>
  )
}
