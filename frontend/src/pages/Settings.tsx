import { useEffect, useState } from 'react'
import { api, type Circle, type Member } from '../lib/api'
import { getSession, clearSession } from '../lib/storage'
import { useNavigate } from 'react-router-dom'
import { Copy, Check, LogOut, Users } from 'lucide-react'

export default function Settings() {
  const [circle, setCircle] = useState<Circle | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [copied, setCopied] = useState(false)
  const session = getSession()!
  const navigate = useNavigate()

  useEffect(() => {
    api.getCircle(session.circleId).then(({ circle: c, members: m }) => {
      setCircle(c)
      setMembers(m)
    })
  }, [session.circleId])

  function copyCode() {
    if (!circle) return
    navigator.clipboard.writeText(circle.invite_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleLeave() {
    clearSession()
    navigate('/')
  }

  if (!circle) return <div className="py-20 text-center text-warm-400">Loading...</div>

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-warm-800 mb-1">Settings</h2>
        <p className="text-sm text-warm-500">Manage your circle.</p>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-warm-100">
        <h3 className="text-sm font-semibold text-warm-700 mb-3 flex items-center gap-2">
          <Users size={16} /> {circle.name}
        </h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-warm-500">Type</span>
            <span className="text-sm text-warm-700 capitalize">{circle.type}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-warm-500">Members</span>
            <span className="text-sm text-warm-700">{members.length}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-warm-500">Invite Code</span>
            <button onClick={copyCode} className="flex items-center gap-1.5 text-sm font-mono text-violet-600 hover:text-violet-700">
              {circle.invite_code}
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-warm-100">
        <h3 className="text-sm font-semibold text-warm-700 mb-3">Members</h3>
        <div className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-2">
              <span className="text-2xl">{m.avatar_emoji}</span>
              <div>
                <p className="text-sm font-medium text-warm-800">
                  {m.name} {m.id === session.memberId && <span className="text-warm-400">(you)</span>}
                </p>
                <p className="text-xs text-warm-400 capitalize">{m.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleLeave}
        className="w-full flex items-center justify-center gap-2 bg-white hover:bg-rose-50 text-rose-500 py-3 rounded-2xl border border-rose-200 text-sm font-medium transition-colors"
      >
        <LogOut size={16} /> Leave Circle
      </button>
    </div>
  )
}
