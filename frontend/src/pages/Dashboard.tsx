import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Stats, type Credit } from '../lib/api'
import { getSession } from '../lib/storage'
import { TrendingUp, Flame, Trophy, Copy, Check, Share2 } from 'lucide-react'

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [recentCredits, setRecentCredits] = useState<Credit[]>([])
  const [inviteCode, setInviteCode] = useState('')
  const [copied, setCopied] = useState(false)
  const navigate = useNavigate()
  const session = getSession()!

  useEffect(() => {
    Promise.all([
      api.getStats(session.circleId),
      api.getCredits(session.circleId),
      api.getCircle(session.circleId),
    ]).then(([s, c, ci]) => {
      setStats(s)
      setRecentCredits(c.credits.slice(0, 5))
      setInviteCode(ci.circle.invite_code)
    })
  }, [session.circleId])

  function copyCode() {
    navigator.clipboard.writeText(inviteCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function shareInvite() {
    const url = `${window.location.origin}/?join=${inviteCode}`
    const text = `Join my KindredPoints circle! Use code ${inviteCode} or click:`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join my KindredPoints circle', text, url })
        return
      } catch { /* user cancelled, fall through to clipboard */ }
    }
    navigator.clipboard.writeText(`${text}\n${url}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!stats) {
    return <div className="flex items-center justify-center py-20 text-warm-400">Loading...</div>
  }

  const myStats = stats.members.find((m) => m.id === session.memberId)
  const myStreak = stats.streaks.find((s) => s.member_id === session.memberId)

  return (
    <div className="space-y-6">
      {inviteCode && (
        <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs text-violet-500 font-medium mb-0.5">Invite Code</p>
              <p className="font-mono text-lg font-bold text-violet-700 tracking-widest">{inviteCode}</p>
            </div>
            <button onClick={copyCode} className="text-violet-500 hover:text-violet-700 transition-colors">
              {copied ? <Check size={20} /> : <Copy size={20} />}
            </button>
          </div>
          <button
            onClick={shareInvite}
            className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            <Share2 size={16} />
            {copied ? 'Link Copied!' : 'Share Invite Link'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <StatCard
          icon={<TrendingUp size={18} className="text-emerald-500" />}
          label="Given"
          value={myStats?.total_given || 0}
          bg="bg-emerald-50"
        />
        <StatCard
          icon={<Trophy size={18} className="text-amber-500" />}
          label="Received"
          value={myStats?.total_received || 0}
          bg="bg-amber-50"
        />
        <StatCard
          icon={<Flame size={18} className="text-rose-500" />}
          label="Streak"
          value={myStreak?.current_streak || 0}
          bg="bg-rose-50"
        />
      </div>

      <div>
        <h3 className="text-sm font-semibold text-warm-700 mb-3">Members</h3>
        <div className="space-y-2">
          {stats.members.map((m) => (
            <div key={m.id} className="bg-white rounded-xl p-3 flex items-center justify-between border border-warm-100">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{m.avatar_emoji}</span>
                <div>
                  <p className="font-medium text-warm-800 text-sm">
                    {m.name} {m.id === session.memberId && <span className="text-warm-400">(you)</span>}
                  </p>
                  <p className="text-xs text-warm-400">Gave {m.total_given} · Got {m.total_received}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-violet-600">{m.total_given + m.total_received}</p>
                <p className="text-[10px] text-warm-400">total pts</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {recentCredits.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-warm-700">Recent Activity</h3>
            <button onClick={() => navigate('/feed')} className="text-xs text-violet-600 hover:text-violet-700">
              View all →
            </button>
          </div>
          <div className="space-y-2">
            {recentCredits.map((c) => (
              <div key={c.id} className="bg-white rounded-xl p-3 border border-warm-100">
                <div className="flex items-center gap-2 text-sm">
                  <span>{c.from_emoji}</span>
                  <span className="font-medium text-warm-800">{c.from_name}</span>
                  <span className="text-warm-400">→</span>
                  <span>{c.for_emoji}</span>
                  <span className="font-medium text-warm-800">{c.for_name}</span>
                  <span className="ml-auto text-xs font-semibold text-violet-600">+{c.points}</span>
                </div>
                <p className="text-xs text-warm-500 mt-1">{c.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {recentCredits.length === 0 && (
        <div className="text-center py-8">
          <p className="text-warm-400 text-sm mb-3">No credits yet — be the first to give one!</p>
          <button
            onClick={() => navigate('/log')}
            className="bg-violet-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-violet-700 transition-colors"
          >
            Give Credit
          </button>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, label, value, bg }: { icon: React.ReactNode; label: string; value: number; bg: string }) {
  return (
    <div className={`${bg} rounded-2xl p-3.5 text-center`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-2xl font-bold text-warm-800">{value}</p>
      <p className="text-[11px] text-warm-500 font-medium">{label}</p>
    </div>
  )
}
