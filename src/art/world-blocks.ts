// Copied from design (src/art/world-blocks.ts) by design.mjs. Change it there, then run `node design.mjs`.
/**
 * What each of Minecraft's blocks looks like in our pictures: its color, and its shape. Ours, not the game's: no texture
 * of Minecraft's is in it, only flat colors in the kit's own shades, picked to be known for what they are beside it.
 *
 * A block is found by its name, by rules from the most particular to the most general, so a modded one is known by what
 * it is called as well: some mod's "ebony_stairs" is a dark wood's stairs. One no rule knows is stone.
 */
import { kinds } from "./kit";
import type { BlockKind, Shade } from "./voxel";
import type { Block } from "./world-files";

/** A box in a block, in sixteenths of it, as the game measures them: x east, y south, z up. */
export type Part = [x: number, y: number, z: number, w: number, d: number, h: number];

export interface Look extends BlockKind {
  /** Its boxes, where it isn't a whole block. */
  parts?: Part[];
  /** Seen through, as glass: how much of it there is to see, from 0 to 1. */
  clear?: number;
  /** The light it gives at night, as far as the game's own reaches. */
  glow?: { color: string; reach: number };
  /** Water and lava: a surface a little under the block's top, and none between two of them. */
  liquid?: "water" | "lava";
}

const hex = (light: number[]) => `#${light.map((value) => Math.round(Math.min(Math.max(value, 0), 255)).toString(16).padStart(2, "0")).join("")}`;
const rgb = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));

/** The kit's three shades from a top's color, as its stone has them: the left side a fifth darker, the right two. */
const shades = new Map<string, Shade>();
function shade(top: string): Shade {
  let found = shades.get(top);
  if (!found) {
    const light = rgb(top);
    shades.set(top, (found = { top, left: hex(light.map((value) => value * 0.8)), right: hex(light.map((value) => value * 0.6)) }));
  }
  return found;
}

/* ------------------------------------------------------------------ */
/* Colors                                                              */
/* ------------------------------------------------------------------ */

/** The sixteen dyes, in Carbon's palette where it has one near. */
const dyes: Record<string, string> = {
  white: "#f2f4f8", light_gray: "#a8a8a8", gray: "#5d5d5d", black: "#393939", brown: "#7d573d", red: "#da1e28", orange: "#ff832b",
  yellow: "#f1c21b", lime: "#6fdc8c", green: "#24a148", cyan: "#009d9a", light_blue: "#82cfff", blue: "#4589ff", purple: "#8a3ffc",
  magenta: "#ee5396", pink: "#ffafd2",
};
const dyed = new RegExp(`^(${Object.keys(dyes).sort((a, b) => b.length - a.length).join("|")})_`);

/** Each wood: its planks, its bark, and its leaves. */
const woods: [name: RegExp, planks: string, bark: string, leaves?: string][] = [
  [/pale_oak/, "#e3d9d3", "#8a807c", "#a7b09f"],
  [/dark_oak|ebony|walnut|wenge/, "#5a3d26", "#46301f", "#198038"],
  [/spruce|(^|_)fir(_|$)|pine|redwood|cedar/, "#82603a", "#54391f", "#1f7a4d"],
  [/birch|aspen/, "#d8c690", "#dde1e6", "#5fbf68"],
  [/poplar/, "#cdb684", "#8f8a76", "#8fbf4a"],
  [/jungle|palm|mahogany/, "#b07d5d", "#6b5426", "#2fb04a"],
  [/acacia/, "#c0683c", "#77706a", "#4aa84a"],
  [/mangrove/, "#8a3f3c", "#5c4030", "#2f9a4a"],
  [/cherry|sakura/, "#eebfb8", "#5c3a46", "#ffafd2"],
  [/bamboo/, "#dcbf5c", "#8fa64a", "#42be65"],
  [/crimson/, "#8a4560", "#6f2f45"],
  [/warped/, "#2f8f88", "#2f5f62"],
  [/oak|wood|timber|plank/, "#b8935a", "#6f5434", "#24a148"],
];

/**
 * What is not what its name begins with, so it is looked for before the dyes and the woods: red sand has no red dye in it,
 * nor fire coral any fir.
 */
