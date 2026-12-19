/**
 * What a server runs on, part by part: the owner's figures. The Hardware
 * page is where these are stated. Other pages say one line and link
 * there, so a figure that changes is changed here and nowhere else.
 */
import { sizes, smallest, storagePerGb } from "./plans";
import { threads, threadsLine } from "./site";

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

export const parts: Part[] = [
  {
    part: "Processor",
    figure: `${threads} threads`,
    yours: `Every server can use ${threadsLine}, whichever size you pick.`,
    // The model's speed is AMD's own figure for that processor.
    machine:
      "The processors are AMD Ryzen 9000 and EPYC 4005 series, at up to 5.7 GHz: the first machine has an EPYC 4565P. A game server does most of its work on one thread, so that speed is what you feel.",
  },
  {
    part: "Memory",
    figure: `${smallest} to ${largest} GiB`,
    yours:
      "This is what you pick when you order. More memory means room for more players, mods and plugins.",
    machine:
      "It is DDR5 ECC memory, which catches and repairs errors before they can reach your world.",
  },
  {
    part: "Storage",
    figure: `${smallest * storagePerGb} to ${largest * storagePerGb} GiB`,
    yours: `You get ${storagePerGb} GiB of storage for every GiB of memory, so a ${smallest} GiB server has ${smallest * storagePerGb} GiB.`,
    machine:
      "It is on NVMe solid-state drives, so worlds load, save and back up quickly. Databases you create are stored here too.",
  },
  {
    part: "Network",
    figure: "Dedicated IP",
    yours:
      "Every server has an address of its own, so players join Minecraft without a port number on the end.",
    machine:
      "The connection is 1 Gbps, behind terabit-scale DDoS protection that filters an attack out before it reaches your server.",
  },
];
