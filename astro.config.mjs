import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import alpinejs from "@astrojs/alpinejs";
import sitemap from "@astrojs/sitemap";

// Short links that leave the site (keep these in step with the links in
// src/data/site.ts), and the address of the old QuackPlane page, which
// now leads to the section about it on the home page.
const redirects = {
  "/quackplane": "/#quackplane",
  "/guides-&-tutorials": "https://vault.quack.host",
  "/discord-flock": "https://discord.gg/asMbYVQkWA",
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
          if (!Object.hasOwn(redirects, path)) return next();
          res.writeHead(301, { Location: redirects[path] }).end();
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
  integrations: [alpinejs(), sitemap()],
  redirects,
  vite: {
    plugins: [tailwindcss(), shortLinksInDev],
    server: {
      // Each repository's dev server has its own port (design.md, under
      // Repositories): land's is 4321, set in package.json. When it is
      // taken, the server stops rather than moving onto another site's.
      strictPort: true,
      // Service Status' figures come from api.quack.host, which answers
      // only to pages on quack.host and status.quack.host. In dev the page
      // asks the dev server, which asks the API: api.quack.host, or a copy
      // of the api repository running on this computer, to try a change to
      // both before either is deployed (STATUS_API=http://localhost:8080).
      proxy: {
        "/api/service-status/": {
          target: process.env.STATUS_API ?? "https://api.quack.host",
          changeOrigin: true,
          rewrite: () => "/service-status",
        },
      },
    },
  },
});