const particular: [name: RegExp, top: string][] = [
  [/^potted_|^flower_pot$|^decorated_pot$/, "#b0664c"],
  [/red_nether_brick/, "#6f2a2c"], [/red_sandstone/, "#c9713a"], [/red_sand$/, "#cf7434"], [/blue_ice/, "#78a9ff"], [/red_mushroom_block/, "#d0453f"], [/brown_mushroom_block/, "#a98a72"],
  [/^dead_.*coral/, "#9a9494"], [/tube_coral/, "#4589ff"], [/brain_coral/, "#ff7eb6"], [/bubble_coral/, "#a56eff"], [/fire_coral/, "#da1e28"], [/horn_coral/, "#f1c21b"],
  [/dragon_egg/, "#393939"], [/mangrove_roots/, "#5c4030"], [/creaking_heart/, "#8a807c"], [/pale_(hanging_)?moss/, "#a7b09f"], [/bamboo_mosaic/, "#dcbf5c"],
];

/** Everything else with a color of its own, the more particular first. */
const materials: [name: RegExp, top: string][] = [
  // Ores show as the stone they are in; their own color is a few pixels of the game's, and a block of ours has one.
  [/deepslate.*_ore$/, kinds.deepStone.top], [/nether.*_ore$/, "#8a3a3a"], [/_ore$/, kinds.stone.top],
  [/mossy/, "#6f8a5c"],
  [/polished_blackstone|blackstone|gilded/, "#4a4650"], [/sculk/, "#2f4d55"], [/deepslate/, "#5d5f66"], [/basalt/, "#62666c"], [/tuff/, "#7a7d74"],
  [/nether_brick/, "#573238"], [/netherrack|nylium/, "#8a3a3a"], [/nether_wart_block/, "#8a2a2a"], [/warped_wart/, "#1f8f88"],
  [/end_stone/, "#e3e2ac"], [/purpur|chorus/, "#b184b1"], [/quartz|calcite/, "#ede7e1"], [/diorite/, "#d3d3d6"], [/andesite/, "#94979a"], [/granite/, "#a8735e"],
  [/sandstone/, "#e0d3a4"], [/soul_(sand|soil)|soulshale/, "#66503f"], [/(^|_)sand$/, "#eadfb2"],
  [/gravel/, "#9a9494"], [/(^|_)clay$/, "#a9afbc"], [/mud_brick/, "#9a7a5e"], [/(^|_)mud/, "#5d5a5f"], [/terracotta/, "#b0664c"],
  [/cinnabar/, "#b0433a"], [/sulfur/, "#d9c95a"], [/resin/, "#f07f2e"], [/dripstone/, "#8f7062"], [/ancient_debris/, "#6f5449"], [/magma/, "#a8481f"],
  [/dark_prismarine/, "#3f7563"], [/sea_lantern/, "#dbeee6"], [/prismarine/, "#6bab9c"],
  [/obsidian|respawn_anchor/, "#3f3557"], [/amethyst/, kinds.amethyst.top], [/shulker/, "#9a7199"],
  [/packed_ice/, "#97bdff"], [/ice$|icicle|ice_/, "#bcd6ff"], [/snow/, kinds.snow.top],
  [/oxidized/, "#55b99c"], [/weathered/, "#6fae84"], [/exposed/, "#b08f7b"], [/copper/, "#cd7a56"],
  [/gold/, kinds.gold.top], [/diamond/, "#7ae6e0"], [/emerald/, "#42d672"], [/lapis/, "#3a63c8"], [/redstone_block/, "#da1e28"], [/netherite/, "#524d4b"], [/coal_block/, "#393939"],
  [/iron|anvil|cauldron|hopper|chain|heavy_core|lightning_rod|rail|stonecutter|smithing/, "#c1c7cd"],
  [/redstone_lamp/, "#7a4a2c"], [/hay|straw/, "#d8b04a"], [/lily_pad|sea_pickle|dripleaf/, "#24a148"], [/scaffolding/, "#dcbf5c"], [/cocoa/, "#8a4f2a"], [/melon/, "#7dbb42"], [/pumpkin|jack_o/, "#ee8a2c"], [/cactus|saguaro/, "#4f9a4a"], [/moss/, "#74a046"], [/mycelium/, "#8d7f8d"], [/podzol/, "#7a5532"],
  [/sponge/, "#d6cf5a"], [/slime/, "#8fd67a"], [/honey/, "#f1a832"], [/bone/, "#e6dfc6"], [/tnt/, "#da4a36"], [/target/, "#e6b9a6"], [/dried_kelp/, "#4a5a3a"],
  [/mushroom/, "#a98a72"], [/wool|carpet|concrete|bed$|candle|cake|end_rod/, "#f2f4f8"], [/_egg$|ghast/, "#e6dfc6"],
  [/farmland/, "#6b4a34"], [/dirt_path/, "#a88d58"], [/coarse_dirt|rooted_dirt|dirt|soil/, kinds.dirt.top],
  [/bookshelf|crafting|loom|barrel|lectern|composter|beehive|bee_nest|cartography|fletching|jukebox|note_block|daylight/, "#a67f4c"], [/chest/, "#b98439"],
  [/furnace|smoker|dispenser|dropper|observer|piston|lodestone|grindstone|bell|brewing|enchant|beacon|spawner|vault|trial|crafter/, "#7d7d7d"],
  [/glass/, "#dfeaf2"], [/shroomlight|glowstone|froglight/, "#ffdc8a"], [/bedrock/, kinds.bedrock.top],
  [/cobble/, "#858585"], [/stone|cement|marble|slate|rock/, kinds.stone.top],
  // Bricks of nothing named above are fired clay, and what is built of boards is wood of some tree.
  [/brick/, "#b0664c"], [/(_log|_fence|_fence_gate|_door|_trapdoor|_shelf|_sign)$/, "#b8935a"],
];

