// Copied from design (src/art/world.ts) by design.mjs. Change it there, then run `node design.mjs`.
/**
 * A place in a Minecraft world, drawn as one of our islands: the same angle, outlines and light as the scenes have
 * (voxel.ts), by day and by night, from the world's own blocks (world-files.ts) in our own colors (world-blocks.ts).
 *
 * A scene is a few dozen blocks, each shadow worked out against all the others. A place is tens of thousands, so here the
 * blocks stand in a grid, and a side looks for its light only where it comes from.
 *
 * x runs east, down to the right on screen, y runs south, down to the left, and z is up, all in blocks: it is seen from
 * the south-east, as the sun stands in the west.
 */
import { goose, kinds } from "./kit";
import { onScreen, BLOCK, type Scene, type Shade } from "./voxel";
import { fills, lookOf, type Look, type Part } from "./world-blocks";
import type { Block, Spot } from "./world-files";
import { settled } from "./world-old";

/** Whatever blocks can be read from, a square of 16 by 16 at a time: a World, or one made up (world-example.ts). */
export interface Blocks {
  chunk(cx: number, cz: number): Promise<{ low: number; high: number; at(x: number, y: number, z: number): Block } | undefined>;
}

/* The light, as the renderer has it (voxel.ts), where what each of these is for is told. */
const FALL = { x: 0.45, y: -0.3 };
const SHADE = 0.24;
const MOON = [0.12, 0.17, 0.3];
const MOON_ON_GOOSE = [0.4, 0.48, 0.7];
const SKY = [0.007, 0.012, 0.032];
const FADE = 0.4;
const LAMP = 1.5;
const MOONSHADE = 0.36;
const OUTLINE = "#161616";

/** The grounds a picture of a place stands on: the home page's sky, Blue 90, and what is left of it by night. */
export const skies = { day: "#001d6c", night: "#0a0f1f" };

type Point = [a: number, b: number];

/** A side of a block as it is painted: its corners on screen, its color by day and by night, and the shadow on it. */
interface Face {
  points: number[];
  day: string;
  night: string;
  outlined: boolean;
  /** How much of it there is to see, where it is seen through; and by night, as a lit window is seen from outside. */
  clear?: number;
  lit?: number;
  shadow?: number[][];
  /** How dark the moon's shadow is on it. */
  dark: number;
}

export interface Picture {
  faces: Face[];
  /** The box it is drawn in, on screen, at 24 pixels from a block's middle to its side. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/* ------------------------------------------------------------------ */
/* The place, as a grid                                                */
/* ------------------------------------------------------------------ */

/** What the land is made of, as against what is built on it or grows there. */
const land =
  /^(grass_block|dirt|coarse_dirt|rooted_dirt|podzol|mycelium|stone|deepslate|granite|diorite|andesite|tuff|calcite|gravel|clay|mud|moss_block|snow_block|powder_snow|ice|packed_ice|water|lava|bedrock|netherrack|end_stone|farmland|dirt_path)$|(^|_)(sand|sandstone|terracotta|ore|nylium)$/;

class Grid {
  readonly looks: (Look | null)[];
  readonly n: number;
  readonly low: number;
  readonly h: number;

