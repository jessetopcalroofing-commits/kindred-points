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

  getCredits: (circleId: string) =>
    request<{ credits: Credit[] }>(`/credits/${circleId}`),

  addCredit: (data: { circle_id: string; from_member_id: string; for_member_id: string; category: string; description: string }) =>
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

export interface Stats {
  members: Member[]
  total_credits: number
  total_points: number
  streaks: Array<{ member_id: string; name: string; avatar_emoji: string; current_streak: number; best_streak: number }>
  activity: Array<{ day: string; count: number }>
}