function colorOf(name: string): string {
  const first = particular.find(([it]) => it.test(name));
  if (first) return first[1];
  const dye = name.match(dyed)?.[1];
  // Fired clay takes a dye as earth does, duller; glazed it is bright again.
  if (dye) return /terracotta/.test(name) && !/glazed/.test(name) ? hex(rgb(dyes[dye]).map((value, at) => value * 0.55 + rgb("#8a5f4c")[at] * 0.45)) : dyes[dye];
  const wood = woods.find(([known]) => known.test(name));
  if (wood && /leaves|leaf/.test(name)) return wood[3] ?? "#24a148";
  if (wood && /(_log|_wood|_stem|_hyphae|^bamboo_block)$/.test(name)) return /^stripped_/.test(name) ? wood[1] : wood[2];
  if (/leaves|leaf|azalea/.test(name)) return kinds.leaves.top;
  const known = materials.find(([it]) => it.test(name));
  // Oak's rule knows any wood, so a thing made of something else first has that thing's color.
  if (wood && (!known || !/^(oak|wood|timber|plank)$/.test(wood[0].source.split("|")[0]) || /planks|stairs|slab|fence|door|sign|_oak|^oak/.test(name))) return wood[1];
  return known?.[1] ?? kinds.stone.top;
}

/* ------------------------------------------------------------------ */
/* Light                                                               */
/* ------------------------------------------------------------------ */

const warm = "#ffc46b";
const lights: [name: RegExp, color: string, reach: number][] = [
  [/soul_/, "#82cfff", 9], [/redstone_(wall_)?torch/, "#fa4d56", 5], [/sea_lantern|end_rod|beacon|conduit/, "#d0e2ff", 11], [/crying_obsidian|portal|respawn_anchor/, "#be95ff", 8],
  [/lava|magma/, "#ff832b", 10], [/froglight|shroomlight|glowstone|redstone_lamp|lantern|jack_o|torch|campfire|fire$/, warm, 11], [/candle/, warm, 6], [/furnace|smoker/, warm, 8],
  [/glow_lichen|sea_pickle|glow_berries|cave_vines/, "#b5e6a0", 4],
];

function glowOf({ name, state }: Block): Look["glow"] {
  // What can be put out says whether it is lit, and a lamp out of a circuit is dark.
  if (state.lit === "false" || (/sculk|redstone_lamp|furnace|smoker|candle|cave_vines/.test(name) && state.lit !== "true" && state.berries !== "true")) return undefined;
  const light = lights.find(([known]) => known.test(name));
  return light && { color: light[1], reach: light[2] };
}

/* ------------------------------------------------------------------ */
/* Shapes                                                              */
/* ------------------------------------------------------------------ */

