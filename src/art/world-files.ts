// Copied from design (src/art/world-files.ts) by design.mjs. Change it there, then run `node design.mjs`.
/**
 * Reads a Minecraft: Java Edition world from its own files: a folder, or a zip of one, with nothing but what every
 * browser and Node have, so a world never leaves the computer it is on. Any version from Beta 1.3 of 2011, when worlds
 * got region files, to today's: blocks got the names they have now in 1.13, and had numbers before (world-old.ts).
 *
 * A world is kept in chunks of 16 by 16 blocks, 32 by 32 of them to a region file, whose first 4 KiB say where in it
 * each lies. Only the chunks asked for are unpacked, so the size of the world doesn't matter.
 */
import { numbered } from "./world-old";

/** A file, wherever it is: read when asked for, not before. */
export interface Entry {
  path: string;
  size: number;
  bytes(): Promise<Uint8Array>;
}

/** Why a world cannot be drawn, in words for whoever brought it. */
export class Unreadable extends Error {}

/** The most one chunk, and one file, may be once unpacked: both far over any Minecraft writes by itself. */
const CHUNK_MOST = 64 * 2 ** 20;
const FILE_MOST = 512 * 2 ** 20;

async function unpack(packed: Blob | Uint8Array, how: CompressionFormat, most: number): Promise<Uint8Array> {
  const blob = packed instanceof Blob ? packed : new Blob([packed as Uint8Array<ArrayBuffer>]);
  const reader = blob.stream().pipeThrough(new DecompressionStream(how)).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > most) throw new Unreadable("A file in it unpacks to more than Minecraft ever writes.");
    parts.push(value);
  }
  if (parts.length === 1) return parts[0];
  const whole = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/* ------------------------------------------------------------------ */
/* A zip, read from its list of files at the end, and only what is asked for */
/* ------------------------------------------------------------------ */

export async function fromZip(zip: Blob): Promise<Entry[]> {
  const read = async (from: number, to: number) => viewOf(new Uint8Array(await zip.slice(from, to).arrayBuffer()));
  const broken = () => new Unreadable("It isn’t a whole zip file. If it is still downloading, let it finish.");

  // Its last record says where the list is; a comment of up to 64 KiB may follow it.
  const tailAt = Math.max(0, zip.size - 65_557);
  const tail = await read(tailAt, zip.size);
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw broken();
  let count = tail.getUint16(end + 10, true);
  let listSize = tail.getUint32(end + 12, true);
  let listAt = tail.getUint32(end + 16, true);
  if (count === 0xffff || listSize === 0xffffffff || listAt === 0xffffffff) {
    // Over 4 GiB, or 65,535 files: the numbers are in a longer record before it.
    const found = end >= 20 && tail.getUint32(end - 20, true) === 0x07064b50 ? Number(tail.getBigUint64(end - 12, true)) : -1;
    if (found < 0) throw broken();
    const long = await read(found, found + 56);
    if (long.byteLength < 56 || long.getUint32(0, true) !== 0x06064b50) throw broken();
    count = Number(long.getBigUint64(32, true));
    listSize = Number(long.getBigUint64(40, true));
    listAt = Number(long.getBigUint64(48, true));
  }
  if (listAt + listSize > zip.size) throw broken();

  const list = await read(listAt, listAt + listSize);
  const names = new TextDecoder();
  const entries: Entry[] = [];
  for (let at = 0, n = 0; n < count && at + 46 <= list.byteLength; n++) {
    if (list.getUint32(at, true) !== 0x02014b50) throw broken();
    const how = list.getUint16(at + 10, true);
    let packed = list.getUint32(at + 20, true);
    let size = list.getUint32(at + 24, true);
    const [name, extra, comment] = [28, 30, 32].map((field) => list.getUint16(at + field, true));
    let from = list.getUint32(at + 42, true);
    const path = names.decode(new Uint8Array(list.buffer, list.byteOffset + at + 46, name));
    for (let field = at + 46 + name; field + 4 <= at + 46 + name + extra; field += 4 + list.getUint16(field + 2, true)) {
      if (list.getUint16(field, true) !== 1) continue;
      let next = field + 4;
      const long = () => ((next += 8), Number(list.getBigUint64(next - 8, true)));
      if (size === 0xffffffff) size = long();
      if (packed === 0xffffffff) packed = long();
      if (from === 0xffffffff) from = long();
    }
    at += 46 + name + extra + comment;
    if (path.endsWith("/")) continue;
    entries.push({
      path: path.replace(/\\/g, "/"),
      size,
      bytes: async () => {
        if (how !== 0 && how !== 8) throw new Unreadable("Its zip is packed in a way browsers can’t open. Zip it again with your computer’s own zip.");
        const head = await read(from, from + 30);
        if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw broken();
        const start = from + 30 + head.getUint16(26, true) + head.getUint16(28, true);
        const part = zip.slice(start, start + packed);
        return how === 0 ? new Uint8Array(await part.arrayBuffer()) : unpack(part, "deflate-raw", FILE_MOST);
      },
    });
  }
  return entries;
}

