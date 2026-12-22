/**
 * The waitlist, where the order buttons lead until the Client Portal
 * opens: what it asks, and the words it answers with. The page
 * (src/pages/waitlist.astro) asks the questions, and the function that
 * takes the form (functions/api/waitlist.ts) checks the answers here, so
 * the page and the function say the same words.
 *
 * It asks five things: what the server would run and its size, to know
 * which sizes to have ready; where most of its players are, as nobody
 * knows yet whether customers will be in Europe or Americans running a
 * server there; the host they are moving from, if they write one, which
 * says who would move in at opening and from which panels; and an email
 * address, written to once, when QuackHost opens. Only the host may be
 * left out. The function also keeps the country the form came from, without
 * asking, which says what share would pay EU or UK VAT, and the code of the
 * link the person came by (refOf).
 */
import { hosts } from "./hosts";
import { backups, formatPrice, pricePerGb, sizes } from "./plans";

/**
 * What a customer gets, said above the questions: what the ads that lead
 * here promise, each true from the day QuackHost opens (design's Plan,
 * "Find out what brings sign-ups").
 */
export const offer = [
  {
    term: "Moving in",
    detail: "We move your server from your old host for you, free.",
  },
  {
    term: "Address",
    detail: "One of your own, which Minecraft players type with no port.",
  },
  {
    term: "Backups",
    detail: `Off-site every night, kept for ${backups.nights} nights.`,
  },
  {
    term: "Price",
    detail: `${formatPrice(pricePerGb)} per GiB of memory a month, VAT included, with nothing added at checkout.`,
  },
];

/** Where most of a server's players are. */
export const regions = [
  { id: "north-america", name: "North America" },
  { id: "europe", name: "Europe" },
  { id: "elsewhere", name: "Elsewhere" },
];

/** The questions, in the page's order, by the name each has in the form. */
export const questions = ["game", "size", "players", "moving", "email"] as const;

/** The most of the host's name kept, as written. */
export const movingLength = 100;

export type Question = (typeof questions)[number];

export type Faults = Partial<Record<Question, string>>;

export interface Answers {
  game: string;
  size: number;
  players: string;
  /** The host they are moving from, as written, or empty. */
  moving: string;
  /** In lower case, so one address is one row however it was typed. */
  email: string;
}

/**
 * The code of the link someone came by, from ?ref= in the waitlist's
 * address (/waitlist/?ref=some-plugin), which counts which banner, creator
 * or post brought each person before money is spent on any of them. Short
 * and plain: lowercase letters, digits and dashes, 32 at most. Anything
 * else, or none, is kept as empty, as the reader cannot mend it.
 */
export const refOf = (text: string | null | undefined) => {
  const ref = (text ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{1,32}$/.test(ref) ? ref : "";
};

/** How often one connection may send the form, and over how long. */
export const limit = { tries: 5, minutes: 10 };

/**
 * A field no person sees or fills in, which a bot that fills in every
 * field fills in too: a form with it filled in is answered as if it had
 * joined, and kept nowhere.
 */
export const honeypot = "website";

/** The words the page says, under each question and under the button. */
export const words = {
  faults: {
    game: "Choose what your server runs",
    size: "Choose a size",
    players: "Choose where most of your players are",
    email: "Write your email address",
    emailWhole: "Write your whole email address, like pip@example.com",
  },
  joined: (email: string) =>
    `You are on the waitlist. We write to ${email} once, when you can order.`,
  notJoined: (faults: Faults) =>
    `Not on the waitlist yet: ${new Intl.ListFormat("en-US").format(
      questions
        .map((question) => faults[question])
        .filter((fault) => fault !== undefined)
        .map((fault) => fault[0].toLowerCase() + fault.slice(1)),
    )}.`,
  busy: `Not on the waitlist yet: your connection sent the form ${limit.tries} times in ${limit.minutes} minutes. Send it again in ${limit.minutes} minutes.`,
  broken:
    "Not on the waitlist yet: we could not save your answers. Send them again in a minute, or write to howdy@quack.host.",
  /** Said by the page, while an answer takes over a second. */
  sending: "Sending your answers",
  /** Said by the page, when ten seconds bring no answer. */
  late: "No answer from quack.host yet. Send the form again.",
  /** Said by the page, when the browser cannot ask. */
  offline:
    "Not on the waitlist yet: your browser could not reach quack.host. Check your connection, then send the form again.",
};

const emailShape = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Checks what was sent: the answers, if every one is right, and what to do about each that is not. */
export function check(form: Record<string, string>): {
  answers?: Answers;
  faults: Faults;
} {
  const faults: Faults = {};
  const game = hosts.find((host) => host.id === form.game)?.id;
  const size = sizes.find((size) => String(size) === form.size);
  const players = regions.find((region) => region.id === form.players)?.id;
  const moving = (form.moving ?? "").replace(/\s+/g, " ").trim().slice(0, movingLength);
  const email = (form.email ?? "").trim().toLowerCase();

  if (!game) faults.game = words.faults.game;
  if (!size) faults.size = words.faults.size;
  if (!players) faults.players = words.faults.players;
  if (!email) faults.email = words.faults.email;
  else if (email.length > 254 || !emailShape.test(email)) {
    faults.email = words.faults.emailWhole;
  }

  if (!game || !size || !players || faults.email) return { faults };
  return { answers: { game, size, players, moving, email }, faults };
}
