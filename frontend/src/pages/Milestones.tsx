import { useEffect, useState } from 'react'
import { api, type Milestone, type LoveLanguageInsights } from '../lib/api'
import { getSession } from '../lib/storage'
import { Trophy, Heart } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const LANG_LABELS: Record<string, { label: string; emoji: string; color: string }> = {
  words: { label: 'Words of Affirmation', emoji: '💬', color: 'bg-sky-100 text-sky-700' },
  service: { label: 'Acts of Service', emoji: '🛠️', color: 'bg-emerald-100 text-emerald-700' },
  time: { label: 'Quality Time', emoji: '⏰', color: 'bg-violet-100 text-violet-700' },
  gifts: { label: 'Gifts', emoji: '🎁', color: 'bg-amber-100 text-amber-700' },
  touch: { label: 'Physical Touch', emoji: '🤗', color: 'bg-rose-100 text-rose-700' },
}

export default function Milestones() {
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loveLanguages, setLoveLanguages] = useState<LoveLanguageInsights | null>(null)
  const session = getSession()!

  useEffect(() => {
    Promise.all([
      api.getMilestones(session.circleId),
      api.getLoveLanguages(session.circleId),
    ]).then(([m, ll]) => {
      setMilestones(m.milestones)
      setLoveLanguages(ll)
    })
  }, [session.circleId])

  const maxCount = Math.max(...(loveLanguages?.overall || []).map((l) => l.count), 1)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-warm-800 mb-1 flex items-center gap-2">
          <Trophy size={20} className="text-amber-500" /> Milestones & Insights
        </h2>
        <p className="text-sm text-warm-500">Celebrate how far you've come.</p>
      </div>

      {loveLanguages && loveLanguages.overall.length > 0 && (
        <div className="bg-gradient-to-br from-rose-50 to-violet-50 rounded-2xl p-5 border border-rose-100">
          <h3 className="text-sm font-semibold text-warm-700 mb-1 flex items-center gap-2">
            <Heart size={14} className="text-rose-500" /> Love Language Profile
          </h3>
          <p className="text-xs text-warm-400 mb-4">Based on the credits you've given each other</p>
          <div className="space-y-3">
            {loveLanguages.overall.map((ll) => {
              const info = LANG_LABELS[ll.love_language] || { label: ll.love_language, emoji: '❓', color: 'bg-warm-100 text-warm-700' }
              const pct = Math.round((ll.count / maxCount) * 100)
              return (
                <div key={ll.love_language}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-warm-700">{info.emoji} {info.label}</span>
                    <span className="text-xs text-warm-500">{ll.count} credits</span>
                  </div>
                  <div className="h-2.5 bg-white/60 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${info.color} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {loveLanguages.by_member.length > 0 && (
            <div className="mt-4 pt-4 border-t border-rose-100">
              <p className="text-xs text-warm-500 mb-2">Top love language by person:</p>
              {(() => {
                const byPerson: Record<string, { name: string; lang: string; count: number }> = {}
                for (const entry of loveLanguages.by_member) {
                  if (!byPerson[entry.for_member_id] || entry.count > byPerson[entry.for_member_id].count) {
                    byPerson[entry.for_member_id] = { name: entry.for_name, lang: entry.love_language, count: entry.count }
                  }
                }
                return Object.values(byPerson).map((p) => {
                  const info = LANG_LABELS[p.lang]
                  return (
                    <p key={p.name} className="text-sm text-warm-700">
                      <span className="font-medium">{p.name}</span> responds most to {info?.emoji} {info?.label}
                    </p>
                  )
                })
              })()}
            </div>
          )}
        </div>
      )}

      {loveLanguages && loveLanguages.overall.length === 0 && (
        <div className="bg-rose-50 rounded-2xl p-5 border border-rose-100 text-center">
          <Heart size={24} className="text-rose-300 mx-auto mb-2" />
          <p className="text-sm text-rose-600">Tag credits with love languages to see your profile!</p>
          <p className="text-xs text-rose-400 mt-1">When giving credit, select a love language to build insights.</p>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-warm-700 mb-3">Milestones Achieved</h3>
        {milestones.length === 0 && (
          <div className="text-center py-8">
            <div className="text-4xl mb-2">🏆</div>
            <p className="text-warm-400 text-sm">Keep going — milestones unlock as you use the app!</p>
          </div>
        )}
        <div className="space-y-3">
          {milestones.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl p-4 border border-amber-100 flex items-center gap-4">
              <div className="text-3xl">{m.icon}</div>
              <div className="flex-1">
                <h4 className="font-semibold text-warm-800 text-sm">{m.title}</h4>
                <p className="text-xs text-warm-500">{m.description}</p>
              </div>
              <span className="text-[10px] text-warm-400">
                {formatDistanceToNow(new Date(m.achieved_at + 'Z'), { addSuffix: true })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