  constructor(n: number, low: number, h: number) {
    [this.n, this.low, this.h] = [n, low, h];
    this.looks = new Array(n * n * h).fill(null);
  }
  index = (x: number, y: number, z: number) => (z * this.n + y) * this.n + x;
  inside = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < this.n && y < this.n && z < this.h;
  at = (x: number, y: number, z: number): Look | null => (this.inside(x, y, z) ? this.looks[this.index(x, y, z)] : null);
}

/** A number from 0 to 1 that is always the same for a spot, for the ragged foot of the island. */
const chance = (x: number, y: number) => {
  const one = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return one - Math.floor(one);
};

/**
 * The blocks of a square `size` blocks wide round a spot, from the top of the highest thing there to a few blocks under
 * the land, whose foot is ragged and deepest in front, as our islands' are. Of the ground only that much is taken: the
 * caves under a base are its owner's. Where the edge cuts through one, it is drawn full.
 */
async function gather(world: Blocks, spot: Spot, size: number): Promise<Grid | undefined> {
  const west = Math.round(spot.x - size / 2);
  const north = Math.round(spot.z - size / 2);
  const chunks = new Map<string, Awaited<ReturnType<Blocks["chunk"]>>>();
  const wanted: [number, number][] = [];
  for (let cz = north >> 4; cz <= (north + size - 1) >> 4; cz++) for (let cx = west >> 4; cx <= (west + size - 1) >> 4; cx++) wanted.push([cx, cz]);
  await Promise.all(wanted.map(async ([cx, cz]) => chunks.set(`${cx},${cz}`, await world.chunk(cx, cz))));
  const blockAt = (x: number, y: number, height: number) =>
    chunks.get(`${(west + x) >> 4},${(north + y) >> 4}`)?.at((west + x) & 15, height, (north + y) & 15);

  const there = [...chunks.values()].filter((chunk) => chunk !== undefined && chunk.high > -Infinity);
  if (!there.length) return undefined;
  const [lowest, highest] = [Math.min(...there.map((one) => one!.low)), Math.max(...there.map((one) => one!.high))];

  // Each column's highest block and where its land begins. A corner of the square is left out, as of our islands'.
  const cut = Math.round(size / 10);
  const column = (x: number, y: number, from: number) => {
    const [a, b] = [Math.min(x, size - 1 - x), Math.min(y, size - 1 - y)];
    let top = -Infinity;
    let ground = -Infinity;
    for (let height = from; a + b >= cut + (chance(x, y) < 0.4 ? 1 : 0) && height >= lowest; height--) {
      const block = blockAt(x, y, height);
      if (!block || !lookOf(block)) continue;
      if (top === -Infinity) top = height;
      if (land.test(block.name)) {
        ground = height;
        break;
      }
      // Under a floating island of someone's own, there may be no land at all.
      if (top - height > 96) break;
    }
    return { top, land: ground === -Infinity && top > -Infinity ? top - 1 : ground };
  };
  const columns: { top: number; land: number }[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) columns.push(column(x, y, highest));
  // What only a block or two reach, far over all the rest, is left out: a pillar someone climbed, or a block left hanging,
  // for which everything else would be drawn small.
  const most = columns.map((one) => one.top).sort((a, b) => b - a)[Math.round(size / 8)] + Math.round(size / 2);
  for (const [at, one] of columns.entries()) if (one.top > most) columns[at] = column(at % size, Math.floor(at / size), most);
  const lands = columns.map((one) => one.land).filter((one) => one > -Infinity).sort((a, b) => a - b);
  if (!lands.length) return undefined;
  // The foot lies under the lowest land, but for a hole or a deep sea, which would make a tower of it.
  const foot = Math.max(lands[Math.floor(lands.length * 0.03)], lands[Math.floor(lands.length / 2)] - Math.round(size / 3)) - 2;
  const thick = Math.max(3, Math.round(size / 7));

  const low = foot - thick - 2;
  const grid = new Grid(size, low, Math.max(...columns.map((one) => one.top)) - low + 2);
  const leaves = new Set<number>();
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const column = columns[y * size + x];
      if (column.top === -Infinity) continue;
      const deep = Math.max(0, 1 - Math.hypot(size - 1 - x, size - 1 - y) / (size * 0.95));
      const down = Math.min(column.land - 1, foot) - Math.round(thick * deep + chance(x >> 1, y >> 1) * 1.6);
      const edge = x === size - 1 || y === size - 1 || columns[y * size + x + 1]?.top === -Infinity || columns[(y + 1) * size + x]?.top === -Infinity;
      // From the top down, so a pond cut through shows its water to the bed, and a cave under it none.
      let sea = true;
      for (let height = column.top; height >= Math.max(down, low); height--) {
        const block = blockAt(x, y, height);
        let look = block ? lookOf(settled(block, (east, south, up) => blockAt(x + east, y + south, height + up))) : null;
        if (height <= column.land) sea &&= look?.liquid !== undefined;
        if (edge && height < column.land && !sea && !fills(look)) look = kinds.stone;
        if (look === kinds.grass && (x * 5 + y * 3) % 4 === 0) look = kinds.grassDark;
        const at = grid.index(x, y, height - low);
        grid.looks[at] = look;
        if (block && look && /leaves/.test(block.name)) leaves.add(at);
      }
    }
  }
  prune(grid, leaves);
  return grid;
}

