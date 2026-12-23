-- One row per letter. A letter is private until Shashank publishes it. Deleting removes the row.
CREATE TABLE IF NOT EXISTS letters (
  id TEXT PRIMARY KEY,
  created TEXT NOT NULL,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  place TEXT NOT NULL DEFAULT '',
  may_show INTEGER NOT NULL DEFAULT 0 CHECK (may_show IN (0, 1)),
  state TEXT NOT NULL DEFAULT 'private' CHECK (state IN ('private', 'published')),
  notes TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS letters_by_day ON letters (created);
