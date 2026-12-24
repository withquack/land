/**
 * What QuackHost can host. Servers run as containers, so the list covers
 * games and other software alike. The home page and the Games page both
 * read from here.
 *
 * Minecraft's two editions come from the guides on QuackVault, and Hytale
 * is the owner's choice. Terraria, Valheim and the container are a
 * starting line-up to confirm or swap before launch.
 *
 * Each entry says only what is particular to that thing. What every
 * server gets (backups, staff accounts, the dedicated IP) is said once,
 * on the pages about those, not repeated here six times.
 */
import type { SceneName } from "../art/scenes";
import { links, type Tone } from "./site";

export interface Host {
  /** Used in the address: /games/#java */
  id: string;
  name: string;
  kind: "Game" | "App";
  /** Illustration name from src/art/scenes.ts. */
  art: SceneName;
  tone: Tone;
  /** One line, for the cards. */
  summary: string;
  /** A short paragraph, for the Games page. */
  intro: string;
  /** What QuackHost does for this one in particular. One to three. */
  points: string[];
  facts: { term: string; detail: string }[];
  /** The guides QuackVault has for it, in its own words. May be empty. */
  guides: Guide[];
  /** Memory to start with, in GiB: one of the sizes in plans.ts. */
  startRam: number;
  /**
   * What that size is enough for and when to go bigger. Advice, not a
   * promise. It is always shown beside the size, so it does not repeat it.
   */
  sizing: string;
}

export interface Guide {
  title: string;
  /** What the guide gets you, as QuackVault's home page puts it. */
  text: string;
  href: string;
}

const guide = (title: string, text: string, path: string): Guide => ({
  title,
  text,
  href: `${links.guides}/${path}/`,
});

