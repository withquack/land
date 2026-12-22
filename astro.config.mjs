import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import alpinejs from "@astrojs/alpinejs";
import sitemap from "@astrojs/sitemap";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  destinationOf,
  flywayName,
  flyways,
  reserved,
} from "./src/data/flyways.ts";

// Short links that leave the site (keep these in step with the links in
// src/data/site.ts), the address of the old QuackPlane page, which now
// leads to the section about it on the home page, and the address of
// Service Status before it became a site of its own.
const redirects = {
  "/quackplane": "/#quackplane",
  "/guides-&-tutorials": "https://vault.quack.host",
  "/discord-flock": "https://discord.gg/asMbYVQkWA",
  "/service-status": "https://status.quack.host/",
};

// The flyways, the short links handed to partners (src/data/flyways.ts).
// Once the site is built, each name is checked against what was built, so
// a flyway can never take a page's address, and the flyways are written
// into _routes.json: Cloudflare Pages then runs the function that sends
// them on (functions/[flyway].ts) for those addresses and the waitlist's
// API alone, and every page stays a plain file.
const flywayRoutes = {
  name: "flyways",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const out = fileURLToPath(dir);
      const taken = new Set([
        ...reserved,
        ...fs.readdirSync(out).map((entry) => entry.replace(/\.[^.]+$/, "")),
      ]);
      const seen = new Set();
      for (const { name } of flyways) {
        if (!flywayName.test(name)) {
          throw new Error(`Flyway "${name}": a name is lowercase letters, digits and dashes, 32 at most.`);
        }
        if (taken.has(name)) {
          throw new Error(`Flyway "${name}" has the address of a page or a reserved name: choose another.`);
        }
        if (seen.has(name)) throw new Error(`Flyway "${name}" is listed twice.`);
        seen.add(name);
      }
      const routes = {
        version: 1,
        include: [
          "/api/*",
          ...flyways.flatMap(({ name }) => [`/${name}`, `/${name}/`]),
        ],
        exclude: [],
      };
      fs.writeFileSync(`${out}/_routes.json`, JSON.stringify(routes, null, 2));
    },
  },
};

// In dev, where no function runs, a flyway leads where it will, uncounted.
const devLinks = {
  ...redirects,
  ...Object.fromEntries(
    flyways.map((flyway) => [`/${flyway.name}`, destinationOf(flyway)]),
  ),
};

// People type the short links without the closing slash. Cloudflare Pages
// adds it and the redirect follows, but the dev server answers 404 to any
// address without one, so in dev they redirect straight away. Astro puts
// that 404 check at the front of the line once every plugin is set up, so
// this goes in front of it at the same point.
const shortLinksInDev = {
  name: "short-links-in-dev",
  apply: "serve",
  configureServer(server) {
    return () => {
      server.middlewares.stack.unshift({
        route: "",
        handle(req, res, next) {
          let path;
          try {
            path = decodeURI(new URL(req.url, "http://localhost").pathname);
          } catch {
            return next();
          }
          path = path.replace(/(.)\/$/, "$1");
          if (!Object.hasOwn(devLinks, path)) return next();
          res.writeHead(Object.hasOwn(redirects, path) ? 301 : 302, { Location: devLinks[path] }).end();
        },
      });
    };
  },
};

// https://astro.build/config
export default defineConfig({
  site: "https://quack.host",
  // Cloudflare Pages serves pages as /page/. Linking to that form directly
  // saves a redirect on every click.
  trailingSlash: "always",
  integrations: [alpinejs(), sitemap(), flywayRoutes],
  redirects,
  vite: {
    plugins: [tailwindcss(), shortLinksInDev],
    server: {
      // Each of our sites has its own port in dev: land's is 4321, set in
      // package.json. When it is taken, the server stops rather than
      // moving onto another site's.
      strictPort: true,
    },
    build: {
      // The three fonts a page is drawn in go inside the stylesheet, which
      // it waits for before it shows anything, as on QuackVault. Fetched
      // beside it, they came after the text on a slow phone line, and the
      // page moved as its lines broke anew. Mono, for QuackPlane's pictures
      // and little else, still comes beside it.
      assetsInlineLimit: (file) =>
        /ibm-plex-sans-latin-(300|400|600)-normal\.woff2$/.test(file) || undefined,
      // Tailwind's own list, but for Safari, which it takes from 16.4: an iPad on iPadOS 15 skips a rule for a screen's width as
      // newer ones are written, so it got a phone's page, stretched.
      cssTarget: ["chrome111", "firefox128", "safari15.4", "ios15.4"],
    },
  },
});
