/**
 * What a server runs on, part by part: the owner's figures. The Hardware
 * page is where these are stated. Other pages say one line and link
 * there, so a figure that changes is changed here and nowhere else.
 */
import { sizes, smallest } from "./plans";
import { threads } from "./site";

export interface Part {
  part: string;
  /** What a server gets of it: the large figure on the Hardware page. */
  figure: string;
  /** That figure, explained. */
  yours: string;
  /** What is in the machines, and what it does for a server. */
  machine: string;
}

const largest = sizes[sizes.length - 1];

/**
 * The NVMe storage in each node. The owner shares most of it out among a
 * node's servers by their memory size; no figure per size is settled yet.
 */
const nodeStorage = "2 TB";

export const parts: Part[] = [
  {
    part: "Processor",
    figure: `${threads} threads`,
    yours: `The same on every size, from ${smallest} GB up.`,
    // The cores, threads and speed are AMD's own figures for that processor.
    machine:
      "AMD Ryzen 9000 series, usually the Ryzen 9 9950X: 16 cores and 32 threads at up to 5.7 GHz. Most game servers lean on one thread at a time, so the speed of each is what counts.",
  },
  {
    part: "Memory",
    figure: `${smallest} to ${largest} GB`,
    yours: "The size you order, and the only thing a size changes.",
    machine:
      "DDR5 ECC. Error-correcting memory catches and repairs a flipped bit before it can reach your world.",
  },
  {
    part: "Storage",
    figure: `A share of ${nodeStorage}`,
    yours: `Each node has ${nodeStorage}, and most of it is shared out among its servers by memory size: a bigger server gets a bigger share.`,
    machine:
      "NVMe solid-state drives, so worlds load, save and back up quickly.",
  },
  {
    part: "Network",
    figure: "Dedicated IP",
    yours: "An address shared with no one, on a 1 Gbps uplink.",
    machine:
      "Terabit-scale DDoS protection filters an attack out before it reaches your server.",
  },
];
