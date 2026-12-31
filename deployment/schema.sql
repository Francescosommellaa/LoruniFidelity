-- TEST-only synthetic dataset. Production member data needs a separate reviewed schema.
CREATE TABLE IF NOT EXISTS demo_state (
  id INTEGER PRIMARY KEY CHECK(id=1),
  revision INTEGER NOT NULL CHECK(revision>=0),
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
