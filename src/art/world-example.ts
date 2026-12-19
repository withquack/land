// Copied from design (src/art/world-example.ts) by design.mjs. Change it there, then run `node design.mjs`.
/**
 * A place made up, for quack.host's page to show before anyone has brought a world of their own: a few friends' base by a
 * pond, with the house, the field and the pier such a place has. It is built here from Minecraft's blocks by their names,
 * as a world has them, and drawn as any world is.
 */
import type { Blocks } from "./world";
import type { Block } from "./world-files";

const SIZE = 38;
const SEA = 63;

type State = Record<string, string | number | boolean>;

class Build implements Blocks {
  #blocks = new Map<string, Block>();
  #kinds = new Map<string, Block>();

  set(x: number, y: number, z: number, name: string, state: State = {}) {
    const key = `${name}|${JSON.stringify(state)}`;
    let block = this.#kinds.get(key);
    if (!block) this.#kinds.set(key, (block = { name, state: Object.fromEntries(Object.entries(state).map(([one, value]) => [one, String(value)])) }));
    this.#blocks.set(`${x},${y},${z}`, block);
  }
  fill([x0, y0, z0]: number[], [x1, y1, z1]: number[], name: string, state?: State) {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, name, state);
  }
  clear(x: number, y: number, z: number) {
    this.#blocks.delete(`${x},${y},${z}`);
  }
  name = (x: number, y: number, z: number) => this.#blocks.get(`${x},${y},${z}`)?.name;

  async chunk(cx: number, cz: number) {
    if (cx < 0 || cz < 0 || cx * 16 >= SIZE || cz * 16 >= SIZE) return undefined;
    const air = { name: "air", state: {} };
    return { low: SEA - 20, high: SEA + 32, at: (x: number, y: number, z: number) => this.#blocks.get(`${cx * 16 + x},${y},${cz * 16 + z}`) ?? air };
  }
}

/** The middle of it, and how wide it is. */
export const example = { spot: { x: SIZE / 2, z: SIZE / 2 }, size: SIZE };

