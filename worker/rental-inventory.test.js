import { test } from "node:test";
import assert from "node:assert/strict";
import { rentalInventory } from "../src/lib/rental-inventory.mjs";

test("public feed follows the catalogue and excludes unpublished and future properties", () => {
  const make = (slug, extra = {}) => ({slug, title: slug, propertyType: "villa", metrics: {bedrooms: 3}, gallery: [{src: "/images/properties/a/hero.jpg", alt: "Casa com jardim no Cumbuco"}], reservedDates: ["private"], ...extra});
  const records = [make("live"), make("draft", {status:"draft"}), make("future", {publishOn:"2099-01-01"}), make("removed"), make("archived", {status:"archived"})];
  const catalogue = ["live", "draft", "future", "archived"].map(id => ({id,pt:id,en:id}));
  const feed = rentalInventory(records, catalogue, "pt", "https://www.cumbuco.net.br", new Date("2026-12-04"));
  assert.deepEqual(feed.properties.map(p => p.id), ["live"]);
  assert.equal(feed.properties[0].url, "https://www.cumbuco.net.br/properties/live/");
  assert.equal(JSON.stringify(feed).includes("reservedDates"), false);
  assert.equal(JSON.stringify(feed).includes("private"), false);
  assert.equal(JSON.stringify(feed).includes("descriptionHtml"), false);
});
