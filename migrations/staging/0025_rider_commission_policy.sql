-- OnlineBazar Rider Commission Policy v1.
-- This migration activates the new policy at migration time. Existing commission rows are never rewritten.
CREATE TABLE IF NOT EXISTS rider_commission_policies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  policy_version TEXT NOT NULL UNIQUE,
  effective_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  base_commission_amount REAL NOT NULL CHECK(base_commission_amount>=0),
  distance_slabs_json TEXT NOT NULL,
  weekly_bonus_json TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO rider_commission_policies
  (policy_version,base_commission_amount,distance_slabs_json,weekly_bonus_json,is_active)
VALUES
  ('OB-RIDER-2026-01',20,
   '[{"max_km":2,"addon":0},{"max_km":5,"addon":5},{"max_km":8,"addon":10},{"max_km":12,"addon":15},{"max_km":null,"addon":20}]',
   '[{"deliveries":10,"bonus":50},{"deliveries":20,"bonus":125},{"deliveries":35,"bonus":250}]',
   1);

CREATE TABLE IF NOT EXISTS delivery_commission_details (
  commission_id INTEGER PRIMARY KEY REFERENCES delivery_commissions(id) ON DELETE CASCADE,
  policy_version TEXT NOT NULL,
  base_commission_amount REAL NOT NULL CHECK(base_commission_amount>=0),
  distance_km REAL,
  distance_addon_amount REAL NOT NULL DEFAULT 0 CHECK(distance_addon_amount>=0),
  distance_source TEXT,
  distance_verified_by INTEGER REFERENCES users(id),
  distance_verified_at TEXT,
  distance_status TEXT NOT NULL DEFAULT 'review' CHECK(distance_status IN ('review','verified')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_delivery_commission_details_policy
  ON delivery_commission_details(policy_version,distance_status);

CREATE TABLE IF NOT EXISTS rider_weekly_bonuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_man_id INTEGER NOT NULL REFERENCES users(id),
  week_start TEXT NOT NULL,
  week_end TEXT NOT NULL,
  completed_deliveries INTEGER NOT NULL CHECK(completed_deliveries>=10),
  bonus_amount REAL NOT NULL CHECK(bonus_amount IN (50,125,250)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','paid')),
  approved_by_admin_id INTEGER REFERENCES users(id),
  approved_at TEXT,
  rejection_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(delivery_man_id,week_start)
);
CREATE INDEX IF NOT EXISTS idx_rider_weekly_bonuses_status
  ON rider_weekly_bonuses(status,week_start DESC);

CREATE TABLE IF NOT EXISTS rider_weekly_bonus_payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_man_id INTEGER NOT NULL REFERENCES users(id),
  bonus_id INTEGER NOT NULL UNIQUE REFERENCES rider_weekly_bonuses(id),
  amount REAL NOT NULL CHECK(amount>0),
  payment_method TEXT NOT NULL,
  transaction_reference TEXT NOT NULL,
  paid_by_admin_id INTEGER NOT NULL REFERENCES users(id),
  paid_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_rider_weekly_bonus_payouts_rider
  ON rider_weekly_bonus_payouts(delivery_man_id,paid_at DESC);
