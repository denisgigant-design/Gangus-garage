CREATE TABLE IF NOT EXISTS quotes (
  reference TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  service TEXT NOT NULL, vehicle TEXT NOT NULL, condition TEXT NOT NULL, name TEXT NOT NULL,
  phone TEXT NOT NULL, preferred_day TEXT NOT NULL, notes TEXT NOT NULL
);
