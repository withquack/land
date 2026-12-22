/**
 * What /island/ does: opens the world its reader brings, as a folder, a zip or a panel's .tar.gz, finds the place they have
 * built the most, and paints it on the page as one of our islands (src/art/world*.ts). All of it here in the browser: no
 * request is made with anything of the world in it, as the page says.
 *
 * The drawing code is fetched once a world is brought, not before, so whoever only looks loads none of it.
 */
import type { Picture } from "../art/world";
import type { Entry, Place, Spot, World } from "../art/world-files";
import { flywayName } from "../data/flyways";

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const page = find("island");
const canvas = find<HTMLCanvasElement>("picture");
const status = find("said");
const buttons = [...page.querySelectorAll<HTMLButtonElement>("button")];
const folder = find<HTMLInputElement>("folder");
const file = find<HTMLInputElement>("file");
const spots = find("spots");
const row = find<HTMLTemplateElement>("spot");
const choices = find<HTMLFormElement>("choices");

const tools = async () => ({ ...(await import("../art/world")), ...(await import("../art/world-files")) });
type Tools = Awaited<ReturnType<typeof tools>>;

let world: World | undefined;
/** What its owner calls it: a server's is most often just "world". */
const called = () => (world?.name && !/^world$/i.test(world.name) ? world.name : "");
let picture: Picture | undefined;
let spot: Spot | undefined;
let where = "";

/* ------------------------------------------------------------------ */
/* What it says                                                        */
/* ------------------------------------------------------------------ */

function say(text: string, wrong = false) {
  status.textContent = text;
  status.classList.toggle("text-error", wrong);
  status.classList.toggle("text-secondary", !wrong);
}

/** How far it has got, every tenth of the way: a screen reader says each. */
function progress(doing: string) {
  let last = -1;
  return (share: number) => {
    const tenth = Math.min(9, Math.floor(share * 10));
    if (tenth === last) return;
    last = tenth;
    say(`${doing}, ${tenth * 10}%.`);
  };
}

let working = false;
let next: ((tools: Tools) => Promise<void>) | undefined;
/**
 * One thing at a time, its buttons out of use meanwhile, and whatever goes wrong said where a done would be. What is
 * chosen meanwhile, as by going down the sizes with the arrow keys, is done after it, the last of it alone.
 */
async function work(what: (tools: Tools) => Promise<void>) {
  if (working) {
    next = what;
    return;
  }
  working = true;
  for (const button of buttons) button.setAttribute("aria-disabled", "true");
  let read: Tools | undefined;
  try {
    read = await tools();
    await what(read);
  } catch (error) {
    const known = read && error instanceof read.Unreadable;
    const closed = error instanceof DOMException && error.name === "AbortError";
    if (closed) say("");
    else if (!read) say("The part that draws could not be fetched. Check your connection, reload this page, and choose your world again.", true);
    else say(known ? (error as Error).message : "Your browser could not read it. If the world is open in Minecraft, close it there, and choose it again.", true);
    if (!known && !closed) console.error(error);
  }
  for (const button of buttons) button.removeAttribute("aria-disabled");
  working = false;
  const waits = next;
  next = undefined;
  if (waits) await work(waits);
}

// Out of use, a button is not disabled, which would take the focus from a reader using keys: pressed by one, it does nothing.
const idle = (event: MouseEvent) => {
  if (!working || !(event.target as Element).closest("button")) return;
  event.preventDefault();
  event.stopPropagation();
};
page.addEventListener("click", idle, { capture: true });

/** Lets the page be drawn as it stands, so what was just said is read before the work begins. */
const drawnFirst = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

/* ------------------------------------------------------------------ */
/* Opening a world                                                     */
/* ------------------------------------------------------------------ */

/** What nothing of a world is in, so a whole server's folder is gone through in a moment. */
const passed = /^(\.git|node_modules|libraries|versions|cache|logs|crash-reports|plugins|mods|config|datapacks|entities|poi|data|stats|advancements|DIM-?1|the_nether|the_end)$/;

/** The files of a folder as the browser's own picker hands it over, which, unlike a file field, doesn't speak of uploading. */
async function inFolder(handle: FileSystemDirectoryHandle, { ofWorld }: Tools, path = `${handle.name}/`, deep = 0): Promise<Entry[]> {
  const found: Promise<Entry[]>[] = [];
  for await (const [name, one] of (handle as unknown as { entries(): AsyncIterable<[string, FileSystemHandle]> }).entries()) {
    if (one.kind === "directory") {
      if (deep < 8 && !passed.test(name)) found.push(inFolder(one as FileSystemDirectoryHandle, { ofWorld } as Tools, `${path}${name}/`, deep + 1));
    } else if (ofWorld(path + name)) {
      found.push(
        (one as FileSystemFileHandle).getFile().then((file) => [{ path: path + name, size: file.size, bytes: async () => new Uint8Array(await file.arrayBuffer()) }]),
      );
    }
  }
  return (await Promise.all(found)).flat();
}