export function exampleWorld(): Blocks {
  const to = new Build();

  // The land: level by the house, a hill behind it, and down to a pond at the front. x runs east and z south.
  const pond = (x: number, z: number) => Math.hypot((x - 9) * 0.85, z - 31) - 8.2 + Math.sin(x * 0.9) * 0.6;
  const land = (x: number, z: number) => {
    const hill = Math.max(0, 9.5 - Math.hypot((x - 5) * 0.8, z - 3) * 0.75) + Math.max(0, 5 - Math.hypot(x - 33, (z - 1) * 0.9) * 0.55);
    const shore = pond(x, z);
    return shore < 0 ? SEA - 1 - Math.min(3, Math.floor(-shore / 1.7)) : SEA + (shore < 2.2 ? 0 : 1) + Math.floor(hill);
  };
  for (let z = 0; z < SIZE; z++) {
    for (let x = 0; x < SIZE; x++) {
      const [top, shore] = [land(x, z), pond(x, z)];
      const beach = shore < 2.2;
      to.fill([x, SEA - 18, z], [x, top - 3, z], "stone");
      to.fill([x, top - 2, z], [x, top, z], beach ? "sand" : "dirt");
      if (!beach) to.set(x, top, z, "grass_block");
      if (shore < 0) to.fill([x, top + 1, z], [x, SEA, z], "water");
      // What shows where it is cut: a seam of other stone.
      if ((x * 3 + z * 5) % 23 < 3) to.fill([x, top - 8, z], [x, top - 6, z], "andesite");
    }
  }
  const level = SEA + 1;
  const planted = (x: number, z: number, name: string, state?: State) => to.name(x, land(x, z), z) === "grass_block" && !to.name(x, land(x, z) + 1, z) && to.set(x, land(x, z) + 1, z, name, state);

  // The house: cobblestone to the knee, oak over it, spruce at its corners, and a roof of spruce stairs along it.
  const [hx0, hx1, hz0, hz1] = [17, 27, 12, 19];
  for (let z = hz0; z <= hz1; z++) {
    for (let x = hx0; x <= hx1; x++) {
      to.fill([x, level, z], [x, level, z], "spruce_planks");
      const wall = x === hx0 || x === hx1 || z === hz0 || z === hz1;
      for (let y = level + 1; y <= level + 12; y++) to.clear(x, y, z);
      if (!wall) continue;
      to.set(x, level + 1, z, "cobblestone");
      to.fill([x, level + 2, z], [x, level + 4, z], "oak_planks");
      if ((x === hx0 || x === hx1) && (z === hz0 || z === hz1)) to.fill([x, level + 1, z], [x, level + 4, z], "spruce_log", { axis: "y" });
    }
  }
  const middle = (hz0 + hz1) / 2;
  for (let x = hx0 - 1; x <= hx1 + 1; x++) {
    for (let step = 0; step <= 4; step++) {
      const y = level + 4 + step;
      to.set(x, y, hz0 - 1 + step, "spruce_stairs", { facing: "south", half: "bottom", shape: "straight" });
      to.set(x, y, hz1 + 1 - step, "spruce_stairs", { facing: "north", half: "bottom", shape: "straight" });
      // The gable is filled in under the roof.
      if (x === hx0 || x === hx1) for (let z = hz0 + step; z <= hz1 - step; z++) to.set(x, y, z, "oak_planks");
    }
  }
  to.fill([hx0 - 1, level + 9, Math.floor(middle)], [hx1 + 1, level + 9, Math.ceil(middle)], "spruce_slab", { type: "bottom" });
  for (const x of [19, 20, 24, 25]) to.fill([x, level + 2, hz1], [x, level + 3, hz1], "glass_pane", { east: true, west: true });
  for (const z of [14, 17]) to.fill([hx1, level + 2, z], [hx1, level + 3, z], "glass_pane", { north: true, south: true });
  to.fill([hx1, level + 5, 15], [hx1, level + 6, 16], "glass_pane", { north: true, south: true });
  // Its door, a step and two lanterns; and light inside, which shows in the windows at night.
  to.set(22, level + 1, hz1, "oak_door", { half: "lower", facing: "north", open: false });
  to.set(22, level + 2, hz1, "oak_door", { half: "upper", facing: "north", open: false });
  to.set(22, level + 1, hz1 + 1, "cobblestone_slab", { type: "bottom" });
  for (const x of [21, 23]) to.set(x, level + 3, hz1 + 1, "lantern", { hanging: true });
  for (const x of [20, 24]) to.set(x, level + 3, 16, "glowstone");
  // The chimney, at the back.
  to.fill([hx0 + 2, level + 1, hz0 - 1], [hx0 + 2, level + 11, hz0 - 1], "bricks");
  to.fill([hx0 + 2, level + 9, hz0], [hx0 + 2, level + 11, hz0], "bricks");

  // A path from the door to the pier, and the pier out over the pond with a lantern at its end.
  const way: [number, number][] = [[22, 21], [22, 22], [21, 23], [20, 24], [19, 24], [18, 25], [17, 25], [16, 26], [15, 26]];
  for (const [x, z] of way) for (const dz of [0, 1]) if (to.name(x, land(x, z + dz), z + dz) === "grass_block") to.set(x, land(x, z + dz), z + dz, "dirt_path");
  for (let x = 6; x <= 15; x++) for (const z of [27, 28]) to.set(x, SEA + 1, z, "oak_slab", { type: "bottom" });
  for (const x of [6, 10, 14]) {
    to.fill([x, SEA - 2, 29], [x, SEA + 1, 29], "oak_log", { axis: "y" });
    to.set(x, SEA + 2, 29, "oak_fence", {});
  }
  to.set(6, SEA + 3, 29, "lantern", { hanging: false });
  to.set(6, SEA + 2, 27, "barrel");

  // The field: wheat either side of a ditch, fenced in, with a torch at each corner.
  const [fx0, fx1, fz0, fz1] = [28, 36, 24, 34];
  for (let z = fz0; z <= fz1; z++) {
    for (let x = fx0; x <= fx1; x++) {
      for (let y = level + 1; y < level + 6; y++) to.clear(x, y, z);
      to.fill([x, level - 2, z], [x, level, z], "dirt");
      const edge = x === fx0 || x === fx1 || z === fz0 || z === fz1;
      if (edge) {
        to.set(x, level, z, "grass_block");
        const gate = z === fz0 && x === 32;
        if (gate) to.set(x, level + 1, z, "oak_fence_gate", { facing: "south", open: false });
        else to.set(x, level + 1, z, "oak_fence", { north: (x === fx0 || x === fx1) && z > fz0, south: (x === fx0 || x === fx1) && z < fz1, west: (z === fz0 || z === fz1) && x > fx0, east: (z === fz0 || z === fz1) && x < fx1 });
        continue;
      }
      if (x === 32) to.set(x, level, z, "water");
      else {
        to.set(x, level, z, "farmland");
        to.set(x, level + 1, z, x < 32 ? "wheat" : "carrots", { age: x < 32 ? 7 : 4 });
      }
    }
  }
  for (const [x, z] of [[fx0, fz0], [fx1, fz0], [fx0, fz1], [fx1, fz1]]) to.set(x, level + 2, z, "torch");

  // Trees: a cherry by the pond, oaks and birches up the hill.
  const tree = (x: number, z: number, wood: string, tall: number, wide: number) => {
    const foot = land(x, z);
    for (let dy = -2; dy <= wide; dy++) {
      const reach = dy <= 0 ? wide : wide - dy * 0.9;
      for (let dz = -wide; dz <= wide; dz++) for (let dx = -wide; dx <= wide; dx++) {
        if (Math.hypot(dx, dz) <= reach + 0.2 && !(Math.abs(dx) === wide && Math.abs(dz) === wide)) to.set(x + dx, foot + tall + dy, z + dz, `${wood}_leaves`);
      }
    }
    to.fill([x, foot + 1, z], [x, foot + tall, z], `${wood}_log`, { axis: "y" });
  };
  tree(4, 22, "cherry", 6, 3);
  tree(10, 14, "birch", 7, 2);
  tree(3, 12, "oak", 6, 2);
  tree(9, 6, "oak", 6, 2);
  tree(15, 4, "birch", 7, 2);
  tree(32, 7, "oak", 6, 3);
  tree(26, 4, "oak", 5, 2);
  tree(35, 18, "birch", 6, 2);

  // Round the house: beehives, hay, a chest, flowers, and torches up the hill.
  to.fill([29, level + 1, 18], [30, level + 1, 18], "hay_block");
  to.set(29, level + 2, 18, "hay_block");
  to.set(16, level + 1, 21, "chest", { facing: "south" });
  to.set(17, level + 1, 21, "crafting_table");
  for (const [x, z, name] of [[14, 20, "poppy"], [25, 22, "dandelion"], [26, 23, "poppy"], [24, 23, "cornflower"], [12, 18, "dandelion"], [13, 21, "oxeye_daisy"], [20, 29, "poppy"], [23, 31, "dandelion"], [19, 33, "cornflower"], [24, 28, "pink_tulip"], [7, 17, "azure_bluet"], [21, 35, "dandelion"]] as const) planted(x, z, name);
  for (const [x, z] of [[18, 22], [25, 26], [11, 10], [19, 8], [13, 24]] as const) planted(x, z, "torch");
  for (let n = 0; n < 60; n++) planted((n * 17 + 5) % SIZE, (n * 29 + 3) % SIZE, "short_grass");
  return to;
}
