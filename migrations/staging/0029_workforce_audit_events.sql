CREATE TABLE IF NOT EXISTS workforce_audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_type TEXT NOT NULL CHECK(actor_type IN ('admin','staff','system')),
  actor_id INTEGER,
  actor_label TEXT NOT NULL,
  subject_type TEXT NOT NULL CHECK(subject_type IN ('staff','admin')),
  subject_id INTEGER,
  subject_label TEXT NOT NULL,
  subject_role TEXT,
  action TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  metadata_json TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_workforce_audit_subject_time
  ON workforce_audit_events(subject_type,subject_id,occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_workforce_audit_action_time
  ON workforce_audit_events(action,occurred_at DESC);
