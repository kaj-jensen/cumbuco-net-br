import { getPublishedProperties } from "../lib/published-properties";
import { getCollection } from "astro:content";
import catalogue from "../config/property-catalogue.json";
import { rentalInventory } from "../lib/rental-inventory.mjs";

export const prerender = true;
export async function GET() {
  const inventory = rentalInventory(await getPublishedProperties(), catalogue, "pt", "https://www.cumbuco.net.br");
  return new Response(JSON.stringify(inventory), { headers: { "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
