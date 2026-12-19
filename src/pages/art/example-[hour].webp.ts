/**
 * The example /island/ shows before anyone has opened a world: a place made up (src/art/world-example.ts), drawn and kept
 * as the page keeps anyone's, by day and by night, once, when the site is built.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { drawPlace } from "../../art/world";
import { example, exampleWorld } from "../../art/world-example";
import { keep } from "../../art/world-picture";
import mascot from "../../../public/mascot.svg?raw";

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () => ["day", "night"].map((hour) => ({ params: { hour } }));

export const GET: APIRoute = async ({ params }) => {
  const picture = await drawPlace(exampleWorld(), example.spot, example.size);
  const image = await sharp(Buffer.from(keep(picture!, mascot, params.hour === "night"))).webp({ quality: 88 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
