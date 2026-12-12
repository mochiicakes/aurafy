-- Migration 0001: anonymous reading counter and per-day aura counts.
-- No person is linked to any row. The email tables in ../schema.sql are added in a later migration,
-- once the email feature and the privacy page exist.

CREATE TABLE IF NOT EXISTS counters (
  name   TEXT PRIMARY KEY,
  value  INTEGER NOT NULL DEFAULT 0 CHECK (value >= 0)
);
INSERT OR IGNORE INTO counters (name, value) VALUES ('readings', 0);

CREATE TABLE IF NOT EXISTS aura_daily (
  day       TEXT NOT NULL,                                          -- YYYY-MM-DD, UTC
  aura_key  TEXT NOT NULL CHECK (aura_key GLOB '[HL][PN]-*-*'),
  count     INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (day, aura_key)
);