/** The same of a folder dropped on the page. */
async function inEntry(entry: FileSystemEntry, { ofWorld }: Tools, path = "", deep = 0): Promise<Entry[]> {
  if (entry.isFile) {
    if (!ofWorld(path + entry.name)) return [];
    const file = await new Promise<File>((done, failed) => (entry as FileSystemFileEntry).file(done, failed));
    return [{ path: path + entry.name, size: file.size, bytes: async () => new Uint8Array(await file.arrayBuffer()) }];
  }
  if (deep > 8 || (deep > 0 && passed.test(entry.name))) return [];
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const inside: FileSystemEntry[] = [];
  for (;;) {
    // A hundred at a time, until it hands over none.
    const some = await new Promise<FileSystemEntry[]>((done, failed) => reader.readEntries(done, failed));
    if (!some.length) break;
    inside.push(...some);
  }
  return (await Promise.all(inside.map((one) => inEntry(one, { ofWorld } as Tools, `${path}${entry.name}/`, deep + 1)))).flat();
}

const open = (read: (tools: Tools) => Promise<Entry[]>) =>
  work(async (tools) => {
    say("Reading it.");
    const opened = await tools.World.from(await read(tools));
    say("Finding where you’ve built the most.");
    const places = await opened.places(progress("Finding where you’ve built the most"));
    world = opened;
    list(places);
    await draw(tools, places[0], nameOf(places, 0).toLowerCase());
  });

const nameOf = (places: Place[], at: number) => {
  const { why } = places[at];
  if (why === "played") return "Where you’ve built the most";
  if (why === "spawn") return "The spawn";
  return places.slice(0, at).some((one) => one.why === "home") ? "Another player’s home" : "A player’s home";
};

