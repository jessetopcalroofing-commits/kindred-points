-- Love language tag on credits
ALTER TABLE credits ADD COLUMN love_language TEXT;

-- Daily gratitude entries
CREATE TABLE IF NOT EXISTS gratitudes (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  member_id TEXT NOT NULL REFERENCES members(id),
  for_member_id TEXT NOT NULL REFERENCES members(id),
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gratitudes_circle ON gratitudes(circle_id);
CREATE INDEX IF NOT EXISTS idx_gratitudes_date ON gratitudes(created_at);

-- Mood check-ins
CREATE TABLE IF NOT EXISTS moods (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  member_id TEXT NOT NULL REFERENCES members(id),
  mood TEXT NOT NULL,
  energy INTEGER NOT NULL DEFAULT 3,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_moods_circle ON moods(circle_id);
CREATE INDEX IF NOT EXISTS idx_moods_member ON moods(member_id);

-- Challenges
CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  love_language TEXT,
  difficulty TEXT NOT NULL DEFAULT 'easy',
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS challenge_completions (
  id TEXT PRIMARY KEY,
  challenge_id TEXT NOT NULL REFERENCES challenges(id),
  member_id TEXT NOT NULL REFERENCES members(id),
  note TEXT,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(challenge_id, member_id)
);

-- Milestones
CREATE TABLE IF NOT EXISTS milestones (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  achieved_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_milestones_circle ON milestones(circle_id);
