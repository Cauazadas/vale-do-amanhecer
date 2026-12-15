ALTER TABLE online_presence ADD COLUMN bag_slots INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE online_presence ADD COLUMN spouse_name TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE marriage_proposals (
  id TEXT PRIMARY KEY,
  from_player TEXT NOT NULL,
  to_player TEXT NOT NULL,
  from_hero TEXT NOT NULL,
  from_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  marriage_id TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE marriages (
  id TEXT PRIMARY KEY,
  player_a TEXT NOT NULL,
  player_b TEXT NOT NULL,
  hero_a TEXT NOT NULL,
  hero_b TEXT NOT NULL,
  name_a TEXT NOT NULL,
  name_b TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_merge',
  pool TEXT NOT NULL DEFAULT '{}',
  version INTEGER NOT NULL DEFAULT 0,
  merge_a TEXT,
  merge_b TEXT,
  settlement_a TEXT,
  settlement_b TEXT,
  claimed_a INTEGER NOT NULL DEFAULT 0,
  claimed_b INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