/** The places found, each a row to choose, the first chosen. */
function list(places: Place[]) {
  spots.replaceChildren(
    ...places.map((place, at) => {
      const one = row.content.cloneNode(true) as DocumentFragment;
      const input = one.querySelector("input")!;
      input.value = String(at);
      input.checked = at === 0;
      one.querySelector("[data-name]")!.textContent = nameOf(places, at);
      one.querySelector("[data-at]")!.textContent = `${place.x}, ${place.z}`;
      input.addEventListener("change", () => void work((tools) => draw(tools, place, nameOf(places, at).toLowerCase())));
      return one;
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Drawing it                                                          */
/* ------------------------------------------------------------------ */

const chosen = (name: string) => choices.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value;

async function draw(tools: Tools, at: Spot, place: string) {
  if (!world) return;
  say("Drawing it.");
  await drawnFirst();
  const made = await tools.drawPlace(world, at, Number(chosen("size")));
  if (!made) {
    say("Nobody has been there yet, so there is nothing to draw. Choose another spot.", true);
    return;
  }
  [picture, spot, where] = [made, at, place];
  await show(tools);
  say(`Drawn. Nothing of ${called() || "your world"} was sent anywhere.`);
}

async function show(tools: Tools) {
  if (!picture || !world) return;
  const night = chosen("hour") === "night";
  const { kept, skies, stands, paint } = tools;
  const to = canvas.getContext("2d")!;
  to.fillStyle = night ? skies.night : skies.day;
  to.fillRect(0, 0, kept.width, kept.height);
  const { at, address } = stands(picture);
  paint(to, picture, at, night);
  await document.fonts.load(`600 ${address.size}px "IBM Plex Sans"`);
  to.font = `600 ${address.size}px "IBM Plex Sans", sans-serif`;
  to.textBaseline = "alphabetic";
  to.fillStyle = "#ffffff";
  to.fillText("quack.host/island", address.x, address.y);

  canvas.setAttribute("aria-label", `${called() || "Your world"} by ${night ? "night" : "day"}, ${where}, drawn as an island.`);
  find("caption").textContent = `${called() || "Your world"}${world.version ? `, last opened in ${world.version}` : ""}: ${where}.`;
  page.dataset.drawn = "";
}

const blob = () => new Promise<Blob>((done, failed) => canvas.toBlob((one) => (one ? done(one) : failed(new Error("no picture")))));

/* ------------------------------------------------------------------ */
/* What the reader presses                                             */
/* ------------------------------------------------------------------ */

find("choose-folder").addEventListener("click", () => {
  const picker = (window as unknown as { showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker;
  if (picker) void open(async (tools) => inFolder(await picker.call(window), tools));
  else folder.click();
});
find("choose-file").addEventListener("click", () => file.click());
folder.addEventListener("change", () => {
  const files = [...(folder.files ?? [])];
  folder.value = "";
  if (files.length) void open(async ({ fromFiles, ofWorld }) => fromFiles(files.map((one) => ({ path: one.webkitRelativePath || one.name, file: one })).filter(({ path }) => ofWorld(path))));
});
file.addEventListener("change", () => {
  const one = file.files?.[0];
  file.value = "";
  if (one) void open(({ fromFile }) => fromFile(one, progress("Reading it")));
});

// Anywhere on the page, so nobody has to aim; a file dropped beside a small box would open in its place.
let over = 0;
const holds = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
addEventListener("dragenter", (event) => holds(event) && (over++, (page.dataset.over = "")));
addEventListener("dragleave", (event) => holds(event) && --over <= 0 && ((over = 0), delete page.dataset.over));
addEventListener("dragover", (event) => holds(event) && event.preventDefault());
addEventListener("drop", (event) => {
  if (!holds(event)) return;
  event.preventDefault();
  over = 0;
  delete page.dataset.over;
  const items = [...event.dataTransfer!.items].filter((item) => item.kind === "file");
  const entries = items.map((item) => item.webkitGetAsEntry()).filter((entry) => entry !== null);
  const files = [...event.dataTransfer!.files];
  if (files[0] && (!entries.length || (entries.length === 1 && entries[0].isFile))) void open(({ fromFile }) => fromFile(files[0], progress("Reading it")));
  else if (entries.length) void open(async (tools) => (await Promise.all(entries.map((entry) => inEntry(entry, tools)))).flat());
});

for (const input of choices.querySelectorAll<HTMLInputElement>('input[name="size"]')) input.addEventListener("change", () => spot && void work((tools) => draw(tools, spot!, where)));
for (const input of choices.querySelectorAll<HTMLInputElement>('input[name="hour"]')) input.addEventListener("change", () => void work(show));

choices.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = ["x", "z"].map((name) => choices.elements.namedItem(name) as HTMLInputElement);
  const note = find("spot-note");
  const values = fields.map((field) => field.value.trim().replace(/^[−–]/, "-"));
  const wrong = fields.filter((_, at) => !/^-?\d{1,8}$/.test(values[at]));
  for (const field of fields) field.toggleAttribute("aria-invalid", wrong.includes(field));
  note.textContent = wrong.length ? "Write x and z as whole numbers, as 120 and -48." : note.dataset.hint!;
  note.classList.toggle("text-error", wrong.length > 0);
  note.classList.toggle("text-helper", !wrong.length);
  if (wrong.length) return wrong[0].focus();
  for (const input of spots.querySelectorAll("input")) input.checked = false;
  void work((tools) => draw(tools, { x: Number(values[0]), z: Number(values[1]) }, `around ${values[0]}, ${values[1]}`));
});

const answer = find("kept");
const keep = (what: () => Promise<string>) => async () => {
  answer.textContent = "";
  try {
    answer.textContent = await what();
    answer.classList.remove("text-error");
  } catch {
    answer.textContent = "Your browser did not let it be copied. Save it instead.";
    answer.classList.add("text-error");
  }
};
find("save").addEventListener(
  "click",
  keep(async () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await blob());
    const name = called().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    link.download = `${name ? `${name}-` : ""}island${chosen("hour") === "night" ? "-by-night" : ""}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    return `Saved as ${link.download}.`;
  }),
);
const copy = find("copy");
// Out of reach in a browser that can't: Save does it there.
if (!("ClipboardItem" in window) || !navigator.clipboard?.write) copy.hidden = true;
copy.addEventListener(
  "click",
  keep(async () => {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob() })]);
    return "Copied. Paste it in a chat.";
  }),
);

// The code of the link that led here goes on to the waitlist with its reader, so a sign-up says which post brought it.
const ref = new URLSearchParams(location.search).get("ref");
const join = document.querySelector<HTMLAnchorElement>('a[href="/waitlist/?ref=island"]');
if (join && ref && flywayName.test(ref)) join.href = `/waitlist/?ref=${ref}`;
