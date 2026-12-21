-- One row per movie that has been watched or has notes.
CREATE TABLE IF NOT EXISTS entries (
  movie_id   TEXT PRIMARY KEY,
  watched_on TEXT,                 -- YYYY-MM-DD, NULL if not watched
  note       TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

-- Every change anyone makes, so surprise edits can be spotted and undone.
CREATE TABLE IF NOT EXISTS activity (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  movie_id  TEXT NOT NULL,
  kind      TEXT NOT NULL,          -- watched | unwatched | date | note
  prev_date TEXT,
  new_date  TEXT,
  prev_note TEXT NOT NULL DEFAULT '',
  new_note  TEXT NOT NULL DEFAULT '',
  who       TEXT NOT NULL DEFAULT '', -- device · browser · rough location
  at        TEXT NOT NULL,          -- ISO time
  undo_of   INTEGER                 -- set when this change was an Undo of another
);

-- Left over from the old login version.
DROP TABLE IF EXISTS login_attempts;

-- Movies the family suggests adding. Just a title; James adds the good ones to movies.js.
CREATE TABLE IF NOT EXISTS suggestions (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  who   TEXT NOT NULL DEFAULT '',   -- device · browser · rough location
  at    TEXT NOT NULL               -- ISO time
);

-- Ranked-choice movie polls. Anyone starts one and texts the link around.
-- options: JSON array of {id, movieId?, tmdb?, title, year?, poster?, summary?}
CREATE TABLE IF NOT EXISTS polls (
  id          TEXT PRIMARY KEY,     -- short random id, used in the link (/?poll=id)
  title       TEXT NOT NULL,
  options     TEXT NOT NULL,
  owner_token TEXT NOT NULL,        -- kept on the creator's device; needed to close, reopen or delete
  closed_at   TEXT,
  who         TEXT NOT NULL DEFAULT '',
  at          TEXT NOT NULL
);

-- One ballot per person per poll, keyed by name (case-insensitive), so voting again under the same name replaces it.
CREATE TABLE IF NOT EXISTS poll_votes (
  poll_id  TEXT NOT NULL,
  name_key TEXT NOT NULL,           -- lower(name)
  name     TEXT NOT NULL,
  ranking  TEXT NOT NULL,           -- JSON array of option ids, 1st choice first
  who      TEXT NOT NULL DEFAULT '',
  at       TEXT NOT NULL,
  PRIMARY KEY (poll_id, name_key)
);
