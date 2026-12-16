-- The flyways (src/data/flyways.ts, functions/[flyway].ts): how often each has been followed, by its name alone, with
-- nothing about who followed it, to set beside the sign-ups that carry its name as their ref.
CREATE TABLE flyways (
  name TEXT PRIMARY KEY,
  clicks INTEGER NOT NULL DEFAULT 0
);
