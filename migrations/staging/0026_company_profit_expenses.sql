-- OnlineBazar Company Profit & Loss: manually recorded operating expenses.
-- Expense rows are soft-deleted; create/update/delete activity is retained for audit.
CREATE TABLE IF NOT EXISTS company_expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  expense_date TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('hosting','marketing','salary','office_rent','software','bank_charges','transport','utilities','tax','refund_adjustment','other')),
  amount REAL NOT NULL CHECK(amount>0),
  description TEXT NOT NULL,
  reference TEXT,
  created_by INTEGER NOT NULL REFERENCES users(id),
  updated_by INTEGER REFERENCES users(id),
  deleted_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_company_expenses_active_date ON company_expenses(deleted_at,expense_date DESC,id DESC);
CREATE TABLE IF NOT EXISTS company_expense_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  expense_id INTEGER NOT NULL REFERENCES company_expenses(id),
  actor_user_id INTEGER NOT NULL REFERENCES users(id),
  action TEXT NOT NULL CHECK(action IN ('created','updated','deleted')),
  before_json TEXT,
  after_json TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_company_expense_audit_expense ON company_expense_audit(expense_id,occurred_at DESC);
