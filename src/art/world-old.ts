// Copied from design (src/art/world-old.ts) by design.mjs. Change it there, then run `node design.mjs`.
/**
 * Blocks as a world kept them before Minecraft 1.13: a number, and four bits that say which sort of it and how it stands,
 * where today's have a name and a state. A chunk is only written anew once someone comes back to it, so a world that has
 * been played for years is full of these, whatever version it was last opened in.
 *
 * What a block's neighbors tell was not kept at all: what a fence joins, which way a stair turns, a door's other half. The
 * game worked it out each time it drew them, and so does this.
 */
import { fills, lookOf } from "./world-blocks";
import type { Block } from "./world-files";

const woods = ["oak", "spruce", "birch", "jungle", "acacia", "dark_oak"];
const dyes = ["white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray", "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black"];

/** What each number was, from 0. Where the bits tell sorts of it apart, each of those in turn: * is every wood, ~ every dye. */
const numbers = [
  "air|stone granite polished_granite diorite polished_diorite andesite polished_andesite|grass_block|dirt coarse_dirt podzol",
  "cobblestone|*_planks|*_sapling|bedrock|water|water|lava|lava|sand red_sand|gravel|gold_ore|iron_ore|coal_ore",
  "oak_log spruce_log birch_log jungle_log|oak_leaves spruce_leaves birch_leaves jungle_leaves|sponge|glass|lapis_ore|lapis_block",
  "dispenser|sandstone|note_block|red_bed|powered_rail|detector_rail|sticky_piston|cobweb|dead_bush short_grass fern|dead_bush",
  "piston|piston_head|~_wool|moving_piston|dandelion",
  "poppy blue_orchid allium azure_bluet red_tulip orange_tulip white_tulip pink_tulip oxeye_daisy|brown_mushroom|red_mushroom",
  "gold_block|iron_block",
  "stone_slab sandstone_slab petrified_oak_slab cobblestone_slab brick_slab stone_brick_slab nether_brick_slab quartz_slab",
  "stone_slab sandstone_slab petrified_oak_slab cobblestone_slab brick_slab stone_brick_slab nether_brick_slab quartz_slab",
  "bricks|tnt|bookshelf|mossy_cobblestone|obsidian|torch|fire|spawner|oak_stairs|chest|redstone_wire|diamond_ore|diamond_block",
  "crafting_table|wheat|farmland|furnace|furnace|oak_sign|oak_door|ladder|rail|cobblestone_stairs|oak_wall_sign|lever",
  "stone_pressure_plate|iron_door|oak_pressure_plate|redstone_ore|redstone_ore|redstone_torch|redstone_torch|stone_button|snow",
  "ice|snow_block|cactus|clay|sugar_cane|jukebox|oak_fence|carved_pumpkin|netherrack|soul_sand|glowstone|nether_portal",
  "jack_o_lantern|cake|repeater|repeater|~_stained_glass|oak_trapdoor",
  "infested_stone infested_cobblestone infested_stone_bricks infested_mossy_stone_bricks infested_cracked_stone_bricks infested_chiseled_stone_bricks",
  "stone_bricks mossy_stone_bricks cracked_stone_bricks chiseled_stone_bricks|brown_mushroom_block|red_mushroom_block|iron_bars",
  "glass_pane|melon|pumpkin_stem|melon_stem|vine|oak_fence_gate|brick_stairs|stone_brick_stairs|mycelium|lily_pad|nether_bricks",
  "nether_brick_fence|nether_brick_stairs|nether_wart|enchanting_table|brewing_stand|cauldron|end_portal|end_portal_frame|end_stone",
  "dragon_egg|redstone_lamp|redstone_lamp|*_slab|*_slab|cocoa|sandstone_stairs|emerald_ore|ender_chest|tripwire_hook|tripwire",
  "emerald_block|spruce_stairs|birch_stairs|jungle_stairs|command_block|beacon|cobblestone_wall mossy_cobblestone_wall|flower_pot",
  "carrots|potatoes|oak_button|skeleton_skull|anvil|trapped_chest|light_weighted_pressure_plate|heavy_weighted_pressure_plate",
  "comparator|comparator|daylight_detector|redstone_block|nether_quartz_ore|hopper|quartz_block|quartz_stairs|activator_rail|dropper",
  "~_terracotta|~_stained_glass_pane|acacia_leaves dark_oak_leaves|acacia_log dark_oak_log|acacia_stairs|dark_oak_stairs",
  "slime_block|barrier|iron_trapdoor|prismarine prismarine_bricks dark_prismarine|sea_lantern|hay_block|~_carpet|terracotta",
  "coal_block|packed_ice|sunflower lilac tall_grass large_fern rose_bush peony|white_banner|white_wall_banner|daylight_detector",
  "red_sandstone|red_sandstone_stairs|red_sandstone_slab|red_sandstone_slab|spruce_fence_gate|birch_fence_gate|jungle_fence_gate",
  "dark_oak_fence_gate|acacia_fence_gate|spruce_fence|birch_fence|jungle_fence|dark_oak_fence|acacia_fence|spruce_door|birch_door",
  "jungle_door|acacia_door|dark_oak_door|end_rod|chorus_plant|chorus_flower|purpur_block|purpur_pillar|purpur_stairs|purpur_slab",
  "purpur_slab|end_stone_bricks|beetroots|dirt_path|end_gateway|repeating_command_block|chain_command_block|frosted_ice|magma_block",
  "nether_wart_block|red_nether_bricks|bone_block|structure_void|observer",
  ...dyes.map((dye) => `${dye}_shulker_box`),
  ...dyes.map((dye) => `${dye}_glazed_terracotta`),
  "~_concrete|~_concrete_powder|air|air|structure_block",
]
  .join("|")
  .split("|")
  .map((one) => (one[0] === "*" ? woods.map((wood) => wood + one.slice(1)) : one[0] === "~" ? dyes.map((dye) => dye + one.slice(1)) : one.split(" ")));

