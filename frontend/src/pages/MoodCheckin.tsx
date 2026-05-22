import { useEffect, useState } from 'react'
import { api, type Mood } from '../lib/api'
import { getSession } from '../lib/storage'
import { Smile, Send } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const MOODS = [
  { id: 'amazing', emoji: '🤩', label: 'Amazing', color: 'bg-emerald-100 border-emerald-300 text-emerald-700' },
  { id: 'good', emoji: '😊', label: 'Good', color: 'bg-sky-100 border-sky-300 text-sky-700' },
  { id: 'okay', emoji: '😐', label: 'Okay', color: 'bg-amber-100 border-amber-300 text-amber-700' },
  { id: 'low', emoji: '😔', label: 'Low', color: 'bg-violet-100 border-violet-300 text-violet-700' },
  { id: 'stressed', emoji: '😤', label: 'Stressed', color: 'bg-rose-100 border-rose-300 text-rose-700' },
]

const ENERGY_LEVELS = [
  { value: 1, label: '🔋', desc: 'Running on empty' },
  { value: 2, label: '🔋🔋', desc: 'A little tired' },
  { value: 3, label: '🔋🔋🔋', desc: 'Doing alright' },
  { value: 4, label: '🔋🔋🔋🔋', desc: 'Feeling good' },
  { value: 5, label: '🔋🔋🔋🔋🔋', desc: 'Fully charged' },
]

export default function MoodCheckin() {
  const [moods, setMoods] = useState<Mood[]>([])
  const [todayMoods, setTodayMoods] = useState<Mood[]>([])
  const [selectedMood, setSelectedMood] = useState('')
  const [energy, setEnergy] = useState(3)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const session = getSession()!

  useEffect(() => {
    Promise.all([
      api.getMoods(session.circleId),
      api.getTodayMoods(session.circleId),
    ]).then(([all, today]) => {
      setMoods(all.moods)
      setTodayMoods(today.moods)
    })
  }, [session.circleId])

  async function handleSubmit() {
    if (!selectedMood) return
    setLoading(true)
    try {
      await api.addMood({
        circle_id: session.circleId,
        member_id: session.memberId,
        mood: selectedMood,
        energy,
        note: note || undefined,
      })
      setSent(true)
      const [all, today] = await Promise.all([
        api.getMoods(session.circleId),
        api.getTodayMoods(session.circleId),
      ])
      setMoods(all.moods)
      setTodayMoods(today.moods)
      setSelectedMood('')
      setNote('')
      setTimeout(() => setSent(false), 2000)
    } finally {
      setLoading(false)
    }
  }

  const otherTodayMoods = todayMoods.filter((m) => m.member_id !== session.memberId)
  const myTodayMood = todayMoods.find((m) => m.member_id === session.memberId)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-warm-800 mb-1 flex items-center gap-2">
          <Smile size={20} className="text-amber-500" /> Mood Check-in
        </h2>
        <p className="text-sm text-warm-500">Stay in tune with each other.</p>
      </div>

      {otherTodayMoods.length > 0 && (
        <div className="bg-gradient-to-r from-sky-50 to-violet-50 rounded-2xl p-4 border border-sky-100">
          <p className="text-xs font-medium text-sky-600 mb-2">How they're feeling today</p>
          {otherTodayMoods.map((m) => {
            const moodInfo = MOODS.find((mo) => mo.id === m.mood)
            return (
              <div key={m.id} className="flex items-center gap-3">
                <span className="text-2xl">{m.avatar_emoji}</span>
                <div>
                  <p className="text-sm font-medium text-warm-800">
                    {m.name} is feeling {moodInfo?.emoji} {moodInfo?.label}
                  </p>
                  <p className="text-xs text-warm-400">
                    Energy: {ENERGY_LEVELS[m.energy - 1]?.label}
                    {m.note && <span> · "{m.note}"</span>}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {myTodayMood && (
        <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200 text-center">
          <p className="text-sm text-emerald-700">
            You checked in today as {MOODS.find((m) => m.id === myTodayMood.mood)?.emoji}{' '}
            {MOODS.find((m) => m.id === myTodayMood.mood)?.label}
          </p>
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 border border-warm-100">
        <p className="text-sm font-medium text-warm-700 mb-3">How are you feeling?</p>
        <div className="flex justify-between gap-2 mb-4">
          {MOODS.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMood(m.id)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-xl border transition-all ${
                selectedMood === m.id ? `${m.color} border-2 scale-105` : 'border-warm-200 text-warm-500'
              }`}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-[10px] font-medium">{m.label}</span>
            </button>
          ))}
        </div>

        <p className="text-sm font-medium text-warm-700 mb-2">Energy level</p>
        <div className="flex gap-1.5 mb-4">
          {ENERGY_LEVELS.map((e) => (
            <button
              key={e.value}
              onClick={() => setEnergy(e.value)}
              className={`flex-1 py-2 rounded-lg border text-center text-xs transition-all ${
                energy === e.value ? 'bg-amber-100 border-amber-300 text-amber-700 font-medium' : 'border-warm-200 text-warm-400'
              }`}
            >
              {e.value}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-warm-400 text-center mb-3">{ENERGY_LEVELS[energy - 1]?.desc}</p>

        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Quick note (optional) — e.g., 'Big day at work'"
          className="w-full px-4 py-2.5 rounded-xl border border-warm-200 bg-warm-50 focus:outline-none focus:ring-2 focus:ring-amber-400 text-warm-800 text-sm mb-3"
        />

        <button
          onClick={handleSubmit}
          disabled={loading || !selectedMood}
          className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm"
        >
          {sent ? (
            <>✓ Checked in!</>
          ) : (
            <><Send size={16} /> {loading ? 'Saving...' : 'Check In'}</>
          )}
        </button>
      </div>

      {moods.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-warm-700 mb-3">Recent Check-ins</h3>
          <div className="space-y-2">
            {moods.slice(0, 15).map((m) => {
              const moodInfo = MOODS.find((mo) => mo.id === m.mood)
              return (
                <div key={m.id} className="bg-white rounded-xl p-3 border border-warm-100 flex items-center gap-3">
                  <span className="text-lg">{m.avatar_emoji}</span>
                  <div className="flex-1">
                    <p className="text-sm text-warm-800">
                      <span className="font-medium">{m.name}</span> felt {moodInfo?.emoji} {moodInfo?.label}
                    </p>
                    {m.note && <p className="text-xs text-warm-400">"{m.note}"</p>}
                  </div>
                  <span className="text-[10px] text-warm-400">
                    {formatDistanceToNow(new Date(m.created_at + 'Z'), { addSuffix: true })}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