/** Takes out the leaves that hang on nothing, as the tree they are of stands outside the square. */
function prune(grid: Grid, leaves: Set<number>) {
  const { n, looks } = grid;
  const steps = [1, -1, n, -n, n * n, -n * n];
  const held = new Set<number>();
  let edge = [...leaves].filter((at) => steps.some((step) => looks[at + step] && !leaves.has(at + step)));
  for (const at of edge) held.add(at);
  while (edge.length) {
    edge = edge.flatMap((at) => steps.map((step) => at + step).filter((there) => leaves.has(there) && !held.has(there) && held.add(there)));
  }
  for (const at of leaves) if (!held.has(at)) looks[at] = null;
}

/* ------------------------------------------------------------------ */
/* Light                                                               */
/* ------------------------------------------------------------------ */

const toLight = (hex: string) =>
  [1, 3, 5].map((at) => {
    const share = parseInt(hex.slice(at, at + 2), 16) / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
const toHex = (light: number[]) =>
  `#${light
    .map((value) => {
      const share = Math.min(Math.max(value, 0), 1);
      const out = share <= 0.0031308 ? share * 12.92 : 1.055 * share ** (1 / 2.4) - 0.055;
      return Math.round(out * 255).toString(16).padStart(2, "0");
    })
    .join("")}`;

/** The light each cell has from every lamp at night, going out from each through the air a block at a time, and round corners, never through a wall. */
function lamplight(grid: Grid): (x: number, y: number, z: number) => [number, number, number] {
  const { n, h } = grid;
  const light = new Float32Array(n * n * h * 3);
  const steps = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const seen = new Int32Array(n * n * h).fill(-1);
  for (let z = 0, lamp = 0; z < h; z++) {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const look = grid.at(x, y, z);
        if (!look || !("glow" in look) || !look.glow) continue;
        // One walled in lights nothing, as lava far under the ground.
        if (steps.every(([dx, dy, dz]) => fills(grid.at(x + dx, y + dy, z + dz)))) continue;
        const [color, reach] = [toLight(look.glow.color), look.glow.reach];
        lamp++;
        let edge = [[x, y, z]];
        seen[grid.index(x, y, z)] = lamp;
        for (let gone = 0; edge.length && gone < reach; gone++) {
          const strength = (1 - gone / reach) ** 1.5;
          const next: number[][] = [];
          for (const [cx, cy, cz] of edge) {
            const at = grid.index(cx, cy, cz);
            // Two torches side by side are brighter than one, but a lake of lava is not a sun.
            for (let axis = 0; axis < 3; axis++) light[at * 3 + axis] = Math.max(light[at * 3 + axis], color[axis] * strength) + color[axis] * strength * 0.04;
            for (const [dx, dy, dz] of steps) {
              const [tx, ty, tz] = [cx + dx, cy + dy, cz + dz];
              if (!grid.inside(tx, ty, tz)) continue;
              const there = grid.index(tx, ty, tz);
              if (seen[there] === lamp || fills(grid.looks[there])) continue;
              seen[there] = lamp;
              next.push([tx, ty, tz]);
            }
          }
          edge = next;
        }
      }
    }
  }
  return (x, y, z) => {
    if (!grid.inside(x, y, z)) return [0, 0, 0];
    const at = grid.index(x, y, z) * 3;
    return [light[at], light[at + 1], light[at + 2]];
  };
}

const own = new Map<string, number[]>();
function byNight(fill: string, lamps: number[], on: "any" | "goose" = "any"): [string, number] {
  let color = own.get(fill);
  if (!color) own.set(fill, (color = toLight(fill)));
  const [moon, fade] = on === "goose" ? [MOON_ON_GOOSE, 0] : [MOON, FADE];
  const gray = color[0] * 0.21 + color[1] * 0.72 + color[2] * 0.07;
  const lit = lamps.map((one) => Math.min(LAMP * one, 1));
  return [
    toHex(color.map((value, axis) => (value + (gray - value) * fade) * moon[axis] + value * lit[axis] + SKY[axis])),
    MOONSHADE * (1 - 0.85 * Math.max(...lit)),
  ];
}

/* ------------------------------------------------------------------ */
/* Shadows                                                             */
/* ------------------------------------------------------------------ */

