CREATE TABLE companies (
  id TEXT NOT NULL PRIMARY KEY,
  business_name TEXT NOT NULL,
  tax_id TEXT NOT NULL UNIQUE,
  company_type TEXT NOT NULL
    CHECK (company_type IN ('requester', 'supplier', 'both')),
  address TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE users (
  id TEXT NOT NULL PRIMARY KEY,
  company_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('requester', 'supplier', 'admin')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (id, company_id),
  FOREIGN KEY (company_id) REFERENCES companies (id)
) STRICT;

CREATE TABLE auctions (
  id TEXT NOT NULL PRIMARY KEY,
  requester_company_id TEXT NOT NULL,
  requester_user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  ceiling_price_minor INTEGER NOT NULL CHECK (ceiling_price_minor > 0),
  minimum_decrement_minor INTEGER NOT NULL CHECK (minimum_decrement_minor > 0),
  currency_code TEXT NOT NULL DEFAULT 'PEN',
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  status TEXT NOT NULL
    CHECK (status IN ('draft', 'scheduled', 'open', 'closed', 'cancelled')),
  current_lowest_offer_minor INTEGER
    CHECK (
      current_lowest_offer_minor IS NULL
      OR current_lowest_offer_minor >= 0
    ),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    julianday(starts_at) IS NOT NULL
    AND julianday(ends_at) IS NOT NULL
    AND julianday(ends_at) > julianday(starts_at)
  ),
  FOREIGN KEY (requester_company_id) REFERENCES companies (id),
  FOREIGN KEY (requester_user_id) REFERENCES users (id),
  FOREIGN KEY (requester_user_id, requester_company_id)
    REFERENCES users (id, company_id)
) STRICT;

CREATE TABLE auction_participants (
  auction_id TEXT NOT NULL,
  supplier_company_id TEXT NOT NULL,
  anonymous_number INTEGER NOT NULL CHECK (anonymous_number > 0),
  joined_at TEXT NOT NULL,
  PRIMARY KEY (auction_id, supplier_company_id),
  UNIQUE (auction_id, anonymous_number),
  FOREIGN KEY (auction_id) REFERENCES auctions (id),
  FOREIGN KEY (supplier_company_id) REFERENCES companies (id)
) STRICT;

CREATE TABLE bids (
  id TEXT NOT NULL PRIMARY KEY,
  auction_id TEXT NOT NULL,
  supplier_company_id TEXT NOT NULL,
  bidder_user_id TEXT NOT NULL,
  bid_sequence INTEGER NOT NULL CHECK (bid_sequence > 0),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency_code TEXT NOT NULL DEFAULT 'PEN',
  created_at TEXT NOT NULL,
  UNIQUE (auction_id, bid_sequence),
  UNIQUE (id, auction_id, supplier_company_id),
  FOREIGN KEY (auction_id) REFERENCES auctions (id),
  FOREIGN KEY (supplier_company_id) REFERENCES companies (id),
  FOREIGN KEY (bidder_user_id) REFERENCES users (id),
  FOREIGN KEY (bidder_user_id, supplier_company_id)
    REFERENCES users (id, company_id),
  FOREIGN KEY (auction_id, supplier_company_id)
    REFERENCES auction_participants (auction_id, supplier_company_id)
) STRICT;

CREATE TRIGGER bids_are_immutable
BEFORE UPDATE ON bids
BEGIN
  SELECT RAISE(ABORT, 'bids cannot be updated');
END;

CREATE TABLE auction_results (
  id TEXT NOT NULL PRIMARY KEY,
  auction_id TEXT NOT NULL UNIQUE,
  winning_bid_id TEXT,
  winner_company_id TEXT,
  final_price_minor INTEGER
    CHECK (final_price_minor IS NULL OR final_price_minor > 0),
  savings_minor INTEGER CHECK (savings_minor IS NULL OR savings_minor >= 0),
  closed_at TEXT NOT NULL,
  result_status TEXT NOT NULL CHECK (result_status IN ('awarded', 'no_bids')),
  CHECK (
    (
      result_status = 'awarded'
      AND winning_bid_id IS NOT NULL
      AND winner_company_id IS NOT NULL
      AND final_price_minor IS NOT NULL
    )
    OR (
      result_status = 'no_bids'
      AND winning_bid_id IS NULL
      AND winner_company_id IS NULL
      AND final_price_minor IS NULL
      AND savings_minor IS NULL
    )
  ),
  FOREIGN KEY (auction_id) REFERENCES auctions (id),
  FOREIGN KEY (winning_bid_id, auction_id, winner_company_id)
    REFERENCES bids (id, auction_id, supplier_company_id),
  FOREIGN KEY (winner_company_id) REFERENCES companies (id)
) STRICT;

CREATE TABLE audit_logs (
  id TEXT NOT NULL PRIMARY KEY,
  auction_id TEXT,
  actor_user_id TEXT,
  actor_company_id TEXT,
  action TEXT NOT NULL,
  details_json TEXT
    CHECK (details_json IS NULL OR json_valid(details_json)),
  created_at TEXT NOT NULL,
  FOREIGN KEY (auction_id) REFERENCES auctions (id),
  FOREIGN KEY (actor_user_id) REFERENCES users (id),
  FOREIGN KEY (actor_company_id) REFERENCES companies (id)
) STRICT;

CREATE INDEX idx_users_company_id
  ON users (company_id);

CREATE INDEX idx_auctions_requester_company_status
  ON auctions (requester_company_id, status);

CREATE INDEX idx_auctions_status_ends_at
  ON auctions (status, ends_at);

CREATE INDEX idx_auction_participants_supplier_company
  ON auction_participants (supplier_company_id);

CREATE INDEX idx_bids_supplier_created_at
  ON bids (supplier_company_id, created_at);

CREATE INDEX idx_audit_logs_auction_created_at
  ON audit_logs (auction_id, created_at);
