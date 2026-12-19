// Copied from design (src/art/world-picture.ts) by design.mjs. Change it there, then run `node design.mjs`.
/**
 * The picture of a place (world.ts) as it is kept, with the goose and the address it was made at in its corner, where a
 * site draws one itself, as it is built or on a server, with no browser to paint it in: quack.host's example, and its
 * link card. In a browser, the page paints the same on a canvas.
 */
import { drawn } from "./cards";
import { capHeight, line } from "./letters";
import { kept, paths, skies, stands, type Picture } from "./world";

/** Where anyone makes one of their own. */
export const address = "quack.host/island";

/** The picture as an SVG document, by day or by night. */
export function keep(picture: Picture, mascot: string, night = false): string {
  const { at, mark } = stands(picture);
  const { width, height } = kept;
  const goose = `<svg x="${mark.x}" y="${mark.y}" width="${mark.size}" height="${mark.size}" viewBox="${mascot.match(/viewBox="([^"]+)"/)![1]}" fill="none">${[...mascot.matchAll(/<path[^>]*\/>/g)].map(([path]) => path).join("")}</svg>`;
  const name = line(address, { face: "semibold", size: mark.text.size, x: mark.text.x, y: mark.text.y + capHeight("semibold", mark.text.size) / 2, fill: "#ffffff" });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${night ? skies.night : skies.day}"/><g transform="translate(${at.x - picture.x * at.scale} ${at.y - picture.y * at.scale}) scale(${at.scale})" stroke-linejoin="round">${paths(picture, night)}</g>${goose}${name}</svg>`;
}

/** Its link card: the place on the sky, with the goose and the name, as every card has them. */
export function placeCard(picture: Picture, mascot: string): string {
  const { x, y, width, height } = picture;
  return drawn([{ width: width + 8, height: height + 8, svg: `<svg viewBox="${x - 4} ${y - 4} ${width + 8} ${height + 8}">${paths(picture)}</svg>` }], skies.day, mascot);
}
