/**
 * quack.host/<name>: a flyway, the short link handed to a partner (src/data/flyways.ts). Sends the visitor on with a
 * 302 to where the flyway leads now, and counts the click in D1 by the flyway's name alone (migrations/), with nothing
 * about who followed it. The count is kept after the answer, so it never holds the visitor up.
 *
 * Only the flyways' own addresses reach this function: the build writes them into _routes.json (astro.config.mjs).
 * Any other name, as a stale link to a flyway taken away would be, goes on to the site, which answers it as it answers
 * any address it does not have.
 */
import { destinationOf, flyways } from "../src/data/flyways";

interface Env {
  /** The waitlist's database, which keeps the flyways' counts too. */
  WAITLIST: D1Database;
}

/** A program that fetches the link for a preview or an index, which no person clicked. */
const notAPerson = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slurp|headless|curl|wget|python/i;

export const onRequest: PagesFunction<Env, "flyway"> = async ({ request, env, params, next, waitUntil }) => {
  const flyway = flyways.find((one) => one.name === params.flyway);
  if (!flyway || (request.method !== "GET" && request.method !== "HEAD")) return next();

  if (request.method === "GET" && !notAPerson.test(request.headers.get("user-agent") ?? "")) {
    waitUntil(
      env.WAITLIST.prepare("INSERT INTO flyways (name, clicks) VALUES (?1, 1) ON CONFLICT (name) DO UPDATE SET clicks = clicks + 1")
        .bind(flyway.name)
        .run()
        .catch((error) => console.error("flyways: not counted", flyway.name, error)),
    );
  }

  return new Response(null, {
    status: 302,
    headers: { location: new URL(destinationOf(flyway), request.url).toString(), "cache-control": "no-store" },
  });
};