/** What nothing is drawn for: air, what the game doesn't show, and what is too thin to be more than noise at our size. */
const unseen =
  /(^|_)air$|^(barrier|light|structure_void|moving_piston|tripwire|string|cobweb|end_portal|end_gateway|nether_portal|bubble_column|frogspawn)$|_button$|^lever$|^ladder$|vine|_sign$|_banner$|_head$|_skull$|wire$|repeater$|comparator$|tripwire_hook|glow_lichen|sculk_vein|hanging_roots|hanging_moss|spore_blossom|item_frame|pointed_dripstone|_coral_fan$|_coral_wall_fan$|^pink_petals$|^leaf_litter$|^wildflowers$|resin_clump/;
const plants =
  /^(short_grass|grass|tall_grass|fern|large_fern|dead_bush|bush|firefly_bush|short_dry_grass|tall_dry_grass|seagrass|tall_seagrass|kelp|kelp_plant|sugar_cane|nether_sprouts|crimson_roots|warped_roots|sweet_berry_bush|cactus_flower|small_dripleaf|big_dripleaf_stem)$|_sapling$|_propagule$|_tulip$|^(dandelion|golden_dandelion|poppy|blue_orchid|allium|azure_bluet|oxeye_daisy|cornflower|lily_of_the_valley|wither_rose|sunflower|lilac|rose_bush|peony|torchflower|pitcher_plant|open_eyeblossom|closed_eyeblossom)$|_crop$|^(wheat|carrots|potatoes|beetroots|nether_wart|melon_stem|pumpkin_stem|attached_melon_stem|attached_pumpkin_stem)$|_mushroom$|_fungus$|_coral$|flower$|_bush$|^(?!.*chorus_plants?$).*plants?$|foliage|flora$|garden$|shrub|herb$/;
const petals: [name: RegExp, color: string][] = [
  [/wither/, "#393939"], [/^dead_.*coral/, "#9a9494"], [/tube_coral/, "#4589ff"], [/brain_coral/, "#ff7eb6"], [/bubble_coral/, "#a56eff"], [/horn_coral/, "#f1c21b"], [/poppy|red_tulip|rose|red_mushroom|crimson|beetroot|fire_coral/, "#da1e28"], [/dandelion|sunflower/, "#f1c21b"], [/orange|torchflower/, "#ff832b"], [/pink|peony/, "#ff7eb6"], [/lilac|allium|eyeblossom/, "#be95ff"],
  [/blue_orchid|cornflower|warped/, "#4589ff"], [/white|daisy|lily|azure/, "#f2f4f8"], [/brown_mushroom/, "#a98a72"], [/wheat|dry|dead/, "#d8b04a"], [/nether_wart/, "#8a2a2a"], [/carrot/, "#42be65"],
];

/** The four sides a block can face or join, by where our boxes have them: x east, y south. */
const SIDES = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] } as const;
const turned = { north: "east", east: "south", south: "west", west: "north" } as const;
type Side = keyof typeof SIDES;
const sideOf = (facing: string | undefined): Side => (facing && facing in SIDES ? (facing as Side) : "north");

/** The half of a block toward a side, or the quarter between two. */
function toward(sides: Side[], z: number, h: number): Part {
  let [x, y, w, d] = [0, 0, 16, 16];
  for (const side of sides) {
    const [dx, dy] = SIDES[side];
    if (dx) [x, w] = [dx > 0 ? 8 : 0, 8];
    if (dy) [y, d] = [dy > 0 ? 8 : 0, 8];
  }
  return [x, y, z, w, d, h];
}

function stairs({ state }: Block): Part[] {
  const side = sideOf(state.facing);
  const upside = state.half === "top";
  const [whole, half] = upside ? [8, 0] : [0, 8];
  const left = turned[turned[turned[side]]];
  const right = turned[side];
  const shape = state.shape ?? "straight";
  const step = shape.startsWith("outer")
    ? [toward([side, shape === "outer_left" ? left : right], half, 8)]
    : [toward([side], half, 8), ...(shape.startsWith("inner") ? [toward([turned[turned[side]], shape === "inner_left" ? left : right], half, 8)] : [])];
  return [[0, 0, whole, 16, 16, 8], ...step];
}

