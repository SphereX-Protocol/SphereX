-- SphereX Cloudflare D1 Schema (SQLite)
-- Apply with:
--   npx wrangler d1 create spherex-db
--   npx wrangler d1 execute spherex-db --file=schema.sql

CREATE TABLE IF NOT EXISTS sphere_state (
  key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS builders (
  handle TEXT PRIMARY KEY,
  address TEXT NOT NULL UNIQUE,
  did TEXT NOT NULL,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  tier INTEGER NOT NULL DEFAULT 0,
  total_earned_usd REAL NOT NULL DEFAULT 0,
  ipfs_cid TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  on_chain_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  sponsor_name TEXT NOT NULL,
  asset_symbol TEXT NOT NULL,
  total_budget REAL NOT NULL,
  remaining_budget REAL NOT NULL,
  min_tier INTEGER NOT NULL DEFAULT 0,
  deadline TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS certificates (
  cert_code TEXT PRIMARY KEY,
  token_id INTEGER NOT NULL,
  recipient_handle TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  issuer_name TEXT NOT NULL,
  ipfs_cid TEXT NOT NULL,
  proof_hash TEXT NOT NULL,
  issued_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_receipts (
  id TEXT PRIMARY KEY,
  opp_id TEXT NOT NULL,
  winner_handle TEXT NOT NULL,
  asset_symbol TEXT NOT NULL,
  amount REAL NOT NULL,
  credential_token_id INTEGER NOT NULL,
  proof_hash TEXT NOT NULL,
  tx_hash TEXT NOT NULL,
  timestamp TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_builders_tier ON builders(tier);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status);
CREATE INDEX IF NOT EXISTS idx_certificates_handle ON certificates(recipient_handle);
CREATE INDEX IF NOT EXISTS idx_receipts_opp ON audit_receipts(opp_id);
