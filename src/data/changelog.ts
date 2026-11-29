/**
 * What has changed at QuackHost, newest first: a new thing to host, a new
 * page, a new figure. One line each, in plain words, with the day it went
 * live. Add to the top.
 */
export interface Change {
  /** The day it went live, as YYYY-MM-DD. */
  date: string;
  title: string;
  text: string;
  /** Where to see it, if it has a page. */
  href?: string;
}

export const changes: Change[] = [
  {
    date: "2026-11-30",
    title: "A first Hytale guide",
    text: "Installing mods on a Hytale server, step by step, on QuackVault.",
    href: "https://vault.quack.host/hytale/mods/",
  },
  {
    date: "2026-11-30",
    title: "Storage and uplink, in figures",
    text: "Every server gets 15 GB of NVMe storage for each GB of memory, on a 1 Gbps uplink. Both are on the Hardware page, and each size on Pricing shows its storage.",
    href: "/hardware/",
  },
  {
    date: "2026-11-29",
    title: "Hytale",
    text: "Hytale joins the things we host, with its mods kept on the server so players install nothing.",
    href: "/games/#hytale",
  },
  {
    date: "2026-11-29",
    title: "A new quack.host",
    text: "The site was rebuilt: every size and its price on one page, the hardware in figures, and QuackPlane shown screen by screen.",
    href: "/",
  },
];

/** A date as it is written on the page: 30 November 2026. */
export const written = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