/* ------------------------------------------------------------------ */
/* A .tar.gz, as a panel's backup is                                   */
/* ------------------------------------------------------------------ */

/** Whether a file is one a world is read from, and not the Nether's or the End's: of a server's folder, a few in thousands. */
export const ofWorld = (path: string) => /(^|\/)(level\.dat|(playerdata|players\/data)\/[0-9a-f-]{36}\.dat|players\/\w{1,16}\.dat|region\/r\.-?\d+\.-?\d+\.mc[ar]|db\/CURRENT)$/.test(path) && !/(^|\/)(DIM-?1|the_nether|the_end)\//.test(path);

/** Goes through a tar from end to end, as it can only be read that way, and hands over each file asked for. */
async function tar(packed: Blob, want: (path: string, size: number) => boolean, take: (path: string, bytes: Uint8Array) => void, said?: (share: number) => void) {
  let read = 0;
  const count = new TransformStream<Uint8Array, Uint8Array>({
    transform(part, next) {
      read += part.length;
      said?.(read / packed.size);
      next.enqueue(part);
    },
  });
  const start = new Uint8Array(await packed.slice(0, 2).arrayBuffer());
  const stream = packed.stream().pipeThrough(count);
  const reader = (start[0] === 0x1f && start[1] === 0x8b ? stream.pipeThrough(new DecompressionStream("gzip") as ReadableWritablePair<Uint8Array, unknown> as ReadableWritablePair<Uint8Array, Uint8Array>) : stream).getReader();

  let held: Uint8Array = new Uint8Array(0);
  /** The next bytes of it: kept, or only passed over. */
  const next = async (length: number, keep: boolean): Promise<Uint8Array | undefined> => {
    const whole = new Uint8Array(keep ? length : 0);
    let at = 0;
    while (at < length) {
      if (!held.length) {
        // Cut short, the gzip round it breaks off before the tar does.
        const { done, value } = await reader.read().catch(() => {
          throw new Unreadable("It isn’t a whole backup. If it is still downloading, let it finish.");
        });
        if (done) return undefined;
        held = value;
        continue;
      }
      const part = held.subarray(0, length - at);
      if (keep) whole.set(part, at);
      at += part.length;
      held = held.subarray(part.length);
    }
    return whole;
  };
  const words = new TextDecoder();
  const field = (head: Uint8Array, from: number, length: number) => words.decode(head.subarray(from, from + length)).replace(/\0[^]*$/, "");
  let named: string | undefined;
  let sized: number | undefined;
  for (;;) {
    const head = await next(512, true);
    if (!head || head.every((byte) => byte === 0)) break;
    if (field(head, 257, 5) !== "ustar") throw new Unreadable("It isn’t a whole backup. If it is still downloading, let it finish.");
    const kind = String.fromCharCode(head[156]);
    // A size over 8 GiB is written as a number, not in digits.
    const size = sized ?? (head[124] & 128 ? Number(viewOf(head).getBigUint64(128)) : parseInt(field(head, 124, 12).trim() || "0", 8));
    const over = (512 - (size % 512)) % 512;
    if (kind === "L" || kind === "x") {
      // A path too long for its place, in a record of its own before the file.
      if (size > 2 ** 20) throw new Unreadable("A name in it is longer than any file’s.");
      const record = words.decode((await next(size, true)) ?? new Uint8Array(0));
      if (kind === "L") named = record.replace(/\0[^]*$/, "");
      else {
        named = record.match(/(?:^|\n)\d+ path=([^\n]*)\n/)?.[1] ?? named;
        sized = Number(record.match(/(?:^|\n)\d+ size=(\d+)\n/)?.[1]) || undefined;
      }
      await next(over, false);
      continue;
    }
    const prefix = field(head, 345, 155);
    const path = (named ?? (prefix ? `${prefix}/` : "") + field(head, 0, 100)).replace(/^\.\//, "");
    [named, sized] = [undefined, undefined];
    const wanted = (kind === "0" || kind === "\0") && want(path, size);
    const bytes = await next(size, wanted);
    if (!bytes) throw new Unreadable("It isn’t a whole backup. If it is still downloading, let it finish.");
    if (wanted) take(path, bytes);
    await next(over, false);
  }
  await reader.cancel().catch(() => {});
}

/** The most of a backup's world that is kept at hand; what is over it is looked for again when asked for. */
const AT_HAND = 384 * 2 ** 20;

export async function fromTar(packed: Blob, said?: (share: number) => void): Promise<Entry[]> {
  const entries: Entry[] = [];
  let kept = 0;
  await tar(
    packed,
    (path, size) => {
      if (!ofWorld(path)) return false;
      if (size > FILE_MOST) return false;
      if (kept + size <= AT_HAND) return (kept += size), true;
      entries.push({
        path,
        size,
        bytes: async () => {
          let found: Uint8Array | undefined;
          await tar(packed, (one) => one === path, (_, bytes) => (found = bytes));
          if (!found) throw new Unreadable("The backup changed while it was read.");
          return found;
        },
      });
      return false;
    },
    (path, bytes) => entries.push({ path, size: bytes.length, bytes: async () => bytes }),
    said,
  );
  return entries;
}

/** A world in one file, whichever kind: told by how it begins, as a name can say anything. */
export async function fromFile(file: Blob, said?: (share: number) => void): Promise<Entry[]> {
  const start = new Uint8Array(await file.slice(0, 262).arrayBuffer());
  const ustar = new TextDecoder().decode(start.subarray(257, 262)) === "ustar";
  if (ustar || (start[0] === 0x1f && start[1] === 0x8b)) return fromTar(file, said);
  if (start[0] === 0x52 && start[1] === 0x61 && start[2] === 0x72) throw new Unreadable("Browsers can’t open a .rar. Unpack it, and choose the folder it makes.");
  if (start[0] === 0x37 && start[1] === 0x7a) throw new Unreadable("Browsers can’t open a .7z. Unpack it, and choose the folder it makes.");
  return fromZip(file);
}

/** Files as a browser hands them over, each with its path in the folder that was chosen. */
export const fromFiles = (files: { path: string; file: Blob }[]): Entry[] =>
  files.map(({ path, file }) => ({ path, size: file.size, bytes: async () => new Uint8Array(await file.arrayBuffer()) }));

/* ------------------------------------------------------------------ */
/* NBT, the form Minecraft keeps everything in                         */
/* ------------------------------------------------------------------ */

export type Tag = number | string | Uint8Array | Int32Array | DataView | Tag[] | { [name: string]: Tag };
type Compound = { [name: string]: Tag };

const isCompound = (tag: Tag | undefined): tag is Compound =>
  typeof tag === "object" && !Array.isArray(tag) && !ArrayBuffer.isView(tag);
const compound = (tag: Tag | undefined): Compound => (isCompound(tag) ? tag : {});
const list = (tag: Tag | undefined): Tag[] => (Array.isArray(tag) ? tag : []);
const text = (tag: Tag | undefined) => (typeof tag === "string" ? tag : undefined);
const number = (tag: Tag | undefined) => (typeof tag === "number" ? tag : undefined);

/** A list of longs is left as it lies, a DataView of 8 bytes each, as it is only ever read a few bits at a time. */
export function readNbt(bytes: Uint8Array): Compound {
  const view = viewOf(bytes);
  const words = new TextDecoder();
  let at = 0;
  const string = () => {
    const length = view.getUint16(at);
    at += 2 + length;
    return words.decode(bytes.subarray(at - length, at));
  };
  const span = (each: number) => {
    const length = view.getInt32(at);
    at += 4;
    if (length < 0 || at + length * each > bytes.length) throw new RangeError("a list longer than its file");
    at += length * each;
    return [at - length * each, length] as const;
  };
  const value = (type: number, deep: number): Tag => {
    if (deep > 512) throw new RangeError("nested too deep");
    switch (type) {
      case 1: return view.getInt8(at++);
      case 2: return (at += 2), view.getInt16(at - 2);
      case 3: return (at += 4), view.getInt32(at - 4);
      case 4: return (at += 8), view.getInt32(at - 8) * 2 ** 32 + view.getUint32(at - 4);
      case 5: return (at += 4), view.getFloat32(at - 4);
      case 6: return (at += 8), view.getFloat64(at - 8);
      case 7: {
        const [from, length] = span(1);
        return bytes.subarray(from, from + length);
      }
      case 8: return string();
      case 9: {
        const inner = view.getUint8(at++);
        const length = view.getInt32(at);
        at += 4;
        const found: Tag[] = [];
        for (let n = 0; n < length; n++) found.push(value(inner, deep + 1));
        return found;
      }
      case 10: {
        const found: Compound = {};
        for (let inner = view.getUint8(at++); inner !== 0; inner = view.getUint8(at++)) {
          const name = string();
          found[name] = value(inner, deep + 1);
        }
        return found;
      }
      case 11: {
        const [from, length] = span(4);
        return Int32Array.from({ length }, (_, n) => view.getInt32(from + n * 4));
      }
      case 12: {
        const [from, length] = span(8);
        return new DataView(bytes.buffer, bytes.byteOffset + from, length * 8);
      }
      default: throw new RangeError(`no such kind of tag: ${type}`);
    }
  };
  if (view.getUint8(at++) !== 10) throw new RangeError("not a compound");
  string();
  return compound(value(10, 0));
}

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

/** A block as the game names it, without "minecraft:", and its state: facing, half, lit. */
export interface Block {
  name: string;
  state: Record<string, string>;
  /** From before 1.13 (world-old.ts); and of some of those, their neighbors tell the rest of the state. */
  numbered?: true;
  unfinished?: true;
}

const AIR: Block = { name: "air", state: {} };
/** What a few were called when they first had names: until 1.14, and until 1.17. */
const renamed = new Map([["sign", "oak_sign"], ["wall_sign", "oak_wall_sign"], ["grass_path", "dirt_path"]]);
const plainName = (name: string) => {
  const plain = name.replace(/^minecraft:/, "");
  return renamed.get(plain) ?? plain;
};

/** An entry of a section's list of blocks, as each version writes it: {Name, Properties}; since 26.3, {id, properties}, or a name alone. */
function blockOf(tag: Tag): Block {
  if (typeof tag === "string") return { name: plainName(tag), state: {} };
  const entry = compound(tag);
  const name = text(entry.Name) ?? text(entry.id) ?? text(entry[""]);
  const state = Object.entries(compound(entry.Properties ?? entry.properties)).map(([key, one]) => [key, String(one)]);
  return name ? { name: plainName(name), state: Object.fromEntries(state) } : AIR;
}

/** A section's 4,096 places in its list of blocks, of as many bits each as the list asks; before 1.16 one could lie across two longs. */
function placesIn(longs: DataView, kinds: number, across: boolean): Uint16Array {
  const bits = Math.max(4, 32 - Math.clz32(kinds - 1));
  const mask = 2 ** bits - 1;
  const perLong = Math.floor(64 / bits);
  const places = new Uint16Array(4096);
  const last = longs.byteLength / 8 - 1;
  for (let n = 0; n < 4096; n++) {
    const long = across ? (n * bits) >> 6 : Math.floor(n / perLong);
    const bit = across ? (n * bits) & 63 : (n % perLong) * bits;
    if (long > last) break;
    const high = longs.getUint32(long * 8);
    const low = longs.getUint32(long * 8 + 4);
    let place = bit >= 32 ? high >>> (bit - 32) : bit === 0 ? low : (low >>> bit) | (high << (32 - bit));
    if (bit + bits > 64 && long < last) place = (high >>> (bit - 32)) | (longs.getUint32(long * 8 + 12) << (64 - bit));
    places[n] = place & mask;
  }
  return places;
}

/** The half of a byte a place has in a list of halves, as the bits beside a block's number are kept. */
const half = (bytes: Tag | undefined, at: number) => (bytes instanceof Uint8Array ? ((bytes[at >> 1] ?? 0) >> ((at & 1) * 4)) & 15 : 0);

/** A section from before 1.13: each of its 4,096 places a number and four bits, of which the same list is made as is kept now. */
function numberedSection(blockAt: (n: number) => Block) {
  const blocks: Block[] = [];
  const known = new Map<Block, number>();
  const places = new Uint16Array(4096);
  for (let n = 0; n < 4096; n++) {
    const block = blockAt(n);
    let at = known.get(block);
    if (at === undefined) {
      known.set(block, (at = blocks.length));
      blocks.push(block);
    }
    places[n] = at;
  }
  return { blocks, places };
}

/** What only people put down, or villagers. */
const made =
  /planks|stairs|_slab|fence|_wall$|door|glass|wool|carpet|concrete|glazed|brick|torch|lantern|farmland|^(wheat|carrots|potatoes|beetroots|cobblestone|ladder|scaffolding|campfire|beacon|barrel|bookshelf|composter|crafting_table)$|dirt_path|rail$|_bed$|chest$|furnace$|^(smooth|polished|chiseled|cut)_|quartz_(block|pillar)|^(iron|gold|diamond|emerald|lapis|redstone|copper|hay|coal|netherite)_block$/;
/** What stands over that and is none of it: air, trees, and what grows. */
const over = /(^|_)air$|leaves|_log$|_wood$|grass$|fern$|snow$|vine|sapling|_tulip$|^(dandelion|poppy|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|sunflower|lilac|rose_bush|peony|dead_bush)$/;

/** What there is to see of people in a chunk, from above. */
interface Seen {
  /** The kinds of block they put on top, at how many columns, and the sum of where those are. */
  kinds: Set<string>;
  columns: number;
  x: number;
  z: number;
  /** The chests, furnaces, signs and beds no deeper than a house is high. */
  things: number;
  /** Whether the game built a village there itself. */
  village: boolean;
}

export class Chunk {
  #sections = new Map<number, { blocks: Block[]; places?: Uint16Array }>();
  #things: Tag[];
  #village: boolean;
  /** The lowest and the highest block it has anything at. */
  low = Infinity;
  high = -Infinity;

  constructor(root: Compound, old: (number: number, bits: number) => Block = numbered()) {
    const level = isCompound(root.Level) ? root.Level : root;
    const version = number(root.DataVersion) ?? 0;
    const { Blocks: all, Data: bits } = level;
    this.#things = list(level.block_entities ?? level.TileEntities);
    this.#village = Object.entries(compound(compound(level.structures ?? level.Structures).References)).some(([name, at]) => /village/i.test(name) && at instanceof DataView && at.byteLength > 0);
    if (all instanceof Uint8Array) {
      // Before 1.2 a chunk was one piece, 128 blocks high, and counted upward first.
      for (let y = 0; y < 8; y++) {
        const at = (n: number) => ((n & 15) << 11) | (((n >> 4) & 15) << 7) | (y * 16 + (n >> 8));
        this.#keep(y, numberedSection((n) => old(all[at(n)] ?? 0, half(bits, at(n)))));
      }
    }
    for (const one of list(level.sections ?? level.Sections)) {
      const section = compound(one);
      const y = number(section.Y);
      if (y === undefined) continue;
      const { Blocks: numbers, Add: more } = section;
      if (numbers instanceof Uint8Array) {
        this.#keep(y, numberedSection((n) => old((half(more, n) << 8) | (numbers[n] ?? 0), half(section.Data, n))));
        continue;
      }
      const states = compound(section.block_states);
      const blocks = list(states.palette ?? section.Palette).map(blockOf);
      const longs = states.data ?? section.BlockStates;
      this.#keep(y, { blocks, places: longs instanceof DataView && blocks.length > 1 ? placesIn(longs, blocks.length, version < 2529) : undefined });
    }
  }

  #keep(y: number, section: { blocks: Block[]; places?: Uint16Array }) {
    if (section.blocks.every((block) => /(^|_)air$/.test(block.name))) return;
    this.#sections.set(y, section);
    this.low = Math.min(this.low, y * 16);
    this.high = Math.max(this.high, y * 16 + 15);
  }

  seen(): Seen {
    const seen: Seen = { kinds: new Set(), columns: 0, x: 0, z: 0, things: 0, village: this.#village };
    const tops: number[] = [];
    for (let at = 0; at < 256; at++) {
      const [x, z] = [at & 15, at >> 4];
      let y = this.high;
      while (y >= this.low && over.test(this.at(x, y, z).name)) y--;
      tops.push(y);
      const { name, numbered } = this.at(x, y, z);
      if (!made.test(name)) continue;
      seen.kinds.add(name);
      seen.columns++;
      seen.x += x;
      seen.z += z;
      // Before 1.13 a chunk didn't say so, but every village had its lamps of black wool.
      if (numbered && name === "black_wool") seen.village = true;
    }
    for (const thing of this.#things) {
      const { x, y, z } = compound(thing);
      if (typeof x === "number" && typeof y === "number" && typeof z === "number" && y >= tops[((z & 15) << 4) | (x & 15)] - 12) seen.things++;
    }
    return seen;
  }

  /** The block at a place in it: x and z from 0 to 15, y as the game counts it. */
  at(x: number, y: number, z: number): Block {
    const section = this.#sections.get(y >> 4);
    if (!section) return AIR;
    return section.blocks[section.places?.[((y & 15) << 8) | (z << 4) | x] ?? 0] ?? AIR;
  }
}

/* ------------------------------------------------------------------ */
/* The world                                                           */
/* ------------------------------------------------------------------ */

export interface Spot {
  x: number;
  z: number;
}

/** A spot worth drawing, and how it was found. */
export interface Place extends Spot {
  why: "played" | "home" | "spawn";
}

/** The overworld's region files in a world's folder: since 26.1, since 1.2, and before it, which may still lie beside the newer. */
const OVERWORLD = [/^dimensions\/minecraft\/overworld\/region\/r\.-?\d+\.-?\d+\.mca$/, /^region\/r\.-?\d+\.-?\d+\.mca$/, /^region\/r\.-?\d+\.-?\d+\.mcr$/];
/** Its players' files: by their account's number, and before 1.7.6 by their name. */
const PLAYERS = [/^(players\/data|playerdata)\/[0-9a-f-]{36}\.dat$/, /^players\/\w{1,16}\.dat$/];

export class World {
  readonly name: string;
  /** The version that last wrote it, as the game says it: 26.4.1. */
  readonly version: string | undefined;
  readonly spawn: Spot;
  /** Where each player's bed or respawn point is, and those without one, where they last were. */
  readonly homes: Spot[];
  readonly regions: Map<string, Entry>;

  /** What its blocks from before 1.13 are called. */
  readonly #old: (number: number, bits: number) => Block;

  private constructor(name: string, version: string | undefined, spawn: Spot, homes: Spot[], regions: Map<string, Entry>, old: (number: number, bits: number) => Block) {
    [this.name, this.version, this.spawn, this.homes, this.regions, this.#old] = [name, version, spawn, homes, regions, old];
  }

  #open = new Map<string, Promise<Uint8Array>>();
  #chunks = new Map<string, Promise<Chunk | undefined>>();

  /**
   * Finds the world among the files: a world's own folder, one in .minecraft/saves, or a whole server's, whose plugins
   * and libraries are passed over. Of several worlds, the one with the most on disk.
   */
  static async from(entries: Entry[]): Promise<World> {
    const roots = entries.filter(({ path }) => /(^|\/)level\.dat$/.test(path)).map(({ path }) => path.slice(0, -"level.dat".length));
    const worlds = roots
      .map((root) => {
        const inside = entries.filter(({ path, size }) => path.startsWith(root) && size > 8192);
        const files = OVERWORLD.map((kind) => inside.filter(({ path }) => kind.test(path.slice(root.length)))).find((some) => some.length) ?? [];
        return { root, files, size: files.reduce((sum, { size }) => sum + size, 0) };
      })
      .sort((a, b) => b.size - a.size);
    const found = worlds[0];
    if (!found?.files.length) {
      if (entries.some(({ path }) => /(^|\/)db\/CURRENT$/.test(path)) || entries.some(({ path }) => /\.mcworld$/.test(path))) {
        throw new Unreadable("This is a Bedrock world. Only Minecraft: Java Edition’s can be drawn so far.");
      }
      throw new Unreadable(
        roots.length
          ? "Its level.dat is there, but its region folder, where the blocks are, is not. Choose the whole world folder. A world last opened before Beta 1.3, in 2011, has none, and can’t be drawn."
          : "There is no Minecraft: Java Edition world in it. Choose the folder that has level.dat in it, or a zip of that folder.",
      );
    }
    const { root, files } = found;
    const bytesOf = async (path: string) => {
      const entry = entries.find((one) => one.path === root + path);
      return entry && readNbt(await unpack(await entry.bytes(), "gzip", CHUNK_MOST));
    };
    const level = await bytesOf("level.dat").catch(() => undefined);
    const data = compound(level?.Data);
    const spawn = spotOf(compound(data.spawn ?? data.Spawn).pos) ?? { x: number(data.SpawnX) ?? 0, z: number(data.SpawnZ) ?? 0 };

    const [players = []] = PLAYERS.map((kind) => entries.filter(({ path }) => path.startsWith(root) && kind.test(path.slice(root.length)))).filter((some) => some.length);
    const homes = (
      await Promise.all(
        players.slice(0, 200).map(async (one) => {
          try {
            return homeOf(readNbt(await unpack(await one.bytes(), "gzip", CHUNK_MOST)));
          } catch {
            return undefined; // one player's broken file is not the world's
          }
        }),
      )
    ).filter((home): home is Spot => home !== undefined);
    // Played alone, its one player is in level.dat, and before 1.3 nowhere else.
    const alone = !players.length && isCompound(data.Player) && homeOf(data.Player);
    if (alone) homes.push(alone);

    const regions = new Map(files.map((file) => [file.path.match(/r\.(-?\d+)\.(-?\d+)\.mc[ar]$/)!.slice(1).join(","), file]));
    return new World(text(data.LevelName) ?? "", text(compound(data.Version).Name), spawn, homes, regions, numbered(moddedIn(level)));
  }

  /** A region file, kept once read: a place takes up to four. */
  #region(key: string): Promise<Uint8Array> | undefined {
    const entry = this.regions.get(key);
    if (!entry) return undefined;
    let open = this.#open.get(key);
    if (!open) {
      if (this.#open.size >= 6) this.#open.delete(this.#open.keys().next().value!);
      this.#open.set(key, (open = entry.bytes()));
    }
    return open;
  }

  /** A chunk's NBT, unpacked; nothing where none was ever made, or it can't be read. */
  async #raw(region: Uint8Array, cx: number, cz: number): Promise<Uint8Array | undefined> {
    const view = viewOf(region);
    const where = view.getUint32(((cx & 31) + (cz & 31) * 32) * 4);
    const from = (where >>> 8) * 4096;
    if (!where || from + 5 > region.length) return undefined;
    const length = view.getUint32(from);
    const how = region[from + 4];
    if (length < 2 || from + 4 + length > region.length) return undefined;
    const packed = region.subarray(from + 5, from + 4 + length);
    try {
      if (how === 3) return packed;
      if (how === 1 || how === 2) return await unpack(packed, how === 1 ? "gzip" : "deflate", CHUNK_MOST);
    } catch {
      return undefined;
    }
    // Over 1 MiB, kept in a file of its own, or LZ4, which a server has to be told to use.
    if (how === 4) this.#lz4 = true;
    return undefined;
  }
  #lz4 = false;

  async #read(cx: number, cz: number): Promise<Chunk | undefined> {
    const region = await this.#region(`${cx >> 5},${cz >> 5}`);
    const raw = region && (await this.#raw(region, cx, cz));
    try {
      return raw && new Chunk(readNbt(raw), this.#old);
    } catch {
      return undefined;
    }
  }

  /** A chunk, kept once read, as the same place is drawn again in other sizes. */
  chunk(cx: number, cz: number): Promise<Chunk | undefined> {
    const key = `${cx},${cz}`;
    let chunk = this.#chunks.get(key);
    if (!chunk) this.#chunks.set(key, (chunk = this.#read(cx, cz)));
    return chunk;
  }

  /**
   * Where its players have built and been the most, then their homes and the spawn. The game counts in each chunk how
   * long players have been near it (InhabitedTime), which is the same for all round a base, so the likeliest of those are
   * where the most chests, furnaces, signs and beds stand (block entities). But the game puts such things deep under the
   * ground itself, and builds villages, and a picture is seen from above: so of the likeliest it takes the one with the most
   * to see of what people made, and the most kept there. Looked for in the regions with a home or the spawn in them, as a
   * big world has thousands.
   */
  async places(said: (share: number) => void = () => {}): Promise<Place[]> {
    const spots = [...this.homes, this.spawn];
    const near = new Map<string, number>();
    for (const { x, z } of spots) {
      const key = `${x >> 9},${z >> 9}`;
      if (this.regions.has(key)) near.set(key, (near.get(key) ?? 0) + 1);
    }
    // A spawn no one ever came to, as on a server that moved it: the biggest file then.
    if (!near.size) near.set([...this.regions].sort(([, a], [, b]) => b.size - a.size)[0][0], 1);
    const regions = [...near].sort(([, a], [, b]) => b - a).slice(0, 6).map(([key]) => key);

    const chunks = new Map<string, { cx: number; cz: number; time?: number; things: number }>();
    for (const [done, key] of regions.entries()) {
      const region = await this.#region(key);
      const [rx, rz] = key.split(",").map(Number);
      // A row of them at a time, so the page it runs in is never held up for long.
      for (let z = 0; region && z < 32; z++) {
        await Promise.all(
          Array.from({ length: 32 }, async (_, x) => {
            const [cx, cz] = [rx * 32 + x, rz * 32 + z];
            const raw = await this.#raw(region, cx, cz);
            if (raw) chunks.set(`${cx},${cz}`, { cx, cz, time: longAfter(raw, "InhabitedTime"), things: countAfter(raw, "block_entities") || countAfter(raw, "TileEntities") });
          }),
        );
        said((done + (z + 1) / 32) / regions.length);
      }
    }
    if (!chunks.size && this.#lz4) throw new Unreadable("Its server packs it with LZ4, which can’t be read here yet.");

    const found: Place[] = [];
    let longest = 0;
    let uncounted = false;
    for (const { time } of chunks.values()) [longest, uncounted] = [Math.max(longest, time ?? 0), uncounted || time === undefined];
    // Ten minutes, in ticks: less than that is someone passing by. Before 1.6 it wasn't counted, so there it may be any:
    // beside chunks that say, one that doesn't counts for half; where none does, that tells no place from another.
    if (longest >= 12_000 || uncounted) {
      const share = (time: number | undefined) => (time === undefined ? (longest ? 0.5 : 1) : longest && time / longest);
      // The likeliest chunk of every four by four, so it isn't one place many times over; and wherever a player's bed is.
      const likely = new Map<string, { cx: number; cz: number; likely: number }>();
      for (const { cx, cz, time, things } of chunks.values()) {
        const [key, one] = [`${cx >> 2},${cz >> 2}`, { cx, cz, likely: (1 + things) * share(time) }];
        if (one.likely > (likely.get(key)?.likely ?? 0)) likely.set(key, one);
      }
      const beds = new Map(this.homes.map(({ x, z }) => [`${x >> 4},${z >> 4}`, { cx: x >> 4, cz: z >> 4 }]));
      const looked = new Map<string, Seen | undefined>();
      let best: { score: number; x: number; z: number } | undefined;
      for (const { cx, cz } of [...[...beds.values()].slice(0, 8), ...[...likely.values()].sort((a, b) => b.likely - a.likely).slice(0, 24)]) {
        const kinds = new Set<string>();
        let [columns, things, x, z, lived, village] = [0, 0, 0, 0, 0, false];
        for (let n = 0; n < 9; n++) {
          const key = `${cx - 1 + (n % 3)},${cz - 1 + Math.floor(n / 3)}`;
          const one = chunks.get(key);
          if (one && !looked.has(key)) looked.set(key, (await this.#read(one.cx, one.cz))?.seen());
          const seen = looked.get(key);
          if (!one || !seen) continue;
          for (const kind of seen.kinds) kinds.add(kind);
          columns += seen.columns;
          things += seen.things;
          x += one.cx * 16 * seen.columns + seen.x;
          z += one.cz * 16 * seen.columns + seen.z;
          lived = Math.max(lived, share(one.time));
          village ||= seen.village;
        }
        // By how many kinds there are as well: a house is of a dozen, and the wide roof of a farm of one.
        const score = (kinds.size * Math.sqrt(columns) * (1 + things) * lived) / (village ? 4 : 1);
        if (score > (best?.score ?? 24)) best = { score, x: Math.round(x / columns), z: Math.round(z / columns) };
      }
      if (best) found.push({ x: best.x, z: best.z, why: "played" });
    }
    const far = (spot: Spot) => found.every((one) => Math.hypot(one.x - spot.x, one.z - spot.z) > 48);
    for (const home of this.homes) if (found.length < 4 && far(home) && this.#has(home)) found.push({ ...home, why: "home" });
    if (far(this.spawn) && this.#has(this.spawn)) found.push({ ...this.spawn, why: "spawn" });
    if (!found.length) {
      // Nothing above is in it: the middle of its biggest region.
      const [rx, rz] = regions[0].split(",").map(Number);
      found.push({ x: rx * 512 + 256, z: rz * 512 + 256, why: "spawn" });
    }
    return found;
  }

  #has = ({ x, z }: Spot) => this.regions.has(`${x >> 9},${z >> 9}`);
}

/** What the numbers its mods were given stand for, as Forge wrote it in level.dat before 1.13, and before 1.8 with a mark before each block. */
function moddedIn(level: Compound | undefined): Map<number, string> {
  const forge = compound(level?.FML);
  const since8 = list(compound(compound(forge.Registries)["minecraft:blocks"]).ids);
  const before8 = list(forge.ItemData).filter((one) => text(compound(one).K)?.startsWith("\x01"));
  return new Map(
    (since8.length ? since8 : before8).flatMap((one): [number, string][] => {
      const { K: name, V: at } = compound(one);
      return typeof name === "string" && typeof at === "number" ? [[at, plainName(name.replace("\x01", "").toLowerCase())]] : [];
    }),
  );
}

function spotOf(tag: Tag | undefined): Spot | undefined {
  if (tag instanceof Int32Array && tag.length === 3) return { x: tag[0], z: tag[2] };
  if (Array.isArray(tag) && tag.length === 3 && tag.every((one) => typeof one === "number")) return { x: Math.floor(tag[0] as number), z: Math.floor(tag[2] as number) };
  return undefined;
}

function homeOf(player: Compound): Spot | undefined {
  const overworld = (tag: Tag | undefined) => tag === undefined || tag === 0 || tag === "minecraft:overworld";
  const respawn = compound(player.respawn);
  if (overworld(respawn.dimension) && respawn.pos) return spotOf(respawn.pos);
  if (overworld(player.SpawnDimension) && number(player.SpawnX) !== undefined) return { x: number(player.SpawnX)!, z: number(player.SpawnZ) ?? 0 };
  return overworld(player.Dimension) ? spotOf(player.Pos) : undefined;
}

/** Where a tag of this kind and name starts its value in a chunk, without reading the rest: what makes a thousand chunks quick. */
function after(raw: Uint8Array, kind: number, name: string): number {
  const first = name.charCodeAt(0);
  for (let at = raw.indexOf(first, 3); at !== -1; at = raw.indexOf(first, at + 1)) {
    if (raw[at - 3] !== kind || raw[at - 2] !== 0 || raw[at - 1] !== name.length) continue;
    let n = 1;
    while (n < name.length && raw[at + n] === name.charCodeAt(n)) n++;
    if (n === name.length) return at + name.length;
  }
  return -1;
}

function longAfter(raw: Uint8Array, name: string): number | undefined {
  const at = after(raw, 4, name);
  return at < 0 || at + 8 > raw.length ? undefined : viewOf(raw).getInt32(at) * 2 ** 32 + viewOf(raw).getUint32(at + 4);
}

function countAfter(raw: Uint8Array, name: string): number {
  const at = after(raw, 9, name);
  return at < 0 || at + 5 > raw.length ? 0 : Math.max(0, viewOf(raw).getInt32(at + 1));
}