/** Two slabs in one block had a number of their own; and so had what was lit, or was put out. */
const double = [43, 125, 181, 204];
const lit: Record<number, string> = { 62: "true", 75: "false", 124: "true" };

const side = (order: string, at: number) => order.split(" ")[at];
/** How a block stands, by its bits. */
const stood: [name: RegExp, state: (bits: number) => Record<string, string>][] = [
  [/_stairs$/, (bits) => ({ facing: side("east west south north", bits & 3), half: bits & 4 ? "top" : "bottom" })],
  [/_slab$/, (bits) => ({ type: bits & 8 ? "top" : "bottom" })],
  [/_trapdoor$/, (bits) => ({ facing: side("north south west east", bits & 3), half: bits & 8 ? "top" : "bottom", open: String((bits & 4) > 0) })],
  [/_door$/, (bits) => (bits & 8 ? { half: "upper", hinge: bits & 1 ? "right" : "left" } : { half: "lower", facing: side("east south west north", bits & 3), open: String((bits & 4) > 0) })],
  [/_fence_gate$/, (bits) => ({ facing: side("south west north east", bits & 3), open: String((bits & 4) > 0) })],
  [/^(sunflower|lilac|tall_grass|large_fern|rose_bush|peony)$/, (bits) => ({ half: bits & 8 ? "upper" : "lower" })],
  [/^(wheat|carrots|potatoes|beetroots|nether_wart|pumpkin_stem|melon_stem)$/, (bits) => ({ age: String(bits) })],
  [/^snow$/, (bits) => ({ layers: String((bits & 7) + 1) })],
];
/** Whose neighbors tell the rest. */
const unfinished = /_(fence|wall|pane|stairs|door)$|^(iron_bars|grass_block|sunflower|lilac|tall_grass|large_fern|rose_bush|peony)$/;

/** Tells a world's numbered blocks by name: the game's own, and its mods' as `modded` has them. */
export function numbered(modded: Map<number, string> = new Map()): (number: number, bits: number) => Block {
  const known = new Map<number, Block>();
  return (number, bits) => {
    const key = (number << 4) | bits;
    let block = known.get(key);
    if (!block) known.set(key, (block = named(number, bits, modded.get(number))));
    return block;
  };
}

