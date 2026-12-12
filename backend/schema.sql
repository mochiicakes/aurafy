-- Aura-fy backend schema (SQLite dialect, meant for Cloudflare D1).
-- Design rule: store as little as possible. No photos, no quiz answers, no IP addresses.
-- Times are UTC, ISO 8601 text. Run with: sqlite3 db.sqlite < backend/schema.sql

PRAGMA foreign_keys = ON;

-- 1. Anonymous reading counter. One row per named counter.
CREATE TABLE IF NOT EXISTS counters (
  name        TEXT PRIMARY KEY,
  value       INTEGER NOT NULL DEFAULT 0 CHECK (value >= 0)
);
INSERT OR IGNORE INTO counters (name, value) VALUES ('readings', 0);

-- 2. People who asked to receive their reading by email.
CREATE TABLE IF NOT EXISTS subscribers (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  email               TEXT NOT NULL UNIQUE COLLATE NOCASE,        -- lower-case, trimmed
  email_hash          TEXT NOT NULL UNIQUE,                       -- SHA-256 hex of the normalised address, used by suppression
  nickname            TEXT CHECK (nickname IS NULL OR length(nickname) <= 18),
  status              TEXT NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'confirmed', 'unsubscribed', 'bounced', 'complained')),
  confirm_token_hash  TEXT,                                       -- SHA-256 of the one-time token; the token itself is never stored
  confirm_expires_at  TEXT,
  consent_text_version TEXT NOT NULL,                             -- which wording the person saw
  consent_at          TEXT NOT NULL,
  confirmed_at        TEXT,
  unsubscribed_at     TEXT,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON subscribers (status);
CREATE INDEX IF NOT EXISTS idx_subscribers_pending_expiry ON subscribers (confirm_expires_at) WHERE status = 'pending';

-- 3. The reading to send. Only what is needed to rebuild the email: no answers, no photo.
CREATE TABLE IF NOT EXISTS readings (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  subscriber_id  INTEGER NOT NULL REFERENCES subscribers (id) ON DELETE CASCADE,
  serial         INTEGER,                                          -- the "Aura no." the person saw, if any
  aura_key       TEXT NOT NULL CHECK (aura_key GLOB '[HL][PN]-*-*'),
  colours        TEXT NOT NULL CHECK (json_valid(colours) AND json_array_length(colours) = 6),
  pattern        INTEGER CHECK (pattern BETWEEN 0 AND 7),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_readings_subscriber ON readings (subscriber_id);

-- 4. Outgoing email queue and delivery log.
CREATE TABLE IF NOT EXISTS email_jobs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  subscriber_id        INTEGER NOT NULL REFERENCES subscribers (id) ON DELETE CASCADE,
  reading_id           INTEGER REFERENCES readings (id) ON DELETE SET NULL,
  template             TEXT NOT NULL CHECK (template IN ('confirm', 'reading')),
  status               TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed')),
  attempts             INTEGER NOT NULL DEFAULT 0,
  last_error           TEXT,
  provider_message_id  TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  sent_at              TEXT
);
CREATE INDEX IF NOT EXISTS idx_email_jobs_queue ON email_jobs (status, created_at) WHERE status = 'queued';

-- 5. Addresses that must never be emailed again. Kept as a hash so it survives deleting the subscriber.
CREATE TABLE IF NOT EXISTS suppression (
  email_hash  TEXT PRIMARY KEY,
  reason      TEXT NOT NULL CHECK (reason IN ('unsubscribed', 'bounced', 'complained', 'erasure_request')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 6. Append-only record of consent changes (proof of when and what wording).
CREATE TABLE IF NOT EXISTS consent_events (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  subscriber_id  INTEGER REFERENCES subscribers (id) ON DELETE SET NULL,
  email_hash     TEXT NOT NULL,
  event          TEXT NOT NULL CHECK (event IN ('requested', 'confirmed', 'unsubscribed', 'erased')),
  text_version   TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 7. Optional, anonymous: how many readings per aura type per day. No person is linked to a row.
CREATE TABLE IF NOT EXISTS aura_daily (
  day       TEXT NOT NULL,                                          -- YYYY-MM-DD
  aura_key  TEXT NOT NULL CHECK (aura_key GLOB '[HL][PN]-*-*'),
  count     INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (day, aura_key)
);
