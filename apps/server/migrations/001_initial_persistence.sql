-- LT-226: Verified identity, revocable sessions, idempotent match closures, and ELO ledger

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  display_name VARCHAR(24) NOT NULL,
  is_guest BOOLEAN NOT NULL DEFAULT TRUE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_identities (
  provider VARCHAR(24) NOT NULL,
  subject TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (provider, subject)
);

CREATE INDEX IF NOT EXISTS idx_auth_identities_user_id ON auth_identities(user_id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  issued_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  revoked_at BIGINT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS matches (
  match_id TEXT PRIMARY KEY,
  closure_receipt TEXT NOT NULL UNIQUE,
  room_id TEXT NOT NULL,
  match_generation INTEGER NOT NULL,
  room_kind VARCHAR(32) NOT NULL,
  mode VARCHAR(8) NOT NULL,
  target_score INTEGER NOT NULL,
  rules_version VARCHAR(32) NOT NULL,
  winner_team_id VARCHAR(16) NULL,
  score_team_a INTEGER NOT NULL,
  score_team_b INTEGER NOT NULL,
  started_at BIGINT NOT NULL,
  finished_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_matches_finished_at ON matches(finished_at DESC);

CREATE TABLE IF NOT EXISTS match_participants (
  match_id TEXT NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  seat INTEGER NOT NULL,
  user_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
  player_id TEXT NOT NULL,
  display_name VARCHAR(24) NOT NULL,
  team_id VARCHAR(16) NOT NULL,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  abandoned BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (match_id, seat)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_match_participants_unique_user
  ON match_participants(match_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS match_abandonments (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  match_generation INTEGER NOT NULL,
  match_id TEXT NULL REFERENCES matches(match_id) ON DELETE SET NULL,
  user_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
  player_id TEXT NOT NULL,
  round_number INTEGER NOT NULL,
  recorded_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS player_ratings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL DEFAULT 1000,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  matches_played INTEGER NOT NULL DEFAULT 0,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS rating_changes (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating_before INTEGER NOT NULL,
  rating_after INTEGER NOT NULL,
  delta INTEGER NOT NULL,
  created_at BIGINT NOT NULL,
  UNIQUE (match_id, user_id)
);
