-- The code of the link a sign-up came by, from ?ref= in the waitlist's address (src/data/waitlist.ts, refOf), to
-- count which banner, creator or post brought each person: empty when there was none. A later sign-up with the same
-- address keeps the first code it came with.
ALTER TABLE waitlist ADD COLUMN ref TEXT NOT NULL DEFAULT '';
