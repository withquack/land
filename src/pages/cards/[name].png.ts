/**
 * Serves each link card quack.host's pages name (linkCards in
 * src/data/site.ts) as a PNG, at /cards/<name>.png: the picture a link to
 * the page shows where it is pasted. The cards are drawn once, when the
 * site is built, from src/art/cards.ts; /island/'s from the example it shows.
 */
import type { APIRoute, GetStaticPaths } from "astro";
import { cards, draw, png, type CardName } from "../../art/cards";
import { drawPlace } from "../../art/world";
import { example, exampleWorld } from "../../art/world-example";
import { placeCard } from "../../art/world-picture";
import { linkCards } from "../../data/site";
import mascot from "../../../public/mascot.svg?raw";

export const prerender = true;

// Each name must be one of design's cards, or the example's.
const served: readonly (CardName | "island")[] = linkCards;

export const getStaticPaths: GetStaticPaths = () =>
  served.map((name) => ({ params: { name } }));

export const GET: APIRoute = async ({ params }) => {
  const card =
    params.name === "island"
      ? placeCard((await drawPlace(exampleWorld(), example.spot, example.size))!, mascot)
      : draw(cards[params.name as CardName], mascot);
  const image = await png(card);
  // Copied into an array of its own, which a Response takes as its body.
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png" },
  });
};
