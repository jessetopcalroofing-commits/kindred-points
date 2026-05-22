import { useEffect, useState } from 'react'
import { api, type Gratitude as GratitudeType, type Member } from '../lib/api'
import { getSession } from '../lib/storage'
import { Heart, Send } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const PROMPTS = [
  "What's one thing you appreciated about them today?",
  "What small thing did they do that made you smile?",
  "What quality of theirs are you grateful for right now?",
  "When did they make your day easier recently?",
  "What's something they do that you never want them to stop?",
]

export default function Gratitude() {
  const [gratitudes, setGratitudes] = useState<GratitudeType[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [forMemberId, setForMemberId] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const session = getSession()!
  const [prompt] = useState(() => PROMPTS[Math.floor(Math.random() * PROMPTS.length)])

  useEffect(() => {
    Promise.all([
      api.getGratitudes(session.circleId),
      api.getCircle(session.circleId),
    ]).then(([g, c]) => {
      setGratitudes(g.gratitudes)
      const others = c.members.filter((m) => m.id !== session.memberId)
      setMembers(others)
      if (others.length === 1) setForMemberId(others[0].id)
    })
  }, [session.circleId, session.memberId])

  async function handleSubmit() {
    if (!forMemberId || !message.trim()) return
    setLoading(true)
    try {
      await api.addGratitude({
        circle_id: session.circleId,
        member_id: session.memberId,
        for_member_id: forMemberId,
        message: message.trim(),
      })
      setSent(true)
      const updated = await api.getGratitudes(session.circleId)
      setGratitudes(updated.gratitudes)
      setMessage('')
      setTimeout(() => setSent(false), 2000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-warm-800 mb-1 flex items-center gap-2">
          <Heart size={20} className="text-rose-500" /> Gratitude Journal
        </h2>
        <p className="text-sm text-warm-500">Notice the good. Say it out loud.</p>
      </div>

      <div className="bg-gradient-to-br from-rose-50 to-amber-50 rounded-2xl p-5 border border-rose-100">
        <p className="text-sm text-rose-700 font-medium mb-3 italic">"{prompt}"</p>

        {members.length > 1 && (
          <div className="flex gap-2 mb-3 flex-wrap">
            {members.map((m) => (
              <button
                key={m.id}
                onClick={() => setForMemberId(m.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                  forMemberId === m.id
                    ? 'bg-rose-100 border-rose-300 text-rose-700'
                    : 'bg-white/80 border-warm-200 text-warm-600'
                }`}
              >
                <span>{m.avatar_emoji}</span> {m.name}
              </button>
            ))}
          </div>
        )}

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="I'm grateful that you..."
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-rose-200 bg-white/80 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-transparent text-warm-800 resize-none text-sm"
        />

        <button
          onClick={handleSubmit}
          disabled={loading || !forMemberId || !message.trim()}
          className="mt-3 w-full bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
        >
          {sent ? (
            <><Heart size={16} fill="white" /> Sent with love</>
          ) : (
            <><Send size={16} /> {loading ? 'Sending...' : 'Share Gratitude'}</>
          )}
        </button>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-warm-700 mb-3">Journal</h3>
        {gratitudes.length === 0 && (
          <p className="text-center text-warm-400 text-sm py-8">No entries yet — start your gratitude practice!</p>
        )}
        <div className="space-y-3">
          {gratitudes.map((g) => (
            <div key={g.id} className="bg-white rounded-2xl p-4 border border-warm-100">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">{g.member_emoji}</span>
                <span className="text-sm font-medium text-warm-800">{g.member_name}</span>
                <span className="text-warm-300">→</span>
                <span className="text-lg">{g.for_emoji}</span>
                <span className="text-sm font-medium text-warm-800">{g.for_name}</span>
                <span className="ml-auto text-[10px] text-warm-400">
                  {formatDistanceToNow(new Date(g.created_at + 'Z'), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-warm-600 leading-relaxed">{g.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
