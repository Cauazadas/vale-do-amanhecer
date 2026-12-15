CREATE TABLE change_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  area_id TEXT NOT NULL,
  area_name TEXT NOT NULL,
  pos_x INTEGER NOT NULL,
  pos_y INTEGER NOT NULL,
  quest_stage INTEGER NOT NULL,
  objective TEXT NOT NULL,
  hero_name TEXT NOT NULL,
  hero_level INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  completed_at INTEGER
);
