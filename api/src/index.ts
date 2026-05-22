import { Hono } from 'hono'
import { cors } from 'hono/cors'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/*', cors())

function uid(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 16)
}

function inviteCode(): string {
  return crypto.randomUUID().slice(0, 8).toUpperCase()
}

// ── Circles ──

app.post('/api/circles', async (c) => {
  const { name, type, creator_name, creator_emoji } = await c.req.json()
  const circleId = uid()
  const memberId = uid()
  const code = inviteCode()

  await c.env.DB.batch([
    c.env.DB.prepare(
      'INSERT INTO circles (id, name, invite_code, type) VALUES (?, ?, ?, ?)'
    ).bind(circleId, name, code, type || 'couple'),
    c.env.DB.prepare(
      'INSERT INTO members (id, circle_id, name, avatar_emoji, role) VALUES (?, ?, ?, ?, ?)'
    ).bind(memberId, circleId, creator_name, creator_emoji || '😊', 'admin'),
    c.env.DB.prepare(
      'INSERT INTO streaks (id, circle_id, member_id) VALUES (?, ?, ?)'
    ).bind(uid(), circleId, memberId),
  ])

  return c.json({ circle: { id: circleId, name, invite_code: code, type: type || 'couple' }, member: { id: memberId, name: creator_name } })
})

app.get('/api/circles/:id', async (c) => {
  const circle = await c.env.DB.prepare('SELECT * FROM circles WHERE id = ?').bind(c.req.param('id')).first()
  if (!circle) return c.json({ error: 'Not found' }, 404)
  const members = await c.env.DB.prepare('SELECT * FROM members WHERE circle_id = ?').bind(c.req.param('id')).all()
  return c.json({ circle, members: members.results })
})

app.get('/api/circles/lookup/:code', async (c) => {
  const circle = await c.env.DB.prepare('SELECT * FROM circles WHERE invite_code = ?').bind(c.req.param('code').toUpperCase()).first()
  if (!circle) return c.json({ error: 'Invalid invite code' }, 404)
  const members = await c.env.DB.prepare('SELECT id, name, avatar_emoji, role FROM members WHERE circle_id = ?').bind(circle.id).all()
  return c.json({ circle: { id: circle.id, name: circle.name, type: circle.type }, members: members.results })
})

app.post('/api/circles/join', async (c) => {
  const { invite_code, name, avatar_emoji } = await c.req.json()
  const circle = await c.env.DB.prepare('SELECT * FROM circles WHERE invite_code = ?').bind(invite_code.toUpperCase()).first()
  if (!circle) return c.json({ error: 'Invalid invite code' }, 404)

  const memberId = uid()
  await c.env.DB.batch([
    c.env.DB.prepare(
      'INSERT INTO members (id, circle_id, name, avatar_emoji, role) VALUES (?, ?, ?, ?, ?)'
    ).bind(memberId, circle.id, name, avatar_emoji || '😊', 'member'),
    c.env.DB.prepare(
      'INSERT INTO streaks (id, circle_id, member_id) VALUES (?, ?, ?)'
    ).bind(uid(), circle.id as string, memberId),
  ])

  return c.json({ circle, member: { id: memberId, name } })
})

app.put('/api/circles/:id', async (c) => {
  const { name, type } = await c.req.json()
  const updates: string[] = []
  const values: unknown[] = []
  if (name) { updates.push('name = ?'); values.push(name) }
  if (type) { updates.push('type = ?'); values.push(type) }
  if (updates.length === 0) return c.json({ error: 'Nothing to update' }, 400)
  values.push(c.req.param('id'))
  await c.env.DB.prepare(`UPDATE circles SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run()
  const circle = await c.env.DB.prepare('SELECT * FROM circles WHERE id = ?').bind(c.req.param('id')).first()
  return c.json({ circle })
})

app.delete('/api/circles/:id', async (c) => {
  const circleId = c.req.param('id')
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM challenge_completions WHERE challenge_id IN (SELECT id FROM challenges WHERE circle_id = ?)').bind(circleId),
    c.env.DB.prepare('DELETE FROM challenges WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM milestones WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM moods WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM gratitudes WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM ious WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM credits WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM streaks WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM members WHERE circle_id = ?').bind(circleId),
    c.env.DB.prepare('DELETE FROM circles WHERE id = ?').bind(circleId),
  ])
  return c.json({ ok: true })
})

// ── Credits ──

app.post('/api/credits', async (c) => {
  const { circle_id, from_member_id, for_member_id, category, description, points, love_language } = await c.req.json()
  const creditId = uid()
  const tierPoints = points || { small: 1, medium: 3, big: 5, epic: 10 }[category as string] || 1

  await c.env.DB.batch([
    c.env.DB.prepare(
      'INSERT INTO credits (id, circle_id, from_member_id, for_member_id, category, description, points, love_language) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(creditId, circle_id, from_member_id, for_member_id, category, description, tierPoints, love_language || null),
    c.env.DB.prepare(
      'UPDATE members SET total_given = total_given + ? WHERE id = ?'
    ).bind(tierPoints, from_member_id),
    c.env.DB.prepare(
      'UPDATE members SET total_received = total_received + ? WHERE id = ?'
    ).bind(tierPoints, for_member_id),
    c.env.DB.prepare(
      `UPDATE streaks SET current_streak = current_streak + 1, last_active = datetime('now'),
       best_streak = MAX(best_streak, current_streak + 1) WHERE circle_id = ? AND member_id = ?`
    ).bind(circle_id, from_member_id),
  ])

  await checkMilestones(c.env.DB, circle_id)
  return c.json({ id: creditId, points: tierPoints })
})

app.get('/api/credits/:circleId', async (c) => {
  const limit = Number(c.req.query('limit') || 50)
  const offset = Number(c.req.query('offset') || 0)

  const credits = await c.env.DB.prepare(`
    SELECT c.*,
      fm.name as from_name, fm.avatar_emoji as from_emoji,
      tm.name as for_name, tm.avatar_emoji as for_emoji
    FROM credits c
    JOIN members fm ON c.from_member_id = fm.id
    JOIN members tm ON c.for_member_id = tm.id
    WHERE c.circle_id = ?
    ORDER BY c.created_at DESC
    LIMIT ? OFFSET ?
  `).bind(c.req.param('circleId'), limit, offset).all()

  return c.json({ credits: credits.results })
})

app.put('/api/credits/:id/confirm', async (c) => {
  const { reaction_emoji, reaction_note } = await c.req.json()
  await c.env.DB.prepare(
    'UPDATE credits SET confirmed = 1, reaction_emoji = ?, reaction_note = ? WHERE id = ?'
  ).bind(reaction_emoji || '❤️', reaction_note || null, c.req.param('id')).run()
  return c.json({ ok: true })
})

app.put('/api/credits/:id/pin', async (c) => {
  await c.env.DB.prepare(
    'UPDATE credits SET pinned = CASE WHEN pinned = 1 THEN 0 ELSE 1 END WHERE id = ?'
  ).bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

// ── IOUs ──

app.post('/api/ious', async (c) => {
  const { circle_id, from_member_id, for_member_id, promise, category, points, due_date } = await c.req.json()
  const iouId = uid()
  const tierPoints = points || { small: 1, medium: 3, big: 5, epic: 10 }[category as string] || 3

  await c.env.DB.prepare(
    'INSERT INTO ious (id, circle_id, from_member_id, for_member_id, promise, category, points, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).bind(iouId, circle_id, from_member_id, for_member_id, promise, category || 'medium', tierPoints, due_date || null).run()

  return c.json({ id: iouId, points: tierPoints })
})

app.get('/api/ious/:circleId', async (c) => {
  const status = c.req.query('status') || 'pending'
  const ious = await c.env.DB.prepare(`
    SELECT i.*,
      fm.name as from_name, fm.avatar_emoji as from_emoji,
      tm.name as for_name, tm.avatar_emoji as for_emoji
    FROM ious i
    JOIN members fm ON i.from_member_id = fm.id
    JOIN members tm ON i.for_member_id = tm.id
    WHERE i.circle_id = ? AND i.status = ?
    ORDER BY i.created_at DESC
  `).bind(c.req.param('circleId'), status).all()
  return c.json({ ious: ious.results })
})

app.put('/api/ious/:id/fulfill', async (c) => {
  const iou = await c.env.DB.prepare('SELECT * FROM ious WHERE id = ?').bind(c.req.param('id')).first()
  if (!iou) return c.json({ error: 'Not found' }, 404)

  const creditId = uid()
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE ious SET status = 'fulfilled', fulfilled_at = datetime('now') WHERE id = ?"
    ).bind(c.req.param('id')),
    c.env.DB.prepare(
      'INSERT INTO credits (id, circle_id, from_member_id, for_member_id, category, description, points) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(creditId, iou.circle_id, iou.from_member_id, iou.for_member_id, iou.category, `Fulfilled: ${iou.promise}`, iou.points),
    c.env.DB.prepare(
      'UPDATE members SET total_given = total_given + ? WHERE id = ?'
    ).bind(iou.points, iou.from_member_id),
    c.env.DB.prepare(
      'UPDATE members SET total_received = total_received + ? WHERE id = ?'
    ).bind(iou.points, iou.for_member_id),
  ])

  return c.json({ ok: true, credit_id: creditId })
})

// ── Gratitude ──

app.post('/api/gratitudes', async (c) => {
  const { circle_id, member_id, for_member_id, message } = await c.req.json()
  const id = uid()
  await c.env.DB.prepare(
    'INSERT INTO gratitudes (id, circle_id, member_id, for_member_id, message) VALUES (?, ?, ?, ?, ?)'
  ).bind(id, circle_id, member_id, for_member_id, message).run()

  await checkMilestones(c.env.DB, circle_id)
  return c.json({ id })
})

app.get('/api/gratitudes/:circleId', async (c) => {
  const gratitudes = await c.env.DB.prepare(`
    SELECT g.*, m.name as member_name, m.avatar_emoji as member_emoji,
      fm.name as for_name, fm.avatar_emoji as for_emoji
    FROM gratitudes g
    JOIN members m ON g.member_id = m.id
    JOIN members fm ON g.for_member_id = fm.id
    WHERE g.circle_id = ?
    ORDER BY g.created_at DESC
    LIMIT 50
  `).bind(c.req.param('circleId')).all()
  return c.json({ gratitudes: gratitudes.results })
})

// ── Mood Check-ins ──

app.post('/api/moods', async (c) => {
  const { circle_id, member_id, mood, energy, note } = await c.req.json()
  const id = uid()
  await c.env.DB.prepare(
    'INSERT INTO moods (id, circle_id, member_id, mood, energy, note) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(id, circle_id, member_id, mood, energy || 3, note || null).run()
  return c.json({ id })
})

app.get('/api/moods/:circleId', async (c) => {
  const moods = await c.env.DB.prepare(`
    SELECT mo.*, m.name, m.avatar_emoji
    FROM moods mo
    JOIN members m ON mo.member_id = m.id
    WHERE mo.circle_id = ?
    ORDER BY mo.created_at DESC
    LIMIT 30
  `).bind(c.req.param('circleId')).all()
  return c.json({ moods: moods.results })
})

app.get('/api/moods/:circleId/today', async (c) => {
  const moods = await c.env.DB.prepare(`
    SELECT mo.*, m.name, m.avatar_emoji
    FROM moods mo
    JOIN members m ON mo.member_id = m.id
    WHERE mo.circle_id = ? AND DATE(mo.created_at) = DATE('now')
    ORDER BY mo.created_at DESC
  `).bind(c.req.param('circleId')).all()
  return c.json({ moods: moods.results })
})

// ── Challenges ──

const CHALLENGE_POOL = [
  { title: 'Words of Affirmation', description: 'Write a heartfelt note or text telling them 3 things you love about them.', love_language: 'words', difficulty: 'easy' },
  { title: 'Surprise Act of Service', description: 'Do one of their chores without being asked — before they notice it needs doing.', love_language: 'service', difficulty: 'easy' },
  { title: 'Quality Time Hour', description: 'Spend one hour together with phones completely put away. Be fully present.', love_language: 'time', difficulty: 'medium' },
  { title: 'Thoughtful Gift', description: "Get them something small that shows you've been paying attention to what they like.", love_language: 'gifts', difficulty: 'medium' },
  { title: 'Physical Connection', description: 'Give a 10-minute massage, hold hands on a walk, or just sit close and be together.', love_language: 'touch', difficulty: 'easy' },
  { title: 'Memory Lane', description: 'Look through old photos together and talk about your favorite shared memories.', love_language: 'time', difficulty: 'easy' },
  { title: 'Cook Their Favorite', description: "Make their favorite meal from scratch — bonus if it's something you've never tried before.", love_language: 'service', difficulty: 'medium' },
  { title: 'Gratitude Flood', description: 'Send 5 separate messages throughout the day — each one a different thing you appreciate about them.', love_language: 'words', difficulty: 'easy' },
  { title: 'Adventure Date', description: 'Plan a date doing something neither of you has done before. Step outside your comfort zone together.', love_language: 'time', difficulty: 'hard' },
  { title: 'Love Letter', description: 'Write a real, handwritten letter about what they mean to you. Give it to them in person.', love_language: 'words', difficulty: 'hard' },
  { title: 'Take Over Their Day', description: 'Handle all their responsibilities for a day so they can fully relax.', love_language: 'service', difficulty: 'hard' },
  { title: 'Wish List Surprise', description: "Pick something from their wish list (or something they mentioned wanting) and make it happen.", love_language: 'gifts', difficulty: 'hard' },
  { title: 'Morning Kindness', description: 'Wake up before them and prepare something that makes their morning easier or happier.', love_language: 'service', difficulty: 'medium' },
  { title: 'Dream Talk', description: 'Have a conversation about your dreams and goals — where you want to be in 5 years, together.', love_language: 'time', difficulty: 'medium' },
  { title: 'Compliment Streak', description: 'Give them a genuine, specific compliment every day for the rest of the week.', love_language: 'words', difficulty: 'medium' },
]

app.post('/api/challenges/:circleId/generate', async (c) => {
  const circleId = c.req.param('circleId')
  const existing = await c.env.DB.prepare(
    "SELECT * FROM challenges WHERE circle_id = ? AND status = 'active'"
  ).bind(circleId).all()

  if ((existing.results?.length || 0) >= 3) {
    return c.json({ error: 'You already have 3 active challenges' }, 400)
  }

  const usedTitles = (existing.results || []).map((e) => (e as { title: string }).title)
  const available = CHALLENGE_POOL.filter((ch) => !usedTitles.includes(ch.title))
  const pick = available[Math.floor(Math.random() * available.length)]

  const id = uid()
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

  await c.env.DB.prepare(
    'INSERT INTO challenges (id, circle_id, title, description, love_language, difficulty, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(id, circleId, pick.title, pick.description, pick.love_language, pick.difficulty, expires).run()

  return c.json({ challenge: { id, ...pick, expires_at: expires, status: 'active' } })
})

app.get('/api/challenges/:circleId', async (c) => {
  const challenges = await c.env.DB.prepare(`
    SELECT ch.*,
      (SELECT COUNT(*) FROM challenge_completions cc WHERE cc.challenge_id = ch.id) as completions
    FROM challenges ch
    WHERE ch.circle_id = ?
    ORDER BY ch.started_at DESC
    LIMIT 20
  `).bind(c.req.param('circleId')).all()
  return c.json({ challenges: challenges.results })
})

app.post('/api/challenges/:id/complete', async (c) => {
  const { member_id, note } = await c.req.json()
  const id = uid()
  await c.env.DB.prepare(
    'INSERT INTO challenge_completions (id, challenge_id, member_id, note) VALUES (?, ?, ?, ?)'
  ).bind(id, c.req.param('id'), member_id, note || null).run()

  const challenge = await c.env.DB.prepare('SELECT * FROM challenges WHERE id = ?').bind(c.req.param('id')).first()
  if (challenge) {
    const completions = await c.env.DB.prepare(
      'SELECT COUNT(*) as count FROM challenge_completions WHERE challenge_id = ?'
    ).bind(c.req.param('id')).first()
    const members = await c.env.DB.prepare(
      'SELECT COUNT(*) as count FROM members WHERE circle_id = ?'
    ).bind(challenge.circle_id).first()
    if (completions && members && (completions.count as number) >= (members.count as number)) {
      await c.env.DB.prepare("UPDATE challenges SET status = 'completed' WHERE id = ?").bind(c.req.param('id')).run()
    }
  }

  return c.json({ ok: true })
})

// ── Love Language Insights ──

app.get('/api/love-languages/:circleId', async (c) => {
  const breakdown = await c.env.DB.prepare(`
    SELECT love_language, COUNT(*) as count, SUM(points) as total_points,
      for_member_id, m.name as for_name
    FROM credits c
    JOIN members m ON c.for_member_id = m.id
    WHERE c.circle_id = ? AND c.love_language IS NOT NULL
    GROUP BY love_language, for_member_id
    ORDER BY count DESC
  `).bind(c.req.param('circleId')).all()

  const overall = await c.env.DB.prepare(`
    SELECT love_language, COUNT(*) as count
    FROM credits
    WHERE circle_id = ? AND love_language IS NOT NULL
    GROUP BY love_language
    ORDER BY count DESC
  `).bind(c.req.param('circleId')).all()

  return c.json({ by_member: breakdown.results, overall: overall.results })
})

// ── Milestones ──

async function checkMilestones(db: D1Database, circleId: string) {
  const [credits, gratitudes, existingMilestones] = await Promise.all([
    db.prepare('SELECT COUNT(*) as count FROM credits WHERE circle_id = ?').bind(circleId).first(),
    db.prepare('SELECT COUNT(*) as count FROM gratitudes WHERE circle_id = ?').bind(circleId).first(),
    db.prepare('SELECT type FROM milestones WHERE circle_id = ?').bind(circleId).all(),
  ])

  const achieved = new Set((existingMilestones.results || []).map((m) => (m as { type: string }).type))
  const creditCount = (credits?.count as number) || 0
  const gratitudeCount = (gratitudes?.count as number) || 0
  const newMilestones: Array<{ type: string; title: string; description: string; icon: string }> = []

  const thresholds = [
    { type: 'credits_1', count: 1, check: creditCount, title: 'First Spark', description: 'Logged your very first credit together!', icon: '✨' },
    { type: 'credits_10', count: 10, check: creditCount, title: 'Getting Warmer', description: '10 credits exchanged — kindness is becoming a habit!', icon: '🔥' },
    { type: 'credits_50', count: 50, check: creditCount, title: 'Half Century', description: '50 credits! You really see each other.', icon: '🌟' },
    { type: 'credits_100', count: 100, check: creditCount, title: 'Kindness Century', description: '100 credits — your love language is generosity.', icon: '💎' },
    { type: 'gratitude_1', count: 1, check: gratitudeCount, title: 'Grateful Heart', description: 'Your first gratitude entry — noticing the good.', icon: '💛' },
    { type: 'gratitude_10', count: 10, check: gratitudeCount, title: 'Gratitude Habit', description: '10 gratitude entries — appreciation is your superpower.', icon: '🌻' },
    { type: 'gratitude_30', count: 30, check: gratitudeCount, title: 'Gratitude Master', description: '30 entries. You don\'t take each other for granted.', icon: '👑' },
  ]

  for (const t of thresholds) {
    if (t.check >= t.count && !achieved.has(t.type)) {
      newMilestones.push({ type: t.type, title: t.title, description: t.description, icon: t.icon })
    }
  }

  for (const m of newMilestones) {
    await db.prepare(
      'INSERT INTO milestones (id, circle_id, type, title, description, icon) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(uid(), circleId, m.type, m.title, m.description, m.icon).run()
  }

  return newMilestones
}

app.get('/api/milestones/:circleId', async (c) => {
  const milestones = await c.env.DB.prepare(
    'SELECT * FROM milestones WHERE circle_id = ? ORDER BY achieved_at DESC'
  ).bind(c.req.param('circleId')).all()
  return c.json({ milestones: milestones.results })
})

// ── Stats ──

app.get('/api/stats/:circleId', async (c) => {
  const circleId = c.req.param('circleId')
  const [members, totalCredits, streaks, recentActivity] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM members WHERE circle_id = ? ORDER BY total_given + total_received DESC').bind(circleId).all(),
    c.env.DB.prepare('SELECT COUNT(*) as count, SUM(points) as total FROM credits WHERE circle_id = ?').bind(circleId).first(),
    c.env.DB.prepare('SELECT s.*, m.name, m.avatar_emoji FROM streaks s JOIN members m ON s.member_id = m.id WHERE s.circle_id = ?').bind(circleId).all(),
    c.env.DB.prepare(`
      SELECT DATE(created_at) as day, COUNT(*) as count
      FROM credits WHERE circle_id = ? AND created_at >= datetime('now', '-30 days')
      GROUP BY DATE(created_at) ORDER BY day
    `).bind(circleId).all(),
  ])

  return c.json({
    members: members.results,
    total_credits: totalCredits?.count || 0,
    total_points: totalCredits?.total || 0,
    streaks: streaks.results,
    activity: recentActivity.results,
  })
})

export default app
