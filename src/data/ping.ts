/**
 * Ping: how long a round trip takes between a player's city and the
 * machines in Amsterdam, the figure a game shows as a player's ping. The
 * Ping page says it for the city the reader picks, and the home page for
 * the reader's own.
 *
 * The figures are in ping.json, written by `node ping.mjs`, which says
 * where they come from and how they are made. Run it again to bring them
 * up to date; nothing here needs to change.
 */
import data from "./ping.json";

/** RIPE Atlas, credited on the credits page, as its permission asks: its logo, a link and its description. */
export const atlas = {
  href: "https://atlas.ripe.net",
  logo: "/ping/ripe-atlas.png",
  /** RIPE Atlas's own description, word for word, as the permission asks. */
  about:
    "RIPE Atlas is a dynamic, global network of thousands of probes that have been measuring Internet connectivity and reachability in near real time since 2010. Anyone can directly access the data collected by RIPE Atlas, as well as Internet maps, graphs, tools and analyses based on the aggregated results, at https://atlas.ripe.net. RIPE Atlas was developed and is operated by the RIPE NCC, along with the help of thousands of volunteers. The RIPE NCC is one of five Regional Internet Registries (RIRs) that support the global operation of the Internet.",
} as const;

type Tone = "green" | "yellow" | "red";

/**
 * What players notice at a ping below each figure, in ms (advice, not a
 * promise), and the color its bars take: the status colors, as a game shows
 * a ping. Green where the sentence says it is fine, yellow where players
 * feel it, red where every action waits.
 */
export const notices: { below: number; text: string; tone: Tone }[] = [
  { below: 50, text: "Nobody will notice it, even in a fight.", tone: "green" },
  { below: 100, text: "Nobody notices it while building or exploring, and fights feel fair.", tone: "green" },
  { below: 150, text: "Fine for building and exploring. In a close fight, a hit can land a moment late.", tone: "green" },
  { below: 200, text: "You can feel it: a broken block can flicker back, and fights favor players nearer the server.", tone: "yellow" },
  {
    below: Infinity,
    text: "Every action takes a moment to happen: fine for building at your own pace, hard work in a fight. A server nearer your players would suit them better.",
    tone: "red",
  },
];

export const noticeOf = (ms: number) => notices.findIndex((notice) => ms < notice.below);

/**
 * The bars' colors: Carbon's support green, yellow and red for a bar, and
 * the next step lighter for the square at its top, where light catches it.
 */
const paints: Record<Tone, [bar: string, top: string]> = {
  green: ["#42be65", "#6fdc8c"],
  yellow: ["#f1c21b", "#fddc69"],
  red: ["#fa4d56", "#ff8389"],
};

/** For each notice, the paint of its lit bars. */
export const barPaints = notices.map((notice) => paints[notice.tone]);

/**
 * Lights the bars of a <PingBars> for a notice, in the page: as many bars
 * as the notice is near, in its color, the rest faint. For an inline
 * script, so a page draws the right bars before it is first shown.
 */
export const lightBars = `function lightBars(svg, notice) {
  var paints = ${JSON.stringify(barPaints)};
  var lit = paints.length - notice;
  [].forEach.call(svg.children, function (part, index) {
    var on = (index >> 1) < lit;
    part.setAttribute("fill", on ? paints[notice][index % 2] : "currentColor");
    part.setAttribute("fill-opacity", on ? "1" : "0.2");
  });
}`;

// Country names as a sentence says them, where the browser's own list says them otherwise.
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryNames: Record<string, string> = {
  HK: "Hong Kong",
  MO: "Macao",
  BA: "Bosnia and Herzegovina",
  TT: "Trinidad and Tobago",
};
const countryOf = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? (countryNames[code] ?? regionNames.of(code) ?? code) : code;

export interface City {
  /** Used in the address: /ping/#chicago-us */
  id: string;
  name: string;
  country: string;
  /** The round trip, in ms. */
  ms: number;
}

export const cities: City[] = data.cities
  .map((city) => ({ ...city, country: countryOf(city.country) }))
  .sort((a, b) => a.country.localeCompare(b.country, "en") || a.name.localeCompare(b.name, "en"));

/** Each time zone, by every name a browser may give it, and the city a page starts from in it. */
export const zones: Record<string, string> = data.zones;

/** The day the pings were taken, as a record's date is written. */
export const measuredOn = new Date(`${data.measured}T12:00:00Z`).toLocaleDateString("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