/** What is left of a shape without hollows, inside a rectangle. */
function clip(shape: Point[], from: Point, to: Point): Point[] {
  for (const axis of [0, 1] as const) {
    for (const [edge, side] of [[from[axis], 1], [to[axis], -1]]) {
      const kept: Point[] = [];
      for (let at = 0; at < shape.length; at++) {
        const point = shape[at];
        const last = shape[(at + shape.length - 1) % shape.length];
        const [here, there] = [(point[axis] - edge) * side >= 0, (last[axis] - edge) * side >= 0];
        if (here !== there) {
          const share = (edge - last[axis]) / (point[axis] - last[axis]);
          kept.push([last[0] + (point[0] - last[0]) * share, last[1] + (point[1] - last[1]) * share]);
        }
        if (here) kept.push(point);
      }
      shape = kept;
      if (!shape.length) return shape;
    }
  }
  return shape;
}

const whole: Part[] = [[0, 0, 0, 16, 16, 16]];

/** The boxes a cell throws a shadow from, in blocks; none for what light goes through, nor for what is too small to. */
const solids = (look: Look | null): Part[] =>
  !look || look.clear || look.liquid ? [] : (look.parts ?? whole).filter(([, , , w, d, h]) => h > 2 && w * d >= 9);

/**
 * The shadows on a top, at height `at`, or on a left side, at `at` along y: each box on the way to the light swept along
 * it, and what lands on the side kept. The way to the light goes a block up for 0.45 west and 0.3 south.
 */
function shadows(grid: Grid, on: "top" | "left", at: number, from: Point, to: Point): Point[][] {
  const [a, b] = on === "top" ? [FALL.x, FALL.y] : [FALL.x / -FALL.y, 1 / FALL.y];
  const found: Point[][] = [];
  const full = (to[0] - from[0]) * (to[1] - from[1]);
  const first = Math.floor(at + 0.001);
  const last = on === "top" ? grid.h : Math.min(grid.n, first + Math.ceil(grid.h * -FALL.y) + 1);
  for (let layer = first; layer < last; layer++) {
    const [near, far] = [Math.max(0, layer - at), layer + 1 - at];
    const x0 = Math.floor(from[0] - far * a);
    const x1 = Math.floor(to[0] - near * a - 0.001);
    const [c0, c1] = [Math.floor(from[1] - near * b), Math.floor(to[1] - far * b - 0.001)];
    for (let x = Math.max(0, x0); x <= Math.min(grid.n - 1, x1); x++) {
      for (let across = Math.max(0, c0); across <= c1; across++) {
        for (const [px, py, pz, w, d, h] of solids(on === "top" ? grid.at(x, across, layer) : grid.at(x, layer, across))) {
          const [left, right] = [x + px / 16, x + (px + w) / 16];
          const [bottom, top] = on === "top" ? [across + py / 16, across + (py + d) / 16] : [across + pz / 16, across + (pz + h) / 16];
          const [low, high] = on === "top" ? [layer + pz / 16 - at, layer + (pz + h) / 16 - at] : [layer + py / 16 - at, layer + (py + d) / 16 - at];
          if (high < 0.001) continue;
          const start = Math.max(low, 0);
          const shape = clip(
            [
              [left + start * a, top + start * b], [right + start * a, top + start * b], [right + high * a, top + high * b],
              [right + high * a, bottom + high * b], [left + high * a, bottom + high * b], [left + start * a, bottom + start * b],
            ],
            from,
            to,
          );
          let size = 0;
          for (let n = 0; n < shape.length; n++) {
            const [p, q] = [shape[n], shape[(n + 1) % shape.length]];
            size += p[0] * q[1] - q[0] * p[1];
          }
          size = Math.abs(size) / 2;
          if (size < 0.002) continue;
          // All of it in shadow: nothing more can fall on it.
          if (size > full * 0.999) return [shape];
          found.push(shape);
        }
      }
    }
  }
  return found;
}

/* ------------------------------------------------------------------ */
/* The picture                                                         */
/* ------------------------------------------------------------------ */

const place = (x: number, y: number, z: number) => onScreen([x * BLOCK, y * BLOCK, z * BLOCK]);

