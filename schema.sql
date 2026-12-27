CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  salt TEXT NOT NULL, pass TEXT NOT NULL, phrase_salt TEXT, phrase TEXT,
  meta TEXT, meta_at INTEGER NOT NULL DEFAULT 0, seq INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL, recovered INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS attempts (email TEXT PRIMARY KEY, count INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS notes (
  user_id TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL, seq INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS notes_seq ON notes (user_id, seq);
CREATE TABLE IF NOT EXISTS files (
  user_id TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);

-- MCP / OAuth
CREATE TABLE IF NOT EXISTS oauth_clients (id TEXT PRIMARY KEY, name TEXT NOT NULL, redirect_uris TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS oauth_codes (
  hash TEXT PRIMARY KEY, client_id TEXT NOT NULL, client_name TEXT NOT NULL, user_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL, challenge TEXT NOT NULL, scope TEXT NOT NULL, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS oauth_grants (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, client_id TEXT NOT NULL, client_name TEXT NOT NULL, scope TEXT NOT NULL, resource TEXT NOT NULL,
  access_hash TEXT NOT NULL, access_expires INTEGER NOT NULL, refresh_hash TEXT NOT NULL, old_refresh_hash TEXT, refresh_expires INTEGER NOT NULL,
  created_at INTEGER NOT NULL, used_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS grants_user ON oauth_grants (user_id);
CREATE INDEX IF NOT EXISTS grants_access ON oauth_grants (access_hash);

-- Wrapped key for end-to-end encrypted (locked) notes
CREATE TABLE IF NOT EXISTS vaults (user_id TEXT PRIMARY KEY, data TEXT NOT NULL);