/** A post and an arm to each side it joins, as a fence, a wall or a pane has. */
function joined({ state }: Block, post: number, h: number, arm: number, armZ: number, armH: number): Part[] {
  const [at, armAt] = [(16 - post) / 2, (16 - arm) / 2];
  const arms = (Object.keys(SIDES) as Side[]).filter((side) => state[side] && state[side] !== "false" && state[side] !== "none");
  const parts: Part[] = arms.map((side) => {
    const [dx, dy] = SIDES[side];
    return dx ? [dx > 0 ? 8 : 0, armAt, armZ, 8, arm, armH] : [armAt, dy > 0 ? 8 : 0, armZ, arm, 8, armH];
  });
  return [...parts, [at, at, 0, post, post, h]];
}

/** A plate against a side of the block, as a door is. */
function plate(side: Side, z: number, h: number, thick = 3): Part {
  const [dx, dy] = SIDES[side];
  return [dx > 0 ? 16 - thick : 0, dy > 0 ? 16 - thick : 0, z, dx ? thick : 16, dy ? thick : 16, h];
}

const flat = (h: number): Part[] => [[0, 0, 0, 16, 16, h]];

function partsOf(block: Block): Part[] | undefined {
  const { name, state } = block;
  if (/_slab$/.test(name)) return state.type === "double" ? undefined : [[0, 0, state.type === "top" ? 8 : 0, 16, 16, 8]];
  if (/_stairs$/.test(name)) return stairs(block);
  if (/_fence_gate$/.test(name)) {
    const along = /north|south/.test(state.facing ?? "north");
    return state.open === "true" ? [[0, 0, 4, 3, 3, 12]] : [along ? [0, 6.5, 5, 16, 3, 10] : [6.5, 0, 5, 3, 16, 10]];
  }
  if (/_fence$/.test(name)) return joined(block, 4, 16, 2.5, 6, 8);
  if (/_wall$/.test(name)) return joined(block, 8, 16, 6, 0, 13);
  if (/(glass_pane|iron_bars|_bars)$/.test(name)) return joined(block, 2, 16, 2, 0, 16);
  if (/chain$/.test(name)) return [[6.5, 6.5, 0, 3, 3, 16]];
  if (/_trapdoor$/.test(name)) return state.open === "true" ? [plate(turned[turned[sideOf(state.facing)]], 0, 16)] : [[0, 0, state.half === "top" ? 13 : 0, 16, 16, 3]];
  if (/_door$/.test(name)) {
    // Closed, it stands on the side away from where it faces; open, on the side of its hinge.
    const facing = sideOf(state.facing);
    const open = state.hinge === "right" ? turned[facing] : turned[turned[turned[facing]]];
    return [plate(state.open === "true" ? open : turned[turned[facing]], 0, 16)];
  }
  if (/carpet$|_pressure_plate$|rail$|lily_pad$/.test(name)) return flat(1.5);
  if (name === "snow") return flat(Math.min(16, 2 * Number(state.layers ?? 1)));
  if (/_bed$/.test(name)) return flat(9);
  if (name === "big_dripleaf") return [[0, 0, 13, 16, 16, 2]];
  if (/cake$/.test(name)) return [[1, 1, 0, 14, 14, 8]];
  if (/farmland|dirt_path/.test(name)) return flat(15);
  if (/soul_sand|honey_block/.test(name)) return undefined;
  if (/wall_torch$/.test(name)) {
    const [dx, dy] = SIDES[sideOf(state.facing)];
    return [[6.5 - dx * 4.5, 6.5 - dy * 4.5, 4, 3, 3, 10]];
  }
  if (/torch$/.test(name)) return [[6.5, 6.5, 0, 3, 3, 10]];
  if (/(^|_)lantern$/.test(name) && name !== "sea_lantern") return [[5, 5, state.hanging === "true" ? 2 : 0, 6, 6, 8]];
  if (/candle$/.test(name)) return [[6.5, 6.5, 0, 3, 3, 6]];
  if (/campfire$/.test(name)) return flat(6);
  if (/^(soul_)?fire$/.test(name)) return [[3, 3, 0, 10, 10, 11]];
  if (/end_rod|lightning_rod/.test(name)) return [[6.5, 6.5, 0, 3, 3, 16]];
  if (/chest$/.test(name)) return [[1, 1, 0, 14, 14, 14]];
  if (/cactus$|saguaro/.test(name)) return [[1, 1, 0, 14, 14, 16]];
  if (/anvil$/.test(name)) return [[2, 2, 0, 12, 12, 6], [1, 4, 6, 14, 8, 10]];
  if (/enchanting_table|stonecutter|daylight_detector/.test(name)) return flat(10);
  if (/lectern|grindstone|brewing_stand|bell|decorated_pot|flower_pot|conduit|_egg$|sea_pickle|scaffolding|heavy_core/.test(name)) return [[4, 4, 0, 8, 8, 12]];
  if (/^potted_/.test(name)) return [[5, 5, 0, 6, 6, 6]];
  if (/^bamboo$/.test(name)) return [[6, 6, 0, 4, 4, 16]];
  if (/azalea$/.test(name)) return [[1, 1, 5, 14, 14, 11]];
  return undefined;
}