/**
 * Draws a square of a world `size` blocks wide round a spot; nothing where nobody has been. The goose stands in it unless
 * it is told not to, as where two pictures show what changed, and it would be one of the changes.
 */
export async function drawPlace(world: Blocks, spot: Spot, size: number, { goose: withGoose = true } = {}): Promise<Picture | undefined> {
  const grid = await gather(world, spot, size);
  if (!grid) return undefined;
  const { n, h } = grid;
  const lamps = lamplight(grid);
  const faces: Face[] = [];
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

  const face = (
    side: "top" | "left" | "right",
    [x, y, z]: number[],
    [w, d, t]: number[],
    fill: string,
    lit: number[],
    options: { outlined: boolean; clear?: number; glows?: boolean; on?: "any" | "goose" },
  ) => {
    const corners =
      side === "top"
        ? [place(x, y, z + t), place(x + w, y, z + t), place(x + w, y + d, z + t), place(x, y + d, z + t)]
        : side === "left"
          ? [place(x, y + d, z + t), place(x + w, y + d, z + t), place(x + w, y + d, z), place(x, y + d, z)]
          : [place(x + w, y, z + t), place(x + w, y + d, z + t), place(x + w, y + d, z), place(x + w, y, z)];
    for (const [sx, sy] of corners) {
      if (sx < bounds.minX) bounds.minX = sx;
      if (sx > bounds.maxX) bounds.maxX = sx;
      if (sy < bounds.minY) bounds.minY = sy;
      if (sy > bounds.maxY) bounds.maxY = sy;
    }
    const [night, dark] = options.glows ? [fill, 0] : byNight(fill, lit, options.on);
    const one: Face = { points: corners.flat(), day: fill, night, outlined: options.outlined, clear: options.clear, dark };
    if (options.clear) one.lit = Math.min(0.95, options.clear + 0.7 * Math.max(...lit));
    if (side !== "right" && !options.clear && !options.glows && options.on !== "goose") {
      const shapes = side === "top" ? shadows(grid, "top", z + t, [x, y], [x + w, y + d]) : shadows(grid, "left", y + d, [x, z], [x + w, z + t]);
      if (shapes.length) one.shadow = shapes.map((shape) => shape.flatMap(([a, b]) => (side === "top" ? place(a, b, z + t) : place(a, y + d, b))));
    }
    faces.push(one);
  };

  const stands = withGoose ? gooseSpot(grid) : undefined;
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      for (let z = 0; z < h; z++) {
        if (stands && x === stands.x + 1 && y === stands.y + 2 && z === stands.z) addGoose(stands, lamps, face);
        const look = grid.looks[grid.index(x, y, z)];
        if (!look) continue;
        const [over, left, right] = [grid.at(x, y, z + 1), grid.at(x, y + 1, z), grid.at(x + 1, y, z)];
        const glows = Boolean(look.glow) && look.liquid !== "water";

        if (look.liquid) {
          const same = (other: Look | null) => other?.liquid === look.liquid;
          const t = same(over) ? 1 : 0.875;
          const all = { outlined: !same(over), glows };
          if (!same(over) && !fills(over)) face("top", [x, y, z], [1, 1, t], look.top, lamps(x, y, z + 1), all);
          if (!same(left) && !fills(left)) face("left", [x, y, z], [1, 1, t], look.left, lamps(x, y + 1, z), { ...all, outlined: true });
          if (!same(right) && !fills(right)) face("right", [x, y, z], [1, 1, t], look.right, lamps(x + 1, y, z), { ...all, outlined: true });
          continue;
        }

        if (look.parts) {
          const lit = lamps(x, y, z);
          const parts = look.parts.length > 1 ? [...look.parts].sort((a, b) => (a[2] + a[5] <= b[2] ? -1 : b[2] + b[5] <= a[2] ? 1 : a[0] + a[1] + (a[3] + a[4]) / 2 - b[0] - b[1] - (b[3] + b[4]) / 2)) : look.parts;
          for (const [px, py, pz, w, d, t] of parts) {
            const [from, box] = [[x + px / 16, y + py / 16, z + pz / 16], [w / 16, d / 16, t / 16]];
            // A slab or a step reads as a block; a post or a flower with an outline would be all outline.
            const all = { outlined: w * d >= 100 && t >= 5, clear: look.clear, glows };
            if (!(pz + t === 16 && fills(over))) face("top", from, box, look.top, lit, all);
            if (!(py + d === 16 && fills(left))) face("left", from, box, look.left, lit, all);
            if (!(px + w === 16 && fills(right))) face("right", from, box, look.right, lit, all);
          }
          continue;
        }

        const hides = (other: Look | null) => fills(other) || (look.clear !== undefined && other === look) || (other?.liquid !== undefined && look.clear === undefined);
        const all = { outlined: true, clear: look.clear, glows };
        if (!fills(over) && !(look.clear && over === look) && !(over?.liquid && !look.clear)) face("top", [x, y, z], [1, 1, 1], look.top, lamps(x, y, z + 1), all);
        for (const [side, other, color, lit] of [
          ["left", left, look.left, () => lamps(x, y + 1, z)],
          ["right", right, look.right, () => lamps(x + 1, y, z)],
        ] as const) {
          if (hides(other)) continue;
          face(side, [x, y, z], [1, 1, 1], color, lit(), all);
          const lip: Shade | undefined = look.lip;
          if (lip && !fills(over)) face(side, [x, y, z + 0.75], [1, 1, 0.25], lip[side], lit(), all);
        }
      }
    }
  }
  return { faces, x: bounds.minX, y: bounds.minY, width: bounds.maxX - bounds.minX, height: bounds.maxY - bounds.minY };
}

