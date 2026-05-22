import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { setSession } from '../lib/storage'
import { Heart, Users, Sparkles, LogIn } from 'lucide-react'

const EMOJIS = ['😊', '😎', '🥰', '🌟', '🔥', '💪', '🦋', '🌈', '🎯', '🍀', '🐻', '🦊']

type Mode = 'landing' | 'create' | 'join' | 'rejoin'
type LookedUpMember = { id: string; name: string; avatar_emoji: string; role: string }

export default function Home() {
  const [mode, setMode] = useState<Mode>('landing')
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('😊')
  const [circleName, setCircleName] = useState('')
  const [circleType, setCircleType] = useState('couple')
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [lookedUpCircle, setLookedUpCircle] = useState<{ id: string; name: string } | null>(null)
  const [lookedUpMembers, setLookedUpMembers] = useState<LookedUpMember[]>([])
  const [joinMode, setJoinMode] = useState<'pick' | 'new'>('pick')

  useEffect(() => {
    const joinCode = searchParams.get('join')
    if (joinCode) {
      setInviteCode(joinCode.toUpperCase())
      setMode('join')
    }
  }, [searchParams])

  async function handleCreate() {
    if (!name.trim() || !circleName.trim()) return
    setLoading(true)
    setError('')
    try {
      const { circle, member } = await api.createCircle({
        name: circleName, type: circleType, creator_name: name, creator_emoji: emoji,
      })
      setSession({ circleId: circle.id, memberId: member.id, memberName: name })
      navigate('/dashboard')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleLookup() {
    if (!inviteCode.trim()) return
    setLoading(true)
    setError('')
    try {
      const result = await api.lookupCircle(inviteCode)
      setLookedUpCircle(result.circle)
      setLookedUpMembers(result.members)
      setMode('rejoin')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Invalid invite code')
    } finally {
      setLoading(false)
    }
  }

  function handleRejoinAs(member: LookedUpMember) {
    if (!lookedUpCircle) return
    setSession({ circleId: lookedUpCircle.id, memberId: member.id, memberName: member.name })
    navigate('/dashboard')
  }

  async function handleJoinNew() {
    if (!name.trim() || !inviteCode.trim()) return
    setLoading(true)
    setError('')
    try {
      const { circle, member } = await api.joinCircle({
        invite_code: inviteCode, name, avatar_emoji: emoji,
      })
      setSession({ circleId: circle.id, memberId: member.id, memberName: name })
      navigate('/dashboard')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (mode === 'landing') {
    return (
      <div className="min-h-screen bg-warm-50 flex flex-col items-center justify-center px-6">
        <div className="text-center mb-12">
          <div className="text-6xl mb-4">💛</div>
          <h1 className="text-4xl font-bold text-warm-800 mb-3">KindredPoints</h1>
          <p className="text-warm-500 text-lg max-w-sm mx-auto">
            Track the kindness you share. Give credit where love is due.
          </p>
        </div>

        <div className="w-full max-w-sm space-y-3">
          <button
            onClick={() => setMode('create')}
            className="w-full flex items-center justify-center gap-3 bg-violet-600 hover:bg-violet-700 text-white py-4 px-6 rounded-2xl font-medium text-lg transition-colors"
          >
            <Sparkles size={22} />
            Start a Circle
          </button>
          <button
            onClick={() => setMode('join')}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-warm-100 text-warm-700 py-4 px-6 rounded-2xl font-medium text-lg border border-warm-200 transition-colors"
          >
            <Users size={22} />
            Join or Rejoin a Circle
          </button>
        </div>

        <div className="mt-16 flex items-center gap-6 text-warm-400 text-sm">
          <div className="flex items-center gap-1.5"><Heart size={14} /> Couples</div>
          <div className="flex items-center gap-1.5"><Users size={14} /> Families</div>
          <div className="flex items-center gap-1.5"><Sparkles size={14} /> Friends</div>
        </div>
      </div>
    )
  }

  if (mode === 'rejoin' && lookedUpCircle) {
    return (
      <div className="min-h-screen bg-warm-50 flex flex-col items-center justify-center px-6">
        <button
          onClick={() => { setMode('join'); setError(''); setLookedUpCircle(null) }}
          className="absolute top-6 left-6 text-warm-400 hover:text-warm-600 text-sm"
        >
          ← Back
        </button>

        <div className="w-full max-w-sm">
          <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4 mb-6 text-center">
            <p className="text-xs text-violet-500 font-medium">Circle Found</p>
            <p className="text-lg font-bold text-violet-700">{lookedUpCircle.name}</p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 px-4 py-3 rounded-xl mb-4 text-sm">
              {error}
            </div>
          )}

          {joinMode === 'pick' && (
            <>
              <h2 className="text-xl font-bold text-warm-800 mb-1">Welcome back!</h2>
              <p className="text-warm-500 text-sm mb-5">Select your name to rejoin.</p>

              <div className="space-y-2 mb-4">
                {lookedUpMembers.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => handleRejoinAs(m)}
                    className="w-full flex items-center gap-3 bg-white hover:bg-violet-50 border border-warm-200 hover:border-violet-300 rounded-xl p-4 transition-colors text-left"
                  >
                    <span className="text-3xl">{m.avatar_emoji}</span>
                    <div>
                      <p className="font-medium text-warm-800">{m.name}</p>
                      <p className="text-xs text-warm-400 capitalize">{m.role}</p>
                    </div>
                    <LogIn size={18} className="ml-auto text-violet-400" />
                  </button>
                ))}
              </div>

              <div className="border-t border-warm-200 pt-4">
                <button
                  onClick={() => setJoinMode('new')}
                  className="w-full text-sm text-violet-600 hover:text-violet-700 font-medium py-2"
                >
                  I'm new — join as a new member
                </button>
              </div>
            </>
          )}

          {joinMode === 'new' && (
            <>
              <h2 className="text-xl font-bold text-warm-800 mb-1">Join as New Member</h2>
              <p className="text-warm-500 text-sm mb-5">Add yourself to {lookedUpCircle.name}.</p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-warm-700 mb-1.5">Your Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-warm-800"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-warm-700 mb-1.5">Pick Your Avatar</label>
                  <div className="flex flex-wrap gap-2">
                    {EMOJIS.map((e) => (
                      <button
                        key={e}
                        onClick={() => setEmoji(e)}
                        className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all ${
                          emoji === e ? 'bg-violet-100 ring-2 ring-violet-400 scale-110' : 'bg-warm-100 hover:bg-warm-200'
                        }`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleJoinNew}
                  disabled={loading || !name.trim()}
                  className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-4 rounded-2xl font-medium text-lg transition-colors"
                >
                  {loading ? 'Joining...' : 'Join Circle'}
                </button>

                <button
                  onClick={() => setJoinMode('pick')}
                  className="w-full text-sm text-warm-500 hover:text-warm-700 py-2"
                >
                  ← Back to member list
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-warm-50 flex flex-col items-center justify-center px-6">
      <button
        onClick={() => { setMode('landing'); setError('') }}
        className="absolute top-6 left-6 text-warm-400 hover:text-warm-600 text-sm"
      >
        ← Back
      </button>

      <div className="w-full max-w-sm">
        <h2 className="text-2xl font-bold text-warm-800 mb-1">
          {mode === 'create' ? 'Start a Circle' : 'Join or Rejoin'}
        </h2>
        <p className="text-warm-500 mb-8">
          {mode === 'create' ? 'Create a space to track kindness together.' : 'Enter your invite code. Already a member? You\'ll be able to pick your name.'}
        </p>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 px-4 py-3 rounded-xl mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {mode === 'create' && (
            <>
              <div>
                <label className="block text-sm font-medium text-warm-700 mb-1.5">Your Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-warm-800"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-warm-700 mb-1.5">Pick Your Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {EMOJIS.map((e) => (
                    <button
                      key={e}
                      onClick={() => setEmoji(e)}
                      className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all ${
                        emoji === e ? 'bg-violet-100 ring-2 ring-violet-400 scale-110' : 'bg-warm-100 hover:bg-warm-200'
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-warm-700 mb-1.5">Circle Name</label>
                <input
                  value={circleName}
                  onChange={(e) => setCircleName(e.target.value)}
                  placeholder="e.g., Jesse & Alex"
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-warm-800"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-warm-700 mb-1.5">Circle Type</label>
                <div className="flex gap-2">
                  {(['couple', 'family', 'friends'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setCircleType(t)}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium capitalize transition-colors ${
                        circleType === t
                          ? 'bg-violet-600 text-white'
                          : 'bg-white border border-warm-200 text-warm-600 hover:bg-warm-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleCreate}
                disabled={loading}
                className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-4 rounded-2xl font-medium text-lg transition-colors mt-2"
              >
                {loading ? 'Creating...' : 'Create Circle'}
              </button>
            </>
          )}

          {mode === 'join' && (
            <>
              <div>
                <label className="block text-sm font-medium text-warm-700 mb-1.5">Invite Code</label>
                <input
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="e.g., A1B2C3D4"
                  maxLength={8}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 bg-white focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent text-warm-800 uppercase tracking-widest text-center text-lg font-mono"
                />
              </div>

              <button
                onClick={handleLookup}
                disabled={loading || !inviteCode.trim()}
                className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white py-4 rounded-2xl font-medium text-lg transition-colors mt-2"
              >
                {loading ? 'Looking up...' : 'Find My Circle'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
