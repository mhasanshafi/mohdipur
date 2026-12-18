-- Vendor-saved product drafts and Product History support.
CREATE TABLE IF NOT EXISTS vendor_product_drafts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 vendor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 description TEXT,
 price REAL NOT NULL CHECK(price>0),
 stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0),
 image_url TEXT,
 category TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vendor_product_drafts_vendor_updated
 ON vendor_product_drafts(vendor_id,updated_at DESC,id DESC);
