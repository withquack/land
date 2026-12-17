-- The host a sign-up is moving from, as they wrote it, if they did: empty when they left it out. Says who would move
-- their server in at opening, and from which hosts' panels, so their guides are written first.
ALTER TABLE waitlist ADD COLUMN moving TEXT NOT NULL DEFAULT '';
