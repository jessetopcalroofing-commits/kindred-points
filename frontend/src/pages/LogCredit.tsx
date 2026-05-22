import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Member } from '../lib/api'
import { getSession } from '../lib/storage'
import { Send, Sparkles } from 'lucide-react'

const CATEGORIES = [
  { id: 'small', label: 'Small', points: 1, emoji: '✨', color: 'bg-sky-50 border-sky-200 text-sky-700' },
  { id: 'medium', label: 'Medium', points: 3, emoji: '🌟', color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
  { id: 'big', label: 'Big', points: 5, emoji: '💫', color: 'bg-amber-50 border-amber-200 text-amber-700' },
  { id: 'epic', label: 'Epic', points: 10, emoji: '🔥', color: 'bg-rose-50 border-rose-200 text-rose-700' },
]

const QUICK_ACTIONS = [
  'Made coffee ☕', 'Cooked dinner 🍳', 'Did the dishes 🍽️', 'Took out trash 🗑️',
  'Gave a massage 💆', 'Said something sweet 💕', 'Ran an errand 🏃', 'Cleaned the house 🧹',
  'Planned a date 🌹', 'Surprise gift 🎁', 'Listened patiently 👂', 'Let them pick the movie 🎬',
]

export default function LogCredit() {
  const [members, setMembers] = useState<Member[]>([])
  const [forMemberId, setForMemberId] = useState('')
  const [category, setCategory] = useState('small')
  const [loveLanguage, setLoveLanguage] = useState('')
  const [description, setDescription] = useState('')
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
    if (!forMemberId || !description.trim()) return
    setLoading(true)
    try {
      await api.addCredit({
        circle_id: session.circleId,
        from_member_id: session.memberId,
        for_member_id: forMemberId,
        category,
        description: description.trim(),
        love_language: loveLanguage || undefined,
      })
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1500)
    } catch {
      setLoading(false)
    }
  }

  if (success) {
    const pts = CATEGORIES.find((c) => c.id === category)?.points || 1
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="text-6xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-2xl font-bold text-warm-800 mb-2">Credit Sent!</h2>
        <p className="text-warm-500">+{pts} points of kindness logged</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-warm-800 mb-1 flex items-center gap-2">
          <Sparkles size={20} className="text-violet-500" /> Give Credit
        </h2>
        <p className="text-sm text-warm-500">Acknowledge something kind someone did.</p>
      </div>

      {members.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
          <p className="text-amber-700 text-sm font-medium mb-1">No one else in your circle yet!</p>
          <p className="text-amber-600 text-xs mb-3">Share your invite code so someone can join.</p>
          <button
            onClick={() => navigate('/settings')}
            className="text-xs bg-amber-500 text-white px-4 py-2 rounded-lg hover:bg-amber-600 transition-colors"
          >
            Get Invite Code
          </button>
        </div>
      )}

      {members.length === 1 && (
        <div className="flex items-center gap-3 bg-violet-50 border border-violet-200 rounded-xl px-4 py-3">
          <span className="text-2xl">{members[0].avatar_emoji}</span>
          <div>
            <p className="text-sm font-medium text-violet-700">For {members[0].name}</p>
          </div>
        </div>
      )}

      {members.length > 1 && (
        <div>
          <label className="block text-sm font-medium text-warm-700 mb-2">Who's it for?</label>
          <div className="flex gap-2 flex-wrap">
            {members.map((m) => (
              <button
                key={m.id}
                onClick={() => setForMemberId(m.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  forMemberId === m.id
                    ? 'bg-violet-100 border-violet-300 text-violet-700 scale-105'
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
        <label className="block text-sm font-medium text-warm-700 mb-2">How big was it?</label>
        <div className="grid grid-cols-4 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-sm transition-all ${
                category === c.id ? `${c.color} border-2 scale-105` : 'bg-white border-warm-200 text-warm-500'
              }`}
            >
              <span className="text-xl">{c.emoji}</span>
              <span className="font-medium">{c.label}</span>
              <span className="text-[10px] opacity-70">+{c.points}pt</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-warm-700 mb-2">Love Language (optional)</label>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'words', label: '💬 Words', full: 'Words of Affirmation' },
            { id: 'service', label: '🛠️ Service', full: 'Acts of Service' },
            { id: 'time', label: '⏰ Time', full: 'Quality Time' },
            { id: 'gifts', label: '🎁 Gifts', full: 'Gifts' },
            { id: 'touch', label: '🤗 Touch', full: 'Physical Touch' },
          ].map((ll) => (
            <button
              key={ll.id}
              onClick={() => setLoveLanguage(loveLanguage === ll.id ? '' : ll.id)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                loveLanguage === ll.id ? 'bg-rose-100 border-rose-300 text-rose-700' : 'bg-white border-warm-200 text-warm-500 hover:bg-warm-100'
              }`}
            >
              {ll.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-warm-700 mb-2">What did they do?</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., Made me breakfast this morning"
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-warm-800 resize-none"
        />
      </div>

      <div>
        <p className="text-xs text-warm-400 mb-2">Quick picks</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a}
              onClick={() => setDescription(a)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                description === a ? 'bg-violet-100 border-violet-300 text-violet-700' : 'bg-white border-warm-200 text-warm-500 hover:bg-warm-100'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={loading || !forMemberId || !description.trim()}
        className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white py-4 rounded-2xl font-medium text-lg transition-colors flex items-center justify-center gap-2"
      >
        <Send size={18} />
        {loading ? 'Sending...' : 'Give Credit'}
      </button>
    </div>
  )
}
