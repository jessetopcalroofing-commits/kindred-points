-- Circles (relationship groups)
CREATE TABLE IF NOT EXISTS circles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL DEFAULT 'couple',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Members of circles
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  name TEXT NOT NULL,
  email TEXT,
  avatar_emoji TEXT NOT NULL DEFAULT '😊',
  role TEXT NOT NULL DEFAULT 'member',
  total_given INTEGER NOT NULL DEFAULT 0,
  total_received INTEGER NOT NULL DEFAULT 0,
  pin TEXT,
  joined_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_members_circle ON members(circle_id);
CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);

-- Credits (acts of kindness)
CREATE TABLE IF NOT EXISTS credits (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  from_member_id TEXT NOT NULL REFERENCES members(id),
  for_member_id TEXT NOT NULL REFERENCES members(id),
  category TEXT NOT NULL DEFAULT 'small',
  description TEXT NOT NULL,
  points INTEGER NOT NULL,
  confirmed INTEGER NOT NULL DEFAULT 0,
  reaction_emoji TEXT,
  reaction_note TEXT,
  pinned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_credits_circle ON credits(circle_id);
CREATE INDEX IF NOT EXISTS idx_credits_from ON credits(from_member_id);
CREATE INDEX IF NOT EXISTS idx_credits_for ON credits(for_member_id);
CREATE INDEX IF NOT EXISTS idx_credits_created ON credits(created_at);

-- IOUs (promises)
CREATE TABLE IF NOT EXISTS ious (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  from_member_id TEXT NOT NULL REFERENCES members(id),
  for_member_id TEXT NOT NULL REFERENCES members(id),
  promise TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'medium',
  points INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  due_date TEXT,
  fulfilled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ious_circle ON ious(circle_id);

-- Streaks
CREATE TABLE IF NOT EXISTS streaks (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  member_id TEXT NOT NULL REFERENCES members(id),
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_active TEXT,
  UNIQUE(circle_id, member_id)
);
