/**
 * quack.host/api/waitlist: takes the waitlist's form (src/pages/waitlist.astro) and keeps its answers in D1, one row
 * for each email address, with the country the form came from and the code of the link the person came by
 * (migrations/). The answers are checked, and said, in the words of src/data/waitlist.ts.
 *
 * The page sends the form itself and asks for JSON: what was done, in the words of the line under its button, and what
 * to do about each answer at fault, which it puts under that answer. Without JavaScript the browser sends it, and this
 * answers with the page itself, as the site serves it, with what was sent filled back in and the same words in place.
 *
 * Spam is stopped here, with no script of anyone else's: a field no person fills in (`honeypot`), and a limit on how
 * often one connection may send the form, counted in D1 under a keyed hash of its IP address, never the address
 * itself, with WAITLIST_KEY (wrangler.toml).
 */
import { check, honeypot, limit, questions, refOf, words, type Faults } from "../../src/data/waitlist";

interface Env {
  WAITLIST: D1Database;
  /** Hashes the connection's IP address for the rate limit. A secret: see wrangler.toml. */
  WAITLIST_KEY?: string;
  /** The site's own pages, as Cloudflare Pages serves them. */
  ASSETS: Fetcher;
}

/** What the form came to: whether it joined, the line under the button, and what is at fault in which answer. */
interface Result {
  joined: boolean;
  answer: string;
  faults: Faults;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // A form sent from another site's page is not ours to take.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return new Response("Not from quack.host\n", { status: 403 });

  const sent: Record<string, string> = {};
  try {
    for (const [name, value] of await request.formData()) if (typeof value === "string") sent[name] = value.slice(0, 500);
  } catch {
    // Nothing readable was sent: every answer is missing, and check() says so.
  }

  const { answers, faults } = check(sent);
  let result: Result;
  let status = 200;

  if (sent[honeypot]) {
    result = { joined: true, answer: words.joined(answers?.email ?? sent.email ?? ""), faults: {} };
  } else if (!answers) {
    result = { joined: false, answer: words.notJoined(faults), faults };
    status = 422;
  } else {
    try {
      if (await tooOften(request, env)) {
        result = { joined: false, answer: words.busy, faults: {} };
        status = 429;
      } else {
        const now = new Date().toISOString();
        const country = request.headers.get("cf-ipcountry") ?? request.cf?.country ?? null;
        await env.WAITLIST.prepare(
          `INSERT INTO waitlist (email, game, size, players, moving, country, ref, joined, changed) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)
           ON CONFLICT (email) DO UPDATE SET game = excluded.game, size = excluded.size, players = excluded.players,
             moving = excluded.moving, country = excluded.country, changed = excluded.changed,
             ref = CASE WHEN waitlist.ref = '' THEN excluded.ref ELSE waitlist.ref END`,
        )
          .bind(answers.email, answers.game, answers.size, answers.players, answers.moving, country ? String(country).slice(0, 2) : null, refOf(sent.ref), now)
          .run();
        result = { joined: true, answer: words.joined(answers.email), faults: {} };
      }
    } catch (error) {
      console.error("waitlist: not saved", error);
      result = { joined: false, answer: words.broken, faults: {} };
      status = 503;
    }
  }

  if ((request.headers.get("accept") ?? "").includes("application/json")) {
    return new Response(JSON.stringify(result), {
      status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return page(request, env, sent, result, status);
};

/**
 * Counts this try against the connection, and says whether it has now sent the form too often. Once it has, its tries
 * are refused without being kept, so a flood from one connection does not use up what D1 may write in a day.
 */
async function tooOften(request: Request, env: Env) {
  if (!env.WAITLIST_KEY) throw new Error("WAITLIST_KEY is not set: see wrangler.toml");
  const who = await keyed(env.WAITLIST_KEY, connection(request.headers.get("cf-connecting-ip") ?? ""));
  const now = Math.floor(Date.now() / 1000);
  const [, , counted] = await env.WAITLIST.batch([
    env.WAITLIST.prepare("DELETE FROM tries WHERE at <= ?1").bind(now - limit.minutes * 60),
    env.WAITLIST.prepare("INSERT INTO tries (who, at) SELECT ?1, ?2 WHERE (SELECT count(*) FROM tries WHERE who = ?1) <= ?3").bind(who, now, limit.tries),
    env.WAITLIST.prepare("SELECT count(*) AS n FROM tries WHERE who = ?1").bind(who),
  ]);
  return ((counted?.results[0] as { n: number } | undefined)?.n ?? 0) > limit.tries;
}

/**
 * What the limit counts as one connection: an IPv4 address, or the first four of an IPv6 address's eight groups, as a
 * connection is given every address that begins with them, and may send each form from another.
 */
function connection(ip: string) {
  if (!ip.includes(":")) return ip;
  const [before, after] = ip.split("::").map((part) => (part ? part.split(":") : []));
  // "::" stands for as many groups of zeros as make eight.
  return [...before, ...(after ? [...Array(8 - before.length - after.length).fill("0"), ...after] : [])].slice(0, 4).join(":");
}

/** HMAC-SHA-256 of the text, in hex: the same for one address, and no way back to it without the key. */
async function keyed(secret: string, text: string) {
  const encode = (value: string) => new TextEncoder().encode(value);
  const key = await crypto.subtle.importKey("raw", encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, encode(text)));
  return Array.from(mac, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * The waitlist's page, for a browser that sent the form itself: what was sent filled back in, each fault in place of
 * its answer's hint, the line under the button saying what was done, and "Error: " before the title when it was not.
 */
async function page(request: Request, env: Env, sent: Record<string, string>, result: Result, status: number) {
  const served = await env.ASSETS.fetch(new URL("/waitlist/", request.url));
  const fault = (name: string | null) => (name ? result.faults[name as keyof Faults] : undefined);
  const recolor = (element: Element, wrong: boolean, calm: string) => {
    const now = (element.getAttribute("class") ?? "").replace(/\b(text-error|text-helper|text-secondary)\b/g, "").trim();
    element.setAttribute("class", `${now} ${wrong ? "text-error" : calm}`);
  };

  const rewritten = new HTMLRewriter()
    .on("title", {
      element(element) {
        if (!result.joined) element.prepend("Error: ");
      },
    })
    .on("#waitlist input", {
      element(element) {
        const name = element.getAttribute("name") ?? "";
        if (name === "ref") element.setAttribute("value", refOf(sent.ref));
        if (!(questions as readonly string[]).includes(name)) return;
        if (element.getAttribute("type") === "radio") {
          if (element.getAttribute("value") === sent[name]) element.setAttribute("checked", "");
          return;
        }
        element.setAttribute("value", sent[name] ?? "");
        if (fault(name)) element.setAttribute("aria-invalid", "true");
      },
    })
    .on("#waitlist [data-group]", {
      element(element) {
        if (fault(element.getAttribute("data-group"))) element.setAttribute("data-invalid", "");
      },
    })
    .on("#waitlist [data-note]", {
      element(element) {
        const said = fault(element.getAttribute("data-note"));
        if (!said) return;
        element.setInnerContent(said);
        recolor(element, true, "text-helper");
      },
    })
    .on("#waitlist-answer", {
      element(element) {
        element.setInnerContent(result.answer);
        recolor(element, !result.joined, "text-secondary");
      },
    })
    .transform(served);

  return new Response(rewritten.body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
