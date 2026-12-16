-- The waitlist (functions/api/waitlist.ts): one row for each email address, with its latest answers. Kept until the
-- one email that says QuackHost is open has gone out, then deleted, as the privacy policy says.
CREATE TABLE waitlist (
  email TEXT PRIMARY KEY,
  -- What the server would run: an id from src/data/hosts.ts.
  game TEXT NOT NULL,
  -- Its size in GiB: one of the sizes in src/data/plans.ts.
  size INTEGER NOT NULL,
  -- Where most of its players are: an id from src/data/waitlist.ts.
  players TEXT NOT NULL,
  -- The country the form was sent from, as Cloudflare's CF-IPCountry header names it (XX where it cannot tell, T1 for
  -- Tor); null where there was none.
  country TEXT,
  -- When the address first joined, and when its answers last changed: ISO 8601, in UTC.
  joined TEXT NOT NULL,
  changed TEXT NOT NULL
);

-- The rate limit: one row each time the form is sent, under a keyed hash of the connection's IP address, never the
-- address itself. Each try deletes the rows older than the window it counts over.
CREATE TABLE tries (
  who TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX tries_who ON tries (who, at);
