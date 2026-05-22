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

// ── Credits ──

app.post('/api/credits', async (c) => {
  const { circle_id, from_member_id, for_member_id, category, description, points } = await c.req.json()
  const creditId = uid()
  const tierPoints = points || { small: 1, medium: 3, big: 5, epic: 10 }[category as string] || 1

  await c.env.DB.batch([
    c.env.DB.prepare(
      'INSERT INTO credits (id, circle_id, from_member_id, for_member_id, category, description, points) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(creditId, circle_id, from_member_id, for_member_id, category, description, tierPoints),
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