function named(number: number, bits: number, mod?: string): Block {
  const sorts = numbers[number] ?? [mod ?? "air"];
  // Of these the high bits say how it stands, and only the low ones which it is.
  const which = /_(log|leaves)$/.test(sorts[0]) ? bits & 3 : /_(slab|sapling)$|^sunflower$/.test(sorts[0]) ? bits & 7 : bits;
  let name = sorts[which] ?? sorts[0];
  let state = double.includes(number) ? { type: "double" } : (stood.find(([it]) => it.test(name.replace(/^.*:/, "")))?.[1](bits) ?? {});
  if (number in lit) state = { ...state, lit: lit[number] };
  if (/^(redstone_)?torch$/.test(name) && bits >= 1 && bits <= 4) [name, state] = [name.replace("torch", "wall_torch"), { ...state, facing: side("east west south north", bits - 1) }];
  if (/_mushroom_block$/.test(name) && (bits === 10 || bits === 15)) name = "mushroom_stem";
  return { name, state, numbered: true, ...(unfinished.test(name.replace(/^.*:/, "")) && { unfinished: true }) };
}

/* ------------------------------------------------------------------ */
/* What its neighbors tell                                             */
/* ------------------------------------------------------------------ */

type Side = "north" | "south" | "west" | "east";
const around: Record<Side, [east: number, south: number]> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
const clockwise = { north: "east", east: "south", south: "west", west: "north" } as const;
const opposite = (one: Side) => clockwise[clockwise[one]];
type Beside = (x: number, y: number, z: number) => Block | undefined;

/** One object for all that stand the same way, as what each looks like is kept by it. */
const finished = new Map<string, Block>();
function finish(name: string, state: Record<string, string>): Block {
  const key = `${name}${JSON.stringify(state)}`;
  let block = finished.get(key);
  if (!block) finished.set(key, (block = { name, state }));
  return block;
}

/** A block with the rest of its state, from those `beside` it: so many east, south and up of it. */
export function settled(block: Block, beside: Beside): Block {
  if (!block.unfinished) return block;
  const { name, state } = block;
  const to = (one: Side) => beside(...around[one], 0);

  if (name === "grass_block") return finish(name, { snowy: String(/^snow/.test(beside(0, 0, 1)?.name ?? "")) });
  // The upper half of a door knows its hinge, and the lower the rest; a tall plant's knows not even what it is.
  if (state.half === "upper" || state.half === "lower") {
    const upper = state.half === "upper";
    const other = beside(0, 0, upper ? -1 : 1);
    return other && other.state.half === (upper ? "lower" : "upper") ? finish(upper ? other.name : name, { ...other.state, ...state }) : block;
  }
  if (/_stairs$/.test(name)) return finish(name, { ...state, shape: turn(state, to) });

  const kin = /nether_brick_fence$/.test(name) ? /nether_brick_fence$|_gate$/ : /_fence$/.test(name) ? /^(?!nether).*_fence$|_gate$/ : /_wall$/.test(name) ? /_wall$|_gate$/ : /(_pane|glass|^iron_bars)$/;
  const joins = (one: Block | undefined) => one !== undefined && (kin.test(one.name) || (fills(lookOf(one)) && !/leaves|pumpkin|melon|jack_o/.test(one.name)));
  return finish(name, Object.fromEntries((Object.keys(around) as Side[]).map((one) => [one, String(joins(to(one)))])));
}

/** Which way a stair turns to meet the one before it or behind it, as the game has it. */
function turn({ facing, half }: Record<string, string>, to: (one: Side) => Block | undefined): string {
  const stair = (one: Side) => {
    const other = to(one);
    return other && /_stairs$/.test(other.name) && other.state.half === half ? (other.state.facing as Side) : undefined;
  };
  const across = (one: Side | undefined): one is Side => one !== undefined && one !== facing && one !== opposite(facing as Side);
  const left = clockwise[opposite(facing as Side)];
  const before = stair(facing as Side);
  if (across(before) && stair(opposite(before)) !== facing) return before === left ? "outer_left" : "outer_right";
  const behind = stair(opposite(facing as Side));
  if (across(behind) && stair(behind) !== facing) return behind === left ? "inner_left" : "inner_right";
  return "straight";
}
