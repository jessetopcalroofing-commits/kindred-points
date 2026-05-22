import { useEffect, useState } from 'react'
import { api, type Credit, type IOU } from '../lib/api'
import { getSession } from '../lib/storage'
import { Heart, Pin, CheckCircle2, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const CATEGORY_COLORS: Record<string, string> = {
  small: 'bg-sky-100 text-sky-700',
  medium: 'bg-emerald-100 text-emerald-700',
  big: 'bg-amber-100 text-amber-700',
  epic: 'bg-rose-100 text-rose-700',
}

export default function Feed() {
  const [credits, setCredits] = useState<Credit[]>([])
  const [ious, setIous] = useState<IOU[]>([])
  const [tab, setTab] = useState<'credits' | 'ious' | 'pinned'>('credits')
  const session = getSession()!

  useEffect(() => {
    Promise.all([
      api.getCredits(session.circleId),
      api.getIOUs(session.circleId),
    ]).then(([c, i]) => {
      setCredits(c.credits)
      setIous(i.ious)
    })
  }, [session.circleId])

  async function handleConfirm(creditId: string) {
    await api.confirmCredit(creditId, '❤️')
    setCredits((prev) => prev.map((c) => c.id === creditId ? { ...c, confirmed: 1, reaction_emoji: '❤️' } : c))
  }

  async function handlePin(creditId: string) {
    await api.pinCredit(creditId)
    setCredits((prev) => prev.map((c) => c.id === creditId ? { ...c, pinned: c.pinned ? 0 : 1 } : c))
  }

  async function handleFulfill(iouId: string) {
    await api.fulfillIOU(iouId)
    setIous((prev) => prev.filter((i) => i.id !== iouId))
  }

  const displayCredits = tab === 'pinned' ? credits.filter((c) => c.pinned) : credits

  return (
    <div className="space-y-4">
      <div className="flex gap-1 bg-warm-100 rounded-xl p-1">
        {(['credits', 'ious', 'pinned'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-white text-warm-800 shadow-sm' : 'text-warm-500 hover:text-warm-700'
            }`}
          >
            {t === 'ious' ? 'IOUs' : t === 'pinned' ? '📌 Pinned' : 'Credits'}
          </button>
        ))}
      </div>

      {tab !== 'ious' && displayCredits.map((c) => (
        <div key={c.id} className={`bg-white rounded-2xl p-4 border ${c.pinned ? 'border-amber-200 bg-amber-50/30' : 'border-warm-100'}`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{c.from_emoji}</span>
              <div>
                <p className="text-sm font-medium text-warm-800">
                  {c.from_name} <span className="text-warm-400 font-normal">→</span> {c.for_emoji} {c.for_name}
                </p>
                <p className="text-xs text-warm-400">
                  {formatDistanceToNow(new Date(c.created_at + 'Z'), { addSuffix: true })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[c.category] || ''}`}>
                {c.category}
              </span>
              <span className="text-sm font-bold text-violet-600">+{c.points}</span>
            </div>
          </div>

          <p className="text-sm text-warm-600 mt-2">{c.description}</p>

          {c.confirmed && c.reaction_emoji && (
            <div className="mt-2 text-xs text-warm-400 flex items-center gap-1">
              <span>{c.reaction_emoji}</span> Confirmed
              {c.reaction_note && <span>· "{c.reaction_note}"</span>}
            </div>
          )}

          <div className="flex gap-2 mt-3">
            {c.for_member_id === session.memberId && !c.confirmed && (
              <button
                onClick={() => handleConfirm(c.id)}
                className="flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full transition-colors"
              >
                <Heart size={12} /> Confirm
              </button>
            )}
            <button
              onClick={() => handlePin(c.id)}
              className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full transition-colors ${
                c.pinned ? 'text-amber-600 bg-amber-100' : 'text-warm-400 hover:text-warm-600 bg-warm-100'
              }`}
            >
              <Pin size={12} /> {c.pinned ? 'Unpin' : 'Pin'}
            </button>
          </div>
        </div>
      ))}

      {tab === 'ious' && ious.map((i) => (
        <div key={i.id} className="bg-white rounded-2xl p-4 border border-amber-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{i.from_emoji}</span>
              <div>
                <p className="text-sm font-medium text-warm-800">
                  {i.from_name} <span className="text-warm-400 font-normal">promised</span> {i.for_emoji} {i.for_name}
                </p>
                {i.due_date && (
                  <p className="text-xs text-amber-500 flex items-center gap-1">
                    <Clock size={10} /> Due {i.due_date}
                  </p>
                )}
              </div>
            </div>
            <span className="text-sm font-bold text-amber-600">+{i.points}</span>
          </div>

          <p className="text-sm text-warm-600 mt-2">{i.promise}</p>

          {i.from_member_id === session.memberId && (
            <button
              onClick={() => handleFulfill(i.id)}
              className="mt-3 flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full transition-colors"
            >
              <CheckCircle2 size={12} /> Mark Fulfilled
            </button>
          )}
        </div>
      ))}

      {tab !== 'ious' && displayCredits.length === 0 && (
        <p className="text-center text-warm-400 text-sm py-10">
          {tab === 'pinned' ? 'No pinned moments yet.' : 'No credits yet — start giving!'}
        </p>
      )}
      {tab === 'ious' && ious.length === 0 && (
        <p className="text-center text-warm-400 text-sm py-10">No pending IOUs.</p>
      )}
    </div>
  )
}
