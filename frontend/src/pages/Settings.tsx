import { useEffect, useState } from 'react'
import { api, type Circle, type Member } from '../lib/api'
import { getSession, clearSession, setSession } from '../lib/storage'
import { useNavigate } from 'react-router-dom'
import { Copy, Check, LogOut, Users, Pencil, Trash2, PlusCircle, Save, X } from 'lucide-react'

const EMOJIS = ['😊', '😎', '🥰', '🌟', '🔥', '💪', '🦋', '🌈', '🎯', '🍀', '🐻', '🦊']

export default function Settings() {
  const [circle, setCircle] = useState<Circle | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editType, setEditType] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showNewCircle, setShowNewCircle] = useState(false)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState('couple')
  const [newCreatorName, setNewCreatorName] = useState('')
  const [newEmoji, setNewEmoji] = useState('😊')
  const [loading, setLoading] = useState(false)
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

  function startEdit() {
    if (!circle) return
    setEditName(circle.name)
    setEditType(circle.type)
    setEditing(true)
  }

  async function saveEdit() {
    if (!circle || !editName.trim()) return
    setLoading(true)
    try {
      const { circle: updated } = await api.updateCircle(circle.id, { name: editName.trim(), type: editType })
      setCircle(updated)
      setEditing(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!circle) return
    setLoading(true)
    try {
      await api.deleteCircle(circle.id)
      clearSession()
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateNew() {
    if (!newName.trim() || !newCreatorName.trim()) return
    setLoading(true)
    try {
      const { circle: c, member } = await api.createCircle({
        name: newName.trim(),
        type: newType,
        creator_name: newCreatorName.trim(),
        creator_emoji: newEmoji,
      })
      setSession({ circleId: c.id, memberId: member.id, memberName: newCreatorName.trim() })
      navigate('/dashboard')
      window.location.reload()
    } finally {
      setLoading(false)
    }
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
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-warm-700 flex items-center gap-2">
            <Users size={16} /> Circle Details
          </h3>
          {!editing && (
            <button onClick={startEdit} className="text-warm-400 hover:text-violet-600 transition-colors">
              <Pencil size={16} />
            </button>
          )}
        </div>

        {editing ? (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-warm-500 mb-1">Circle Name</label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-warm-200 bg-warm-50 focus:outline-none focus:ring-2 focus:ring-violet-400 text-warm-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-warm-500 mb-1">Type</label>
              <div className="flex gap-2">
                {(['couple', 'family', 'friends'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setEditType(t)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${
                      editType === t
                        ? 'bg-violet-600 text-white'
                        : 'bg-warm-100 border border-warm-200 text-warm-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={saveEdit}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-1.5 bg-violet-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-50"
              >
                <Save size={14} /> Save
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-4 py-2.5 rounded-xl text-sm text-warm-500 bg-warm-100 hover:bg-warm-200 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-warm-500">Name</span>
              <span className="text-sm text-warm-700 font-medium">{circle.name}</span>
            </div>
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
        )}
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

      <div className="bg-white rounded-2xl p-5 border border-warm-100">
        <h3 className="text-sm font-semibold text-warm-700 mb-3 flex items-center gap-2">
          <PlusCircle size={16} /> Switch or Create Circle
        </h3>

        {!showNewCircle ? (
          <button
            onClick={() => { setShowNewCircle(true); setNewCreatorName(session.memberName) }}
            className="w-full bg-violet-50 hover:bg-violet-100 text-violet-700 py-3 rounded-xl text-sm font-medium transition-colors border border-violet-200"
          >
            Create a New Circle
          </button>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-warm-500 mb-1">Your Name</label>
              <input
                value={newCreatorName}
                onChange={(e) => setNewCreatorName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-warm-200 bg-warm-50 focus:outline-none focus:ring-2 focus:ring-violet-400 text-warm-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-warm-500 mb-1">Avatar</label>
              <div className="flex flex-wrap gap-1.5">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setNewEmoji(e)}
                    className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all ${
                      newEmoji === e ? 'bg-violet-100 ring-2 ring-violet-400 scale-110' : 'bg-warm-100 hover:bg-warm-200'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-warm-500 mb-1">Circle Name</label>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Jesse & Alex"
                className="w-full px-3 py-2.5 rounded-xl border border-warm-200 bg-warm-50 focus:outline-none focus:ring-2 focus:ring-violet-400 text-warm-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-warm-500 mb-1">Type</label>
              <div className="flex gap-2">
                {(['couple', 'family', 'friends'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setNewType(t)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${
                      newType === t ? 'bg-violet-600 text-white' : 'bg-warm-100 border border-warm-200 text-warm-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCreateNew}
                disabled={loading || !newName.trim() || !newCreatorName.trim()}
                className="flex-1 bg-violet-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Circle'}
              </button>
              <button
                onClick={() => setShowNewCircle(false)}
                className="px-4 py-2.5 rounded-xl text-sm text-warm-500 bg-warm-100 hover:bg-warm-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <button
          onClick={handleLeave}
          className="w-full flex items-center justify-center gap-2 bg-white hover:bg-rose-50 text-rose-500 py-3 rounded-2xl border border-rose-200 text-sm font-medium transition-colors"
        >
          <LogOut size={16} /> Leave Circle
        </button>

        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="w-full flex items-center justify-center gap-2 bg-white hover:bg-rose-50 text-rose-400 py-3 rounded-2xl border border-warm-200 text-sm transition-colors"
          >
            <Trash2 size={16} /> Delete Circle
          </button>
        ) : (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
            <p className="text-sm text-rose-700 font-medium mb-1">Are you sure?</p>
            <p className="text-xs text-rose-500 mb-3">This will permanently delete the circle and all its data — credits, gratitudes, challenges, everything. This cannot be undone.</p>
            <div className="flex gap-2">
              <button
                onClick={handleDelete}
                disabled={loading}
                className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-rose-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Deleting...' : 'Yes, Delete Everything'}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2.5 rounded-xl text-sm text-warm-600 bg-white border border-warm-200 hover:bg-warm-100 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
