import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Member } from '../lib/api'
import { getSession } from '../lib/storage'
import { Handshake } from 'lucide-react'

const CATEGORIES = [
  { id: 'small', label: 'Small', points: 1 },
  { id: 'medium', label: 'Medium', points: 3 },
  { id: 'big', label: 'Big', points: 5 },
  { id: 'epic', label: 'Epic', points: 10 },
]

export default function LogIOU() {
  const [members, setMembers] = useState<Member[]>([])
  const [forMemberId, setForMemberId] = useState('')
  const [category, setCategory] = useState('medium')
  const [promise, setPromise] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()
  const session = getSession()!

  useEffect(() => {
    api.getCircle(session.circleId).then(({ members: m }) => {
      const others = m.filter((x) => x.id !== session.memberId)
      setMembers(others)
      if (others.length === 1) setForMemberId(others[0].id)
    })
  }, [session.circleId, session.memberId])

  async function handleSubmit() {
    if (!forMemberId || !promise.trim()) return
    setLoading(true)
    try {
      await api.addIOU({
        circle_id: session.circleId,
        from_member_id: session.memberId,
        for_member_id: forMemberId,
        promise: promise.trim(),
        category,
        due_date: dueDate || undefined,
      })
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1500)
    } catch {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="text-6xl mb-4">🤝</div>
        <h2 className="text-2xl font-bold text-warm-800 mb-2">Promise Made!</h2>
        <p className="text-warm-500">Your IOU has been logged</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-warm-800 mb-1 flex items-center gap-2">
          <Handshake size={20} className="text-amber-500" /> Make a Promise
        </h2>
        <p className="text-sm text-warm-500">Promise something kind for later.</p>
      </div>

      {members.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
          <p className="text-amber-700 text-sm font-medium mb-1">No one else in your circle yet!</p>
          <p className="text-amber-600 text-xs">Share your invite code so someone can join.</p>
        </div>
      )}

      {members.length === 1 && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <span className="text-2xl">{members[0].avatar_emoji}</span>
          <p className="text-sm font-medium text-amber-700">For {members[0].name}</p>
        </div>
      )}

      {members.length > 1 && (
        <div>
          <label className="block text-sm font-medium text-warm-700 mb-2">For who?</label>
          <div className="flex gap-2 flex-wrap">
            {members.map((m) => (
              <button
                key={m.id}
                onClick={() => setForMemberId(m.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  forMemberId === m.id
                    ? 'bg-amber-100 border-amber-300 text-amber-700 scale-105'
                    : 'bg-white border-warm-200 text-warm-600 hover:bg-warm-100'
                }`}
              >
                <span className="text-lg">{m.avatar_emoji}</span>
                {m.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-warm-700 mb-2">Size of Promise</label>
        <div className="grid grid-cols-4 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`py-2.5 rounded-xl border text-sm font-medium capitalize transition-all ${
                category === c.id ? 'bg-amber-100 border-amber-300 text-amber-700' : 'bg-white border-warm-200 text-warm-500'
              }`}
            >
              {c.label}
              <span className="block text-[10px] opacity-70">+{c.points}pt</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-warm-700 mb-1.5">What do you promise?</label>
        <textarea
          value={promise}
          onChange={(e) => setPromise(e.target.value)}
          placeholder="e.g., I'll cook your favorite dinner this weekend"
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent text-warm-800 resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-warm-700 mb-1.5">Due Date (optional)</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent text-warm-800"
        />
      </div>

      <button
        onClick={handleSubmit}
        disabled={loading || !forMemberId || !promise.trim()}
        className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white py-4 rounded-2xl font-medium text-lg transition-colors flex items-center justify-center gap-2"
      >
        <Handshake size={18} />
        {loading ? 'Saving...' : 'Make Promise'}
      </button>
    </div>
  )
}