/* ------------------------------------------------------------------ */
/* The goose                                                           */
/* ------------------------------------------------------------------ */

interface Stand {
  x: number;
  y: number;
  z: number;
}

/**
 * Somewhere in the open for the goose to stand: level ground three blocks by five, nothing over it, and nothing between
 * it and whoever looks, as near the middle as there is.
 */
function gooseSpot(grid: Grid): Stand | undefined {
  const { n, h } = grid;
  const tops = new Int32Array(n * n).fill(-1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let z = h - 1; z >= 0; z--) if (grid.at(x, y, z)) { tops[y * n + x] = z; break; }
  const middle = (n - 1) / 2;
  // Toward the viewer goes a block east, a block south and six sevenths of one up.
  const seen = (x: number, y: number, z: number) => {
    for (let step = 1; step < n; step++) if (grid.at(Math.floor(x + step), Math.floor(y + step), Math.floor(z + (step * 6) / 7))) return false;
    return true;
  };
  let best: (Stand & { far: number }) | undefined;
  for (let y = 1; y < n - 6; y++) {
    for (let x = 1; x < n - 4; x++) {
      const z = tops[y * n + x];
      if (z < 0 || !fills(grid.at(x, y, z))) continue;
      const far = Math.hypot(x + 1.5 - middle, y + 2 - middle);
      if (best && far >= best.far) continue;
      let level = true;
      for (let dy = 0; level && dy < 5; dy++) for (let dx = 0; level && dx < 3; dx++) level = tops[(y + dy) * n + x + dx] === z && fills(grid.at(x + dx, y + dy, z));
      // And nothing tall right in front, which would stand before it and be drawn behind.
      for (let d = 0; level && d < 5; d++) level = (tops[(y + d) * n + x + 3] ?? z) <= z && (tops[(y + 5) * n + x + Math.min(d, 3)] ?? z) <= z;
      if (level && [0.2, 1.2, 2.2].every((up) => seen(x + 1.5, y + 1.2, z + 1 + up) && seen(x + 1.5, y + 3.2, z + 1 + up))) best = { x, y, z: z + 1, far };
    }
  }
  return best;
}

