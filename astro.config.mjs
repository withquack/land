import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import alpinejs from "@astrojs/alpinejs";
import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  site: "https://quack.host",
  // Cloudflare Pages serves pages as /page/. Linking to that form directly
  // saves a redirect on every click.
  trailingSlash: "always",
  integrations: [alpinejs(), sitemap()],
  // Short links that leave the site (keep these in step with the links in
  // src/data/site.ts), and the address of the old QuackPlane page, which
  // now leads to the section about it on the home page.
  redirects: {
    "/quackplane": "/#quackplane",
    "/guides-&-tutorials": "https://vault.quack.host",
    "/discord-flock": "https://discord.gg/asMbYVQkWA",
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
