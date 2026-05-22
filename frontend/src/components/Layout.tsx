import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, PlusCircle, Handshake, ScrollText, Settings, LogOut } from 'lucide-react'
import { clearSession, getSession } from '../lib/storage'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/log', icon: PlusCircle, label: 'Give Credit' },
  { to: '/iou', icon: Handshake, label: 'IOU' },
  { to: '/feed', icon: ScrollText, label: 'Feed' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Layout() {
  const navigate = useNavigate()
  const session = getSession()

  return (
    <div className="min-h-screen bg-warm-50 flex flex-col">
      <header className="bg-white border-b border-warm-200 px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-warm-800 flex items-center gap-2">
          <span className="text-2xl">💛</span> KindredPoints
        </h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-warm-500">{session?.memberName}</span>
          <button
            onClick={() => { clearSession(); navigate('/') }}
            className="text-warm-400 hover:text-warm-600 transition-colors"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 max-w-lg mx-auto w-full">
        <Outlet />
      </main>

      <nav className="bg-white border-t border-warm-200 px-2 py-2 sticky bottom-0">
        <div className="flex justify-around max-w-lg mx-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
                  isActive ? 'text-violet-600 bg-violet-50' : 'text-warm-400 hover:text-warm-600'
                }`
              }
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
