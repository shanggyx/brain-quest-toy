CREATE TABLE IF NOT EXISTS ranked_jobs (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 week date NOT NULL, problem int NOT NULL CHECK(problem BETWEEN 0 AND 5),
 lang text NOT NULL CHECK(lang IN ('py','cpp')), source text,
 submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(), started_at timestamptz, finished_at timestamptz,
 state text NOT NULL DEFAULT 'QUEUED', worker text, lease uuid, lease_until timestamptz, attempts int NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS judge_queue ON ranked_jobs(submitted_at) WHERE finished_at IS NULL;
CREATE INDEX IF NOT EXISTS judge_player ON ranked_jobs(user_id,submitted_at DESC);
CREATE INDEX IF NOT EXISTS ranked_wins ON ranked_jobs(week,user_id,problem) WHERE state='AC';
CREATE TABLE IF NOT EXISTS judge_nodes (name text PRIMARY KEY, seen_at timestamptz NOT NULL);
