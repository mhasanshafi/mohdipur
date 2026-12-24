-- Ensure the current Super Admin audit table exists for admin lifecycle and access-request reviews.
-- Safe for databases where the table was already provisioned by an earlier baseline.
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  performed_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_target_created
  ON admin_audit_log(target_user_id,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_actor_created
  ON admin_audit_log(performed_by,created_at DESC,id DESC);
