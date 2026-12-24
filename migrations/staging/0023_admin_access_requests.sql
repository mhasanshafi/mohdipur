-- Additional Admin permission request workflow.
-- Apply to Staging D1 only after backup and schema preflight.
CREATE TABLE IF NOT EXISTS admin_access_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_super_admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_permissions_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_access_requests_parent_status
  ON admin_access_requests(parent_super_admin_id,status,created_at);
CREATE INDEX IF NOT EXISTS idx_admin_access_requests_requester_status
  ON admin_access_requests(requester_admin_id,status,created_at);
