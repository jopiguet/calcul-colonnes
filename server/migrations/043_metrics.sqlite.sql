-- The owner's dashboard (docs/metrics.md): what the answer tables cannot tell.

-- A few events of use, written by the server: a sign-in ('session_start'), a progress page opened
-- ('progress_view'), the welcome page answered ('welcome_choice'). `detail`: 'account' or 'player' (who),
-- 'all' or 'some' (the welcome page). Kept 13 months.
CREATE TABLE events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  at         BIGINT  NOT NULL,
  kind       TEXT    NOT NULL CHECK (kind IN ('session_start', 'progress_view', 'welcome_choice')),
  account_id INTEGER REFERENCES accounts (id) ON DELETE CASCADE,
  user_id    INTEGER REFERENCES users (id) ON DELETE CASCADE,
  detail     TEXT    NOT NULL DEFAULT ''
);
CREATE INDEX events_kind_at ON events (kind, at);
CREATE INDEX events_account ON events (account_id);

-- Each player's vocabulary once a day (UTC day number): words known (every direction at box 4 or more)
-- and mastered (at the top box). vocab_progress keeps only the present; the snapshots give the trend.
CREATE TABLE vocab_snapshots (
  day      INTEGER NOT NULL,
  user_id  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  known    INTEGER NOT NULL,
  mastered INTEGER NOT NULL,
  PRIMARY KEY (day, user_id)
);
