/**
 * Pricing. Memory costs a flat rate per GiB, so a server's price is its
 * size times that rate and nothing else.
 *
 * Every server comes with a dedicated IP address, and addresses cost
 * money, so the smallest size is 4 GiB.
 */
import { hardwareLine, site } from "./site";

/**
 * Price of one GiB of memory for one month, in `currency`, with any VAT
 * already in it: a customer pays the same wherever they are, and every page
 * that shows a price says "VAT included" beside it.
 */
export const pricePerGb = 4;

/** ISO 4217 code used to format every price. */
export const currency = "USD";

/**
 * The sizes on offer, grouped into the three boxes on the Pricing page.
 * A visitor picks one size within a box.
 *
 * The first tier's sizes are the owner's. The second and third are a
 * proposal: change the numbers here and the page follows.
 */
export interface Tier {
  /**
   * One line on who the tier suits, in words that hold for anything on
   * the list of hosts, not for one game.
   */
  bestFor: string;
  /** Memory in GiB for each size in the tier, smallest first. */
  sizes: number[];
  /** The tier the page points newcomers to. */
  recommended?: boolean;
}

export const tiers: Tier[] = [
  {
    bestFor: "Friends and small communities",
    sizes: [4, 5, 6, 7],
    recommended: true,
  },
  { bestFor: "Mods and busier communities", sizes: [8, 10, 12, 14] },
  {
    bestFor: "Heavy mods and large communities",
    sizes: [16, 20, 24, 32],
  },
];

/** Every size, in GiB, smallest first. */
export const sizes = tiers.flatMap((tier) => tier.sizes);

/** The smallest size, in GiB. */
export const smallest = sizes[0];

/**
 * NVMe storage that comes with each GiB of memory, in GiB. All of it is
 * on the node's own drives and none is given out twice, so no server can
 * take another's room: 9 GiB is what mallard's mirrored pair of 1.92 TB
 * drives holds for every GiB of memory it rents out. Design's Providers
 * reads the figure from here and checks that the pair still holds it.
 */
export const storagePerGb = 9;

/** The storage a size comes with, in GiB. */
export const storageOf = (ram: number) => ram * storagePerGb;

/** What a size costs for one month. */
export const priceOf = (ram: number) => ram * pricePerGb;

/**
 * Where an order button leads until the Client Portal opens: the
 * waitlist, with the size the button was for, and the game where it was
 * for one, chosen from the first frame. The address says them as the
 * Client Portal's order page will take them: /order/?game=hytale&size=6.
 */
export const waitlistUrl = (size: number, game?: string) =>
  `/waitlist/?${game ? `game=${game}&` : ""}size=${size}`;

export const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

/**
 * How a server is backed up: by itself every night, each backup kept for
 * this many nights, and this many more its owner can take by hand. The
 * Terms of Service say it in words of their own.
 */
export const backups = { nights: 14, byHand: 5 };

/** The same in words, for the home page and Pricing. */
export const backupsLine = `One every night, kept for ${backups.nights} nights, and up to ${backups.byHand} more you take by hand. All are stored off-site, so your worlds are safe even if our data center goes down.`;

/**
 * Included with every server, whatever its size, and already in the
 * price. Each row repeats something the rest of the site promises.
 */
export interface Inclusion {
  name: string;
  /** What it means for the person running the server. */
  detail: string;
  /** The page that says more, where one does. */
  more?: { label: string; href: string };
}

export const included: Inclusion[] = [
  {
    name: "Dedicated IP address",
    detail:
      "An address your server shares with no one. Players join Minecraft without a port number on the end, on Java, on Bedrock and through Geyser.",
  },
  {
    name: "Terabit-scale DDoS protection",
    detail: "Keeps your server online during attacks.",
  },
  {
    name: "The same machines for every size",
    detail: `${hardwareLine}, in ${site.location}.`,
    more: { label: "See the hardware", href: "/hardware/" },
  },
  {
    name: "Off-site backups",
    detail: backupsLine,
  },
  {
    name: "Restore any backup",
    detail:
      "Choose a backup and press Restore: the whole server goes back to it, worlds, configs, plugins and mods.",
  },
  {
    name: "QuackPlane control plane",
    detail:
      "Runs in your browser, so there is nothing to install and any device will do.",
  },
  {
    name: "Plugins and mods",
    detail:
      "On Minecraft: Java Edition, search Modrinth and Hangar in QuackPlane and press Add. You get the version that fits your server, with whatever else it needs.",
  },
  {
    name: "A join page for your friends",
    detail:
      "One link to share for every Minecraft server: how to join, the version to play and the mods to add. If you choose who can join, friends ask to be let in right there.",
  },
  {
    name: "File manager with a built-in editor",
    detail:
      "Edit configs without downloading them, and upload files with drag and drop, or over SFTP.",
  },
  {
    name: "Staff accounts",
    detail:
      "Give friends and moderators their own access, without sharing your login.",
  },
  {
    name: "Moving in",
    detail:
      "We move your server from your old host for you: worlds, plugins, mods and settings.",
  },
];
