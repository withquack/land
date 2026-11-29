/**
 * What QuackPlane does, one entry per feature. Each feature is a screen
 * of the application, drawn in src/components/plane/plane-app.astro; the
 * smaller picture in src/components/plane-graphic.astro is a close-up of
 * that same screen.
 */
import type { Tone } from "./site";

export interface PlaneFeature {
  id: "console" | "files" | "backups" | "staff";
  title: string;
  /** The feature in two sentences, for the home page. */
  text: string;
  tone: Tone;
}

export const planeFeatures: PlaneFeature[] = [
  {
    id: "console",
    title: "Live console",
    text: "Watch your server's log as it happens and send commands from the same screen. Start, restart and stop are one click away.",
    tone: "purple",
  },
  {
    id: "files",
    title: "Easy file management",
    text: "Upload mods, plugins, and resource packs with drag & drop. Built-in text editor lets you tweak configs without downloading files.",
    tone: "teal",
  },
  {
    id: "backups",
    title: "One-click restoration",
    text: "Someone griefed your server. Roll back your entire server to any previous backup with one click. Everything gets restored – worlds, configs, mods, the lot.",
    tone: "blue",
  },
  {
    id: "staff",
    title: "Create your own staff team",
    text: "Give your friends and moderators access to restart the server, manage files, or monitor players – all without sharing your main login.",
    tone: "magenta",
  },
];