/* ------------------------------------------------------------------ */
/* A block's look                                                      */
/* ------------------------------------------------------------------ */

const looks = new Map<Block, Look | null>();

/** How a block is drawn, or null for one that isn't. */
export function lookOf(block: Block): Look | null {
  let look = looks.get(block);
  if (look === undefined) looks.set(block, (look = make(block)));
  return look;
}

function make(block: Block): Look | null {
  // A modded block is "mod:name": its name says what it is.
  const name = block.name.replace(/^[^:]*:/, "");
  const known = { name, state: block.state };
  if (/^(water|flowing_water)$/.test(name)) return { ...kinds.water, liquid: "water" };
  if (/^(lava|flowing_lava)$/.test(name)) return { ...shade(kinds.lava.top), left: kinds.lava.left, right: kinds.lava.right, liquid: "lava", glow: { color: "#ff832b", reach: 10 } };
  // What only grows under water is seen as the water round it.
  if (/^(seagrass|tall_seagrass|kelp|kelp_plant)$/.test(name)) return { ...kinds.water, liquid: "water" };
  if (unseen.test(name)) return null;
  const glow = glowOf(known);
  if (/^(grass_block)$/.test(name)) return block.state.snowy === "true" ? kinds.snow : kinds.grass;
  if (/^(podzol|mycelium)$/.test(name)) {
    const top = shade(colorOf(name));
    return { top: top.top, left: kinds.dirt.left, right: kinds.dirt.right, lip: top };
  }
  if (plants.test(name)) {
    const color = petals.find(([petal]) => petal.test(name))?.[1];
    const tall = /tall|large|sugar_cane|sunflower|lilac|rose_bush|peony/.test(name);
    const grown = block.state.age === undefined ? 1 : Math.min(1, (Number(block.state.age) + 2) / (/beet|wart/.test(name) ? 5 : 9));
    // In rows, as a field is sown, or a tuft.
    if (/_crop$|^(wheat|carrots|potatoes|beetroots|nether_wart)$/.test(name)) {
      return { ...shade(grown === 1 && color ? color : "#42be65"), parts: [1, 6, 11].map((y): Part => [1, y, 0, 14, 3, Math.max(3, 14 * grown)]) };
    }
    return { ...shade(color ?? "#33a656"), parts: tall ? [[5, 5, 0, 6, 6, 16]] : [[6, 6, 0, 4, 4, 8]] };
  }
  // A small lamp is all flame at our size, in the color of its light; out, it is the iron or the wax it is made of.
  const lamp = /torch$|candle$|campfire$|(^|_)lantern$|^(soul_)?fire$/.test(name) && !/^(sea|jack_o)_lantern$/.test(name);
  const color = lamp && glow ? (glow.color === warm ? "#ffdc8a" : glow.color) : colorOf(/lantern/.test(name) && lamp ? "iron" : name);
  const parts = partsOf(known);
  const clear = /glass|^ice$|slime_block|honey_block/.test(name) ? (/tinted/.test(name) ? 0.75 : dyed.test(name) ? 0.55 : 0.35) : undefined;
  return { ...shade(color), ...(parts && { parts }), ...(clear && { clear }), ...(glow && { glow }) };
}

/** Whether nothing can be seen through a block, so what is behind it needs no drawing. */
export const fills = (look: Look | null | undefined): boolean => Boolean(look) && !look!.parts && !look!.clear && !look!.liquid;
