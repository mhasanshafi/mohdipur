-- OnlineBazar Vendor Dashboard completion
-- Apply to Staging D1 after backup. No payment gateway is enabled by this migration.

CREATE TABLE IF NOT EXISTS vendor_inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('stock_in','stock_out','adjustment')),
  quantity_delta INTEGER NOT NULL,
  previous_stock INTEGER NOT NULL CHECK (previous_stock >= 0),
  new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vendor_inventory_movements_vendor_date
  ON vendor_inventory_movements(vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vendor_inventory_movements_product_date
  ON vendor_inventory_movements(product_id, created_at DESC);

CREATE TABLE IF NOT EXISTS vendor_earnings_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  gross_amount REAL NOT NULL CHECK (gross_amount >= 0),
  commission_rate REAL NOT NULL CHECK (commission_rate >= 0 AND commission_rate <= 100),
  commission_amount REAL NOT NULL CHECK (commission_amount >= 0),
  net_amount REAL NOT NULL CHECK (net_amount >= 0),
  earning_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(vendor_id, order_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_vendor_earnings_ledger_vendor_date
  ON vendor_earnings_ledger(vendor_id, earning_date DESC);

CREATE TABLE IF NOT EXISTS vendor_payout_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_key TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  payout_method TEXT NOT NULL CHECK (payout_method IN ('bkash','nagad','rocket','bank')),
  payout_note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','paid','rejected')),
  payment_reference TEXT,
  admin_note TEXT,
  reviewed_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  paid_at TEXT,
  UNIQUE(vendor_id, request_key)
);
CREATE INDEX IF NOT EXISTS idx_vendor_payout_requests_vendor_status
  ON vendor_payout_requests(vendor_id,status,created_at DESC);

CREATE TABLE IF NOT EXISTS vendor_support_tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vendor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  admin_reply TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vendor_support_tickets_vendor_date
  ON vendor_support_tickets(vendor_id,created_at DESC);
