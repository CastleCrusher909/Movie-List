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
