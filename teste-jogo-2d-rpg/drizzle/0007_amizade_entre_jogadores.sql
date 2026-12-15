CREATE TABLE friend_requests (
  id TEXT PRIMARY KEY,
  from_player TEXT NOT NULL,
  to_player TEXT NOT NULL,
  from_hero TEXT NOT NULL,
  from_name TEXT NOT NULL,
  to_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE friendships (
  id TEXT PRIMARY KEY,
  player_a TEXT NOT NULL,
  player_b TEXT NOT NULL,
  hero_a TEXT NOT NULL,
  hero_b TEXT NOT NULL,
  name_a TEXT NOT NULL,
  name_b TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