function addGoose(
  { x, y, z }: Stand,
  lamps: (x: number, y: number, z: number) => number[],
  face: (side: "top" | "left" | "right", at: number[], size: number[], fill: string, lit: number[], options: { outlined: boolean; on?: "goose" }) => void,
) {
  const lit = lamps(x + 1, y + 2, z + 1);
  const all = { outlined: false, on: "goose" as const };
  const blocks = (units: readonly number[]) => units.map((unit) => unit / BLOCK);
  // As much of a Scene as the goose is drawn with: its boxes and patches come here instead.
  const pen = {
    box(at: number[], size: number[], color: Shade) {
      for (const side of ["top", "left", "right"] as const) face(side, blocks(at), blocks(size), color[side], lit, all);
      return pen;
    },
    patchRight: ([a, b, c]: number[], length: number, height: number, fill: string) => (face("right", blocks([a, b, c]), blocks([0, length, height]), fill, lit, all), pen),
    patchLeft: ([a, b, c]: number[], length: number, height: number, fill: string) => (face("left", blocks([a, b, c]), blocks([length, 0, height]), fill, lit, all), pen),
    patchTop: ([a, b, c]: number[], width: number, depth: number, fill: string) => (face("top", blocks([a, b, c]), blocks([width, depth, 0]), fill, lit, all), pen),
    shade: () => pen,
    bright: (parts: () => void) => (parts(), pen),
  };
  goose(pen as unknown as Scene, [(x + 1) * BLOCK, (y + 1) * BLOCK, z * BLOCK]);
}

/* ------------------------------------------------------------------ */
/* Painting it                                                         */
/* ------------------------------------------------------------------ */

/** What a picture to keep is drawn at: as wide as a screen shows it, and the shape a chat shows whole. */
export const kept = { width: 1600, height: 1200 };

/**
 * Where a picture stands in a frame: as large as it fits, in the middle, with a margin round it, and the address it was
 * made at in the corner under it, where an island leaves room. The address alone, without our logo's goose: its artist
 * lets us show that one on our sites, where they are credited, and these leave them. The goose in the picture is ours.
 */
export function stands(picture: Picture, { width, height } = kept) {
  const margin = Math.round(height * 0.05);
  const scale = Math.min((width - margin * 2) / picture.width, (height - margin * 2) / picture.height);
  return {
    at: { scale, x: (width - picture.width * scale) / 2, y: (height - picture.height * scale) / 2 },
    address: { x: margin, y: height - margin, size: Math.round(height * 0.024) },
  };
}

/** Paints a picture on a canvas, `scale` times the size it is drawn at, its top left corner at x and y. */
export function paint(to: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, picture: Picture, at: { x: number; y: number; scale: number }, night = false) {
  to.save();
  to.translate(at.x - picture.x * at.scale, at.y - picture.y * at.scale);
  to.scale(at.scale, at.scale);
  to.lineJoin = "round";
  const trace = (points: number[]) => {
    to.moveTo(points[0], points[1]);
    for (let n = 2; n < points.length; n += 2) to.lineTo(points[n], points[n + 1]);
    to.closePath();
  };
  // Lines no thinner than half a pixel, or a place far off is all seams.
  const [line, seam] = [Math.max(1, 0.55 / at.scale), Math.max(0.5, 0.6 / at.scale)];
  for (const one of picture.faces) {
    const color = night ? one.night : one.day;
    to.globalAlpha = (night ? one.lit : one.clear) ?? 1;
    to.fillStyle = color;
    to.strokeStyle = one.outlined ? OUTLINE : color;
    to.lineWidth = one.outlined ? line : seam;
    to.beginPath();
    trace(one.points);
    to.fill();
    if (!one.clear || one.outlined) to.stroke();
    if (one.shadow) {
      to.globalAlpha = night ? one.dark : SHADE;
      to.fillStyle = "#000000";
      to.beginPath();
      for (const shape of one.shadow) trace(shape);
      to.fill();
    }
  }
  to.restore();
}

/** The same as an SVG's paths, for where there is no canvas. */
export function paths({ faces }: Picture, night = false): string {
  const trace = (points: number[]) => {
    let d = "";
    for (let n = 0; n < points.length; n += 2) d += `${n ? "L" : "M"}${+points[n].toFixed(1)} ${+points[n + 1].toFixed(1)}`;
    return `${d}Z`;
  };
  return faces
    .map((one) => {
      const color = night ? one.night : one.day;
      const clear = one.clear ? ` opacity="${+(night ? one.lit! : one.clear).toFixed(2)}"` : "";
      const shadow = one.shadow ? `<path d="${one.shadow.map(trace).join("")}" opacity="${+(night ? one.dark : SHADE).toFixed(2)}"/>` : "";
      return `<path d="${trace(one.points)}" fill="${color}" stroke="${one.outlined ? OUTLINE : color}" stroke-width="${one.outlined ? 1 : 0.5}"${clear}/>${shadow}`;
    })
    .join("");
}