export const hosts: Host[] = [
  {
    id: "java",
    name: "Minecraft: Java Edition",
    kind: "Game",
    art: "java",
    tone: "green",
    summary: "The original, with the biggest library of plugins and mods.",
    intro:
      "Java Edition is where Minecraft's plugin and mod scenes live. Run a plain vanilla world, add plugins for ranks, economies and minigames, or load a full modpack.",
    points: [
      "Search for plugins and mods in QuackPlane, and press Add: the version that fits goes on",
      "Bring your own world in, as a zip",
      "Send friends one link: how to join, the version to play and the mods to add",
    ],
    facts: [
      { term: "Plays on", detail: "Windows, macOS, Linux" },
      {
        term: "Customize with",
        detail: "Plugins for Paper or Spigot; mods on Fabric, NeoForge or Forge",
      },
    ],
    guides: [
      guide(
        "Inviting Friends",
        "Get friends onto your server, whatever Minecraft says",
        "minecraft/java-edition/inviting",
      ),
      guide(
        "Inviting Bedrock Friends",
        "Let friends on Windows, a phone or a tablet join, with Geyser",
        "minecraft/java-edition/bedrock-friends",
      ),
      guide(
        "Installing Plugins",
        "Add new features that players don't have to install",
        "minecraft/java-edition/plugins",
      ),
      guide(
        "Choosing Plugins",
        "Find good ones for survival, a spawn and talking",
        "minecraft/java-edition/choosing-plugins",
      ),
      guide(
        "Installing Mods",
        "Add new blocks, items and creatures with Fabric, NeoForge or Forge",
        "minecraft/java-edition/mods",
      ),
      guide(
        "Installing a Modpack",
        "Play a whole modpack with your friends",
        "minecraft/java-edition/modpacks",
      ),
      guide(
        "Installing Data Packs",
        "Add graves, new recipes or whole new landscapes to your world",
        "minecraft/java-edition/data-packs",
      ),
      guide(
        "Uploading a World",
        "Bring your singleplayer world or a downloaded map to your server",
        "minecraft/java-edition/worlds",
      ),
      guide(
        "Using Schematics",
        "Put a build you downloaded into your world, or save one of your own",
        "minecraft/java-edition/schematics",
      ),
      guide(
        "Starting a New World",
        "Start over, and keep the old world to go back to",
        "minecraft/java-edition/new-world",
      ),
      guide(
        "Adding More Worlds",
        "Have several worlds at once, and let players go between them",
        "minecraft/java-edition/more-worlds",
      ),
      guide(
        "Adding Skyblock",
        "Give every player an island in the sky, or a single block",
        "minecraft/java-edition/skyblock",
      ),
      guide(
        "Sending Players to Another Server",
        "Let players go from one server to another without leaving the game",
        "minecraft/java-edition/transfer",
      ),
      guide(
        "Setting Up a Whitelist",
        "Choose exactly who can join your server",
        "minecraft/java-edition/whitelist",
      ),
      guide(
        "Protecting Builds from Griefers",
        "Keep builds and chests safe, and undo what a griefer did",
        "minecraft/java-edition/griefing",
      ),
      guide(
        "Stopping X-Ray",
        "Hide ores from players who see through the ground",
        "minecraft/java-edition/xray",
      ),
      guide(
        "Changing Server Settings",
        "Change the difficulty, player limit, game rules and more",
        "minecraft/java-edition/settings",
      ),
      guide(
        "Letting Players Teleport",
        "Give players homes and warps, and a way to each other",
        "minecraft/java-edition/homes",
      ),
      guide(
        "Adding Money and Shops",
        "Let players sell what they gather, and open shops of their own",
        "minecraft/java-edition/economy",
      ),
      guide(
        "Adding a Live Map",
        "Let everyone look around your world in a browser",
        "minecraft/java-edition/live-map",
      ),
      guide(
        "Sharing Chat with Discord",
        "Let players and friends on Discord answer each other",
        "minecraft/java-edition/discord",
      ),
      guide(
        "Making a Player an Operator",
        "Let a player use commands in-game",
        "minecraft/java-edition/operators",
      ),
      guide(
        "Giving Players Ranks",
        "Let moderators kick and ban, and show ranks in chat",
        "minecraft/java-edition/ranks",
      ),
      guide(
        "Adding a Resource Pack",
        "Give every player the same textures and sounds",
        "minecraft/java-edition/resource-pack",
      ),
      guide(
        "Changing the Server Software",
        "Go from plugins to mods or back, and keep your world",
        "minecraft/java-edition/software",
      ),
      guide(
        "Making Paper Play Like Vanilla",
        "Bring back TNT duping, bedrock breaking and more",
        "minecraft/java-edition/paper",
      ),
      guide(
        "Changing the Minecraft Version",
        "Update to a new Minecraft version, or go back to an older one",
        "minecraft/java-edition/version",
      ),
      guide(
        "Fixing a Crashed Server",
        "Find out why your server crashed or won't start, and put it right",
        "minecraft/java-edition/crashes",
      ),
      guide(
        "Fixing a Laggy Server",
        "Find out what slows your server down, and make it keep up",
        "minecraft/java-edition/lag",
      ),
    ],
    startRam: 4,
    sizing:
      "Enough for vanilla and plugins. Modpacks usually want 8 GiB or more.",
  },
  {
    id: "bedrock",
    name: "Minecraft: Bedrock Edition",
    kind: "Game",
    art: "bedrock",
    tone: "blue",
    summary: "For phones, tablets and Windows, with cross-play.",
    intro:
      "Bedrock Edition is the Minecraft on phones, tablets and Windows. Players on all of them can share one world, so it suits groups who play on different devices.",
    points: [
      "Manage the server from any device, including the one you play on",
      "Bring your own world in, as a .mcworld file",
      "Send friends one link: how to join, and a way to ask to be let in while your allowlist is on",
    ],
    facts: [
      {
        term: "Plays on",
        detail: "Windows, iOS, Android",
      },
      // Since 26.70 a console takes only a server whose port answers HTTPS
      // with a certificate a browser would trust, and a Bedrock server has
      // none. QuackVault's guide says why, below. Once each server has one,
      // this, the summary, the intro and the guide say consoles again.
      {
        term: "On consoles",
        detail:
          "Can't join yet. Since Minecraft 26.70, the December 2026 update, Xbox, PlayStation and Nintendo Switch only join servers with a security certificate.",
      },
      { term: "Customize with", detail: "Add-ons" },
    ],
    guides: [
      guide(
        "Inviting Friends",
        "Get friends onto your server, whatever Minecraft says",
        "minecraft/bedrock-edition/inviting",
      ),
      guide(
        "Joining From a Console",
        "Why players on Xbox, PlayStation and Nintendo Switch can't join yet",
        "minecraft/bedrock-edition/consoles",
      ),
      guide(
        "Installing Add-Ons",
        "Add behavior packs and resource packs to your server",
        "minecraft/bedrock-edition/addons",
      ),
      guide(
        "Uploading a World",
        "Bring a world from your own game to your server",
        "minecraft/bedrock-edition/worlds",
      ),
      guide(
        "Starting a New World",
        "Start over, and keep the old world to go back to",
        "minecraft/bedrock-edition/new-world",
      ),
      guide(
        "Setting Up an Allowlist",
        "Choose exactly who can join your server",
        "minecraft/bedrock-edition/allowlist",
      ),
      guide(
        "Changing Server Settings",
        "Change the name, game mode, difficulty, game rules and more",
        "minecraft/bedrock-edition/settings",
      ),
      guide(
        "Making a Player an Operator",
        "Let a player use commands in-game",
        "minecraft/bedrock-edition/operators",
      ),
      guide(
        "Updating Your Server",
        "Catch up with Minecraft's updates, so players can keep joining",
        "minecraft/bedrock-edition/updating",
      ),
      guide(
        "Fixing a Laggy Server",
        "Find out what slows your server down, and make it keep up",
        "minecraft/bedrock-edition/lag",
      ),
    ],
    startRam: 4,
    sizing: "Bedrock is light, so this goes a long way.",
  },
  {
    id: "terraria",
    name: "Terraria",
    kind: "Game",
    art: "terraria",
    tone: "teal",
    summary: "A 2D world to dig, fight and build in with friends.",
    intro:
      "Terraria is a 2D sandbox adventure: dig deep, fight bosses and build a base together. A hosted server keeps the world there for everyone, whether or not its owner is playing.",
    points: ["Upload a world of your own, or start a new one from a seed"],
    // Since Terraria 1.4.6 (November 24, 2026), by Re-Logic's own words on
    // Steam. Mods are tModLoader's, which its owner turns on in QuackPlane and
    // only computers can join.
    facts: [
      {
        term: "Plays on",
        detail: "Windows, macOS, Linux, iOS, Android, Xbox and PlayStation",
      },
      {
        term: "On Nintendo Switch",
        detail: "Can't join a hosted server, as Nintendo doesn't allow it.",
      },
      { term: "Customize with", detail: "Mods, with tModLoader" },
    ],
    guides: [
      guide(
        "Inviting Friends",
        "Get friends onto your server from PC, console or phone",
        "terraria/inviting",
      ),
      guide(
        "Installing Mods",
        "Play with tModLoader and its mods",
        "terraria/mods",
      ),
      guide(
        "Uploading a World",
        "Carry on your own world on your server",
        "terraria/worlds",
      ),
      guide(
        "Starting a New World",
        "Start over, and keep the old world to go back to",
        "terraria/new-world",
      ),
      guide(
        "Using Commands",
        "Make it day, send everyone a message and more",
        "terraria/commands",
      ),
      guide(
        "Fixing a Laggy Server",
        "Stop enemies from jumping about, and the game from going in slow motion",
        "terraria/lag",
      ),
      guide(
        "Updating Your Server",
        "Catch up with Terraria's updates, so players can keep joining",
        "terraria/updating",
      ),
    ],
    startRam: 4,
    sizing: "Plenty for most worlds: Terraria is light on memory.",
  },
  {
    // In early access since January 13, 2026. The figures are from Hytale's
    // own server manual: 4 GiB of memory at least, and mods that live on
    // the server, so players install nothing.
    id: "hytale",
    name: "Hytale",
    kind: "Game",
    art: "hytale",
    tone: "purple",
    summary:
      "A block world built for adventure, with mods nobody has to install.",
    intro:
      "Hytale is a block game with adventure at its center: explore, fight and build in a world made for it. It is in early access, and its servers came out with the game, so your community can have a world of its own from the start.",
    points: [
      "Drop a mod into the mods folder and everyone who joins has it",
      "Take a backup before each early-access update, and roll back if it goes wrong",
    ],
    facts: [
      { term: "Plays on", detail: "Windows, macOS, Linux" },
      { term: "Customize with", detail: "Mods, kept on the server" },
    ],
    guides: [
      guide(
        "Inviting Friends",
        "Connect your Hytale account and send friends the address",
        "hytale/inviting",
      ),
      guide(
        "Installing Mods",
        "Add mods that every player gets without installing anything",
        "hytale/mods",
      ),
      guide(
        "Uploading a World",
        "Bring your singleplayer world to your server",
        "hytale/worlds",
      ),
      guide(
        "Starting a New World",
        "Start over, and keep the old world to go back to",
        "hytale/new-world",
      ),
      guide(
        "Setting Up a Whitelist",
        "Choose exactly who can join your server",
        "hytale/whitelist",
      ),
      guide(
        "Changing Server Settings",
        "Change the name, password, player limit, PvP and more",
        "hytale/settings",
      ),
      guide(
        "Making a Player an Operator",
        "Let a player use commands in-game",
        "hytale/operators",
      ),
      guide(
        "Updating Your Server",
        "Catch up with Hytale's updates, so players can keep joining",
        "hytale/updating",
      ),
      guide(
        "Fixing a Laggy Server",
        "See whether your server is slow, and make it keep up",
        "hytale/lag",
      ),
      guide(
        "Fixing a Crashed Server",
        "Find out why your server crashed or won't start, and put it right",
        "hytale/crashes",
      ),
    ],
    startRam: 6,
    sizing:
      "Hytale's own minimum is 4 GiB, so this leaves some room. With mods or a bigger group, think about 8 GiB.",
  },
  {
    id: "valheim",
    name: "Valheim",
    kind: "Game",
    art: "valheim",
    tone: "magenta",
    summary: "A Viking survival world for you and your crew.",
    intro:
      "Valheim is a co-op survival game set in a Viking afterlife. A hosted server means the world is there whenever any of your crew wants to sail, not only when the host is playing.",
    points: ["Upload your existing world and carry on where you left off"],
    facts: [
      {
        term: "Plays on",
        detail: "PC, Xbox, PlayStation 5 and Nintendo Switch 2, with cross-play",
      },
      { term: "Customize with", detail: "Mods, with BepInEx" },
    ],
    guides: [
      guide(
        "Inviting Friends",
        "Get friends onto your server from PC or console",
        "valheim/inviting",
      ),
      guide(
        "Installing Mods",
        "Change the game with mods from Thunderstore",
        "valheim/mods",
      ),
      guide(
        "Uploading a World",
        "Carry on your own world on your server",
        "valheim/worlds",
      ),
      guide(
        "Starting a New World",
        "Start over, and keep the old world to go back to",
        "valheim/new-world",
      ),
      guide(
        "Setting Up a Whitelist",
        "Choose exactly who can join your server",
        "valheim/whitelist",
      ),
      guide(
        "Changing World Modifiers",
        "Make fights easier or harder, stop raids, take ore through portals and more",
        "valheim/modifiers",
      ),
      guide(
        "Making a Player an Admin",
        "Let a player kick and ban others in-game",
        "valheim/admins",
      ),
      guide(
        "Updating Your Server",
        "Catch up with Valheim's updates, so players can keep joining",
        "valheim/updating",
      ),
      guide(
        "Fixing a Laggy Server",
        "Stop creatures from jumping about, and doors from opening late",
        "valheim/lag",
      ),
    ],
    startRam: 4,
    sizing: "Enough for a crew of friends. Big or modded worlds can want 8 GiB.",
  },
  {
    id: "container",
    name: "Your own container",
    kind: "App",
    art: "containers",
    tone: "cyan",
    summary: "If it runs in Docker, we can probably host it.",
    intro:
      "Every QuackHost server is a container under the hood, so games are only the start. Discord bots, voice servers, small web apps, databases: if it runs in Docker, tell us what you have in mind.",
    points: [
      "The same control plane as the game servers",
      "Live log, with start, restart and stop one click away",
    ],
    facts: [
      {
        term: "Good for",
        detail: "Discord bots, voice servers, web apps, databases",
      },
      { term: "Runs", detail: "Docker images" },
    ],
    guides: [],
    startRam: 4,
    sizing:
      "A place to begin. Watch the usage in QuackPlane, and change size if you need to.",
  },
];
