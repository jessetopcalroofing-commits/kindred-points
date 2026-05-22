import { useEffect, useState } from 'react'
import { api, type Challenge } from '../lib/api'
import { getSession } from '../lib/storage'
import { Swords, Plus, CheckCircle2, Clock, Star } from 'lucide-react'

const LANG_LABELS: Record<string, string> = {
  words: '💬 Words',
  service: '🛠️ Service',
  time: '⏰ Time',
  gifts: '🎁 Gifts',
  touch: '🤗 Touch',
}

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: 'bg-emerald-100 text-emerald-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-rose-100 text-rose-700',
}

export default function Challenges() {
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(false)
  const [completing, setCompleting] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const session = getSession()!

  useEffect(() => {
    api.getChallenges(session.circleId).then((r) => setChallenges(r.challenges))
  }, [session.circleId])

  async function handleGenerate() {
    setLoading(true)
    try {
      const { challenge } = await api.generateChallenge(session.circleId)
      setChallenges((prev) => [challenge, ...prev])
    } catch {
      // max 3 active
    } finally {
      setLoading(false)
    }
  }

  async function handleComplete(challengeId: string) {
    await api.completeChallenge(challengeId, session.memberId, note || undefined)
    setCompleting(null)
    setNote('')
    const updated = await api.getChallenges(session.circleId)
    setChallenges(updated.challenges)
  }

  const active = challenges.filter((c) => c.status === 'active')
  const completed = challenges.filter((c) => c.status === 'completed')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-warm-800 mb-1 flex items-center gap-2">
            <Swords size={20} className="text-violet-500" /> Challenges
          </h2>
          <p className="text-sm text-warm-500">Grow closer through shared missions.</p>
        </div>
        {active.length < 3 && (
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            <Plus size={16} /> {loading ? '...' : 'New'}
          </button>
        )}
      </div>

      {active.length === 0 && completed.length === 0 && (
        <div className="text-center py-10">
          <div className="text-4xl mb-3">🎯</div>
          <p className="text-warm-500 text-sm mb-4">No challenges yet — generate your first one!</p>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-violet-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-violet-700 transition-colors"
          >
            Generate Challenge
          </button>
        </div>
      )}

      {active.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">Active</h3>
          <div className="space-y-3">
            {active.map((ch) => (
              <div key={ch.id} className="bg-white rounded-2xl p-5 border border-violet-100 shadow-sm">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold text-warm-800">{ch.title}</h4>
                  <div className="flex gap-1.5">
                    {ch.love_language && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-600">
                        {LANG_LABELS[ch.love_language]}
                      </span>
                    )}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${DIFFICULTY_COLORS[ch.difficulty]}`}>
                      {ch.difficulty}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-warm-600 mb-3 leading-relaxed">{ch.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-warm-400 flex items-center gap-1">
                    <Clock size={10} /> Expires {new Date(ch.expires_at).toLocaleDateString()}
                  </span>
                  {completing === ch.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="How'd it go?"
                        className="text-xs px-3 py-1.5 rounded-lg border border-warm-200 bg-warm-50 w-40"
                      />
                      <button
                        onClick={() => handleComplete(ch.id)}
                        className="text-xs bg-emerald-500 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-600"
                      >
                        Done!
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setCompleting(ch.id)}
                      className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full hover:bg-emerald-100 transition-colors"
                    >
                      <CheckCircle2 size={12} /> I did it!
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {completed.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">Completed</h3>
          <div className="space-y-2">
            {completed.map((ch) => (
              <div key={ch.id} className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100 flex items-center gap-3">
                <Star size={16} className="text-emerald-500" />
                <div>
                  <p className="text-sm font-medium text-warm-700">{ch.title}</p>
                  <p className="text-[10px] text-warm-400">{ch.love_language && LANG_LABELS[ch.love_language]}</p>
                </div>
                <CheckCircle2 size={16} className="text-emerald-500 ml-auto" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
