/**
 * The Terms of Service as text, at /terms-of-service.md: the file the page
 * is made from, the date it last changed at its top. The Client Portal
 * reads it at each order and sends it with the receipt, since the law
 * gives a customer the terms as they were that day, to keep, and a link to
 * a page that changes is not that.
 */
import type { APIRoute } from "astro";
import terms from "./terms-of-service.md?raw";

export const GET: APIRoute = () =>
  new Response(terms.replace(/^layout:.*\r?\n/m, ""), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
