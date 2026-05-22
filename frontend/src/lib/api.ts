const BASE = import.meta.env.DEV ? '/api' : 'https://relationship-credits-api.jessepelayo.workers.dev/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }))
    throw new Error((err as { error: string }).error || 'Request failed')
  }
  return res.json()
}

export const api = {
  createCircle: (data: { name: string; type: string; creator_name: string; creator_emoji: string }) =>
    request<{ circle: Circle; member: Member }>('/circles', { method: 'POST', body: JSON.stringify(data) }),

  joinCircle: (data: { invite_code: string; name: string; avatar_emoji: string }) =>
    request<{ circle: Circle; member: Member }>('/circles/join', { method: 'POST', body: JSON.stringify(data) }),

  getCircle: (id: string) =>
    request<{ circle: Circle; members: Member[] }>(`/circles/${id}`),

  lookupCircle: (code: string) =>
    request<{ circle: { id: string; name: string; type: string }; members: Array<{ id: string; name: string; avatar_emoji: string; role: string }> }>(`/circles/lookup/${code}`),

  updateCircle: (id: string, data: { name?: string; type?: string }) =>
    request<{ circle: Circle }>(`/circles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteCircle: (id: string) =>
    request<{ ok: boolean }>(`/circles/${id}`, { method: 'DELETE' }),

  getCredits: (circleId: string) =>
    request<{ credits: Credit[] }>(`/credits/${circleId}`),

  addCredit: (data: { circle_id: string; from_member_id: string; for_member_id: string; category: string; description: string; love_language?: string }) =>
    request<{ id: string; points: number }>('/credits', { method: 'POST', body: JSON.stringify(data) }),

  confirmCredit: (id: string, reaction_emoji?: string, reaction_note?: string) =>
    request<{ ok: boolean }>(`/credits/${id}/confirm`, { method: 'PUT', body: JSON.stringify({ reaction_emoji, reaction_note }) }),

  pinCredit: (id: string) =>
    request<{ ok: boolean }>(`/credits/${id}/pin`, { method: 'PUT', body: JSON.stringify({}) }),

  getIOUs: (circleId: string, status = 'pending') =>
    request<{ ious: IOU[] }>(`/ious/${circleId}?status=${status}`),

  addIOU: (data: { circle_id: string; from_member_id: string; for_member_id: string; promise: string; category: string; due_date?: string }) =>
    request<{ id: string; points: number }>('/ious', { method: 'POST', body: JSON.stringify(data) }),

  fulfillIOU: (id: string) =>
    request<{ ok: boolean; credit_id: string }>(`/ious/${id}/fulfill`, { method: 'PUT', body: JSON.stringify({}) }),

  getStats: (circleId: string) =>
    request<Stats>(`/stats/${circleId}`),

  // Gratitude
  addGratitude: (data: { circle_id: string; member_id: string; for_member_id: string; message: string }) =>
    request<{ id: string }>('/gratitudes', { method: 'POST', body: JSON.stringify(data) }),

  getGratitudes: (circleId: string) =>
    request<{ gratitudes: Gratitude[] }>(`/gratitudes/${circleId}`),

  // Moods
  addMood: (data: { circle_id: string; member_id: string; mood: string; energy: number; note?: string }) =>
    request<{ id: string }>('/moods', { method: 'POST', body: JSON.stringify(data) }),

  getMoods: (circleId: string) =>
    request<{ moods: Mood[] }>(`/moods/${circleId}`),

  getTodayMoods: (circleId: string) =>
    request<{ moods: Mood[] }>(`/moods/${circleId}/today`),

  // Challenges
  generateChallenge: (circleId: string) =>
    request<{ challenge: Challenge }>(`/challenges/${circleId}/generate`, { method: 'POST', body: '{}' }),

  getChallenges: (circleId: string) =>
    request<{ challenges: Challenge[] }>(`/challenges/${circleId}`),

  completeChallenge: (id: string, member_id: string, note?: string) =>
    request<{ ok: boolean }>(`/challenges/${id}/complete`, { method: 'POST', body: JSON.stringify({ member_id, note }) }),

  // Love Languages
  getLoveLanguages: (circleId: string) =>
    request<LoveLanguageInsights>(`/love-languages/${circleId}`),

  // Milestones
  getMilestones: (circleId: string) =>
    request<{ milestones: Milestone[] }>(`/milestones/${circleId}`),
}

export interface Circle {
  id: string
  name: string
  invite_code: string
  type: string
  created_at: string
}

export interface Member {
  id: string
  circle_id: string
  name: string
  email?: string
  avatar_emoji: string
  role: string
  total_given: number
  total_received: number
  joined_at: string
}

export interface Credit {
  id: string
  circle_id: string
  from_member_id: string
  for_member_id: string
  from_name: string
  from_emoji: string
  for_name: string
  for_emoji: string
  category: string
  description: string
  points: number
  confirmed: number
  reaction_emoji?: string
  reaction_note?: string
  love_language?: string
  pinned: number
  created_at: string
}

export interface IOU {
  id: string
  circle_id: string
  from_member_id: string
  for_member_id: string
  from_name: string
  from_emoji: string
  for_name: string
  for_emoji: string
  promise: string
  category: string
  points: number
  status: string
  due_date?: string
  created_at: string
}

export interface Gratitude {
  id: string
  circle_id: string
  member_id: string
  for_member_id: string
  member_name: string
  member_emoji: string
  for_name: string
  for_emoji: string
  message: string
  created_at: string
}

export interface Mood {
  id: string
  circle_id: string
  member_id: string
  name: string
  avatar_emoji: string
  mood: string
  energy: number
  note?: string
  created_at: string
}

export interface Challenge {
  id: string
  circle_id: string
  title: string
  description: string
  love_language?: string
  difficulty: string
  started_at: string
  expires_at: string
  status: string
  completions?: number
}

export interface Milestone {
  id: string
  circle_id: string
  type: string
  title: string
  description: string
  icon: string
  achieved_at: string
}

export interface LoveLanguageInsights {
  by_member: Array<{ love_language: string; count: number; total_points: number; for_member_id: string; for_name: string }>
  overall: Array<{ love_language: string; count: number }>
}

export interface Stats {
  members: Member[]
  total_credits: number
  total_points: number
  streaks: Array<{ member_id: string; name: string; avatar_emoji: string; current_streak: number; best_streak: number }>
  activity: Array<{ day: string; count: number }>
}
