/**
 * Flyways: the short links handed to partners, the routes birds come in
 * along. A banner or a creator's post links to quack.host/<name>, as
 * quack.host/pebble, and the function at functions/[flyway].ts sends the
 * visitor on, with a 302, to wherever people should land now, and counts
 * the click in D1 by the flyway's name alone, with nothing about who
 * followed it. Where every flyway leads is said once, in `landing`, so when
 * the waitlist goes it changes here, and no partner changes a banner. Its
 * name goes along as the ref, wherever it leads: a page that isn't the
 * waitlist hands it on, as /island/ does (src/scripts/island.ts), so a
 * sign-up says which link brought it, by whatever way.
 *
 * A name is lowercase letters, digits and dashes, 32 at most, as the
 * waitlist's ref is (src/data/waitlist.ts, refOf), and is never the name of
 * a page: the build fails if it is (astro.config.mjs), and writes the
 * flyways into _routes.json, so the function runs for them alone and never
 * stands in front of a page.
 *
 * Room left for later: a flyway's banner, once there is a partner and a
 * picture, goes at /banners/<name>.png, a file in public/ served with a
 * short cache, so a banner can change without its partner doing anything.
 * "banners" is kept out of the names for it.
 */
export interface Flyway {
  /** The address: quack.host/<name>. */
  name: string;
  /** Who it is for: the partner, creator or post it was handed to. */
  for: string;
  /** The page it leads to, if not the one every flyway leads to now (`landing`). */
  to?: string;
}

/** Where every flyway leads now: the waitlist. */
export const landing = "/waitlist/";

export const flyways: Flyway[] = [
  { name: "reddit-feedthebeast", for: "Reddit's ads in r/feedthebeast" },
  { name: "reddit-valheim", for: "Reddit's ads in r/valheim" },
  { name: "reddit-goldenage", for: "A post in r/GoldenAgeMinecraft", to: "/island/" },
  { name: "reddit-minecraft", for: "A post in r/Minecraft", to: "/island/" },
  { name: "minecraft-forum", for: "A thread in the Minecraft Forum's Minecraft Tools", to: "/island/" },
];

/** Where a flyway leads, its name with it. */
export const destinationOf = (flyway: Flyway) => `${flyway.to ?? landing}?ref=${flyway.name}`;

/** Names no flyway may take besides the pages', which the build reads from what it built. */
export const reserved = ["api", "banners"];

/** The shape a flyway's name must have. */
export const flywayName = /^[a-z0-9-]{1,32}$/;
