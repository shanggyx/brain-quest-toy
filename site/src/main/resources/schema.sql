CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY, username varchar(24) UNIQUE NOT NULL, password_hash text NOT NULL,
 nickname varchar(64) NOT NULL, avatar varchar(16) NOT NULL,
 role varchar(12) NOT NULL DEFAULT 'USER', blocked boolean NOT NULL DEFAULT false,
 hidden boolean NOT NULL DEFAULT false, sync_enabled boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email varchar(254) UNIQUE;
CREATE TABLE IF NOT EXISTS email_codes (
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, purpose text NOT NULL,
 email varchar(254) NOT NULL, proof text NOT NULL, attempts integer NOT NULL DEFAULT 0,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes',
 PRIMARY KEY(user_id,purpose)
);
CREATE TABLE IF NOT EXISTS sessions (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 refresh_hash text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(),
 last_seen timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, device varchar(200) NOT NULL
);
CREATE INDEX IF NOT EXISTS session_owner ON sessions(user_id);
CREATE TABLE IF NOT EXISTS consumed_tokens (
 token_hash text PRIMARY KEY, session_id uuid NOT NULL REFERENCES sessions ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS saves (
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, slot smallint NOT NULL CHECK(slot BETWEEN 1 AND 6),
 version bigint NOT NULL, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,slot)
);
CREATE TABLE IF NOT EXISTS scores (
 user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, week date NOT NULL,
 score integer NOT NULL, elapsed integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,week)
);
CREATE INDEX IF NOT EXISTS leaders ON scores(week,score DESC,elapsed,created_at,user_id);
CREATE TABLE IF NOT EXISTS admin_log (
 id bigserial PRIMARY KEY, actor uuid REFERENCES users, target uuid REFERENCES users,
 action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);

-- Existing custom names start private as well. Only approved fields are public.
ALTER TABLE users ADD COLUMN IF NOT EXISTS public_name varchar(64);
ALTER TABLE users ADD COLUMN IF NOT EXISTS nickname_status text NOT NULL DEFAULT 'PENDING';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_status text NOT NULL DEFAULT 'NONE';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_png bytea;
ALTER TABLE users ADD COLUMN IF NOT EXISTS pending_png bytea;
ALTER TABLE users ADD COLUMN IF NOT EXISTS review_reason varchar(120) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS review_version bigint NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN IF NOT EXISTS submitted_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS pending_profiles ON users(submitted_at,id)
 WHERE nickname_status='PENDING' OR avatar_status='PENDING';

-- Exact matches of re-encoded images only. Do not retain rejected image bytes here.
CREATE TABLE IF NOT EXISTS rejected_avatars (
 fingerprint bytea PRIMARY KEY, expires_at timestamptz NOT NULL
);
