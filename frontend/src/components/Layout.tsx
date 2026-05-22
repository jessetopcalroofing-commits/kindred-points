import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, PlusCircle, ScrollText, Heart, MoreHorizontal, LogOut, Swords, Smile, Trophy, Handshake, Settings, X } from 'lucide-react'
import { clearSession, getSession } from '../lib/storage'

const mainNav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/log', icon: PlusCircle, label: 'Credit' },
  { to: '/gratitude', icon: Heart, label: 'Gratitude' },
  { to: '/feed', icon: ScrollText, label: 'Feed' },
]

const moreItems = [
  { to: '/challenges', icon: Swords, label: 'Challenges', desc: 'Relationship-building missions' },
  { to: '/mood', icon: Smile, label: 'Mood Check-in', desc: 'How are you feeling today?' },
  { to: '/milestones', icon: Trophy, label: 'Milestones & Insights', desc: 'Love languages & achievements' },
  { to: '/iou', icon: Handshake, label: 'IOUs', desc: 'Promises to keep' },
  { to: '/settings', icon: Settings, label: 'Settings', desc: 'Manage your circle' },
]

export default function Layout() {
  const navigate = useNavigate()
  const session = getSession()
  const [showMore, setShowMore] = useState(false)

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

      {showMore && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowMore(false)} />
          <div className="relative bg-white rounded-t-3xl p-5 pb-8 max-w-lg mx-auto w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-warm-800">More</h3>
              <button onClick={() => setShowMore(false)} className="text-warm-400 hover:text-warm-600">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-1">
              {moreItems.map(({ to, icon: Icon, label, desc }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setShowMore(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 rounded-xl transition-colors ${
                      isActive ? 'bg-violet-50 text-violet-700' : 'text-warm-600 hover:bg-warm-100'
                    }`
                  }
                >
                  <Icon size={20} />
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-[11px] text-warm-400">{desc}</p>
                  </div>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="bg-white border-t border-warm-200 px-2 py-2 sticky bottom-0 z-40">
        <div className="flex justify-around max-w-lg mx-auto">
          {mainNav.map(({ to, icon: Icon, label }) => (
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
          <button
            onClick={() => setShowMore(!showMore)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${
              showMore ? 'text-violet-600 bg-violet-50' : 'text-warm-400 hover:text-warm-600'
            }`}
          >
            <MoreHorizontal size={20} />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
