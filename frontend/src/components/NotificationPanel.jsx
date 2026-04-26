import { useEffect, useState } from 'react'
import { X, Bell, CheckCheck } from 'lucide-react'
import api from '../utils/api'
import { formatDistanceToNow } from 'date-fns'

const typeIcon = { EXPIRY: '⚠️', LOW_ATTENDANCE: '📉', MISSED: '❌', REQUEST: '📋', GENERAL: '📢' }

export default function NotificationPanel({ open, onClose }) {
  const [notifs, setNotifs] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) fetchNotifs()
  }, [open])

  const fetchNotifs = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/notifications')
      setNotifs(data)
    } catch { } finally { setLoading(false) }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all')
      setNotifs(n => n.map(x => ({ ...x, isRead: true })))
    } catch { }
  }

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifs(n => n.map(x => x.id === id ? { ...x, isRead: true } : x))
    } catch { }
  }

  const unreadCount = notifs.filter(n => !n.isRead).length

  return (
    <>
      {open && <div className="fixed inset-0 z-40" onClick={onClose} />}
      <div className={`
        fixed top-14 right-0 bottom-0 w-80 bg-bg-2 border-l border-white/5 z-50
        transition-transform duration-300 flex flex-col
        ${open ? 'translate-x-0' : 'translate-x-full'}
      `}>
        <div className="flex items-center justify-between p-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-accent" />
            <span className="font-semibold text-sm">Notifications</span>
            {unreadCount > 0 && (
              <span className="bg-accent text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-white/40 hover:text-accent transition-colors" title="Mark all read">
                <CheckCheck size={15} />
              </button>
            )}
            <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="p-8 text-center text-white/30 text-sm">Loading...</div>
          )}
          {!loading && notifs.length === 0 && (
            <div className="p-8 text-center">
              <Bell size={32} className="text-white/10 mx-auto mb-3" />
              <div className="text-white/30 text-sm">No notifications</div>
            </div>
          )}
          {notifs.map(n => (
            <div key={n.id}
              onClick={() => markRead(n.id)}
              className={`p-4 border-b border-white/5 cursor-pointer hover:bg-white/[0.02] transition-colors ${!n.isRead ? 'border-l-2 border-l-accent' : ''}`}>
              <div className="flex gap-3">
                <span className="text-lg flex-shrink-0">{typeIcon[n.type] || '📢'}</span>
                <div className="min-w-0">
                  <div className={`text-sm font-semibold mb-0.5 ${!n.isRead ? 'text-white' : 'text-white/60'}`}>
                    {n.title}
                  </div>
                  <div className="text-xs text-white/40 leading-relaxed">{n.body}</div>
                  <div className="text-[10px] text-white/20 mt-1.5 font-mono">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
