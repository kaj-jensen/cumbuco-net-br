// Trusted public feed: exact origin, canonical property paths, constrained images.
export const SALES_ORIGIN = "https://fortalezaimoveis.com.br";
export const SALES_FEED = SALES_ORIGIN + "/cumbuco-sales-inventory.json";
export const SALES_LANDING = SALES_ORIGIN + "/imoveis/cumbuco/";
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const types = new Set(["house","villa","apartment","commercial","land"]);
const plain = (value, max, min = 1) => {
  if (typeof value !== "string" || value.length < min || value.length > max || /[<>\u0000-\u001f]/u.test(value)) throw Error("Invalid sales text");
  return value;
};
const atOrigin = (value, pattern) => {
  const url = new URL(value);
  if (url.origin !== SALES_ORIGIN || url.username || url.password || url.search || url.hash || !pattern.test(url.pathname)) throw Error("Unexpected sales URL");
  return url.href;
};
export function validateSalesFeed(feed, now = Date.now()) {
  if (feed?.version !== 1 || feed.locale !== "pt" || feed.source !== SALES_ORIGIN || !Array.isArray(feed.properties) || feed.properties.length > 100) throw Error("Invalid sales feed");
  const generated = Date.parse(feed.generatedAt);
  if (!Number.isFinite(generated) || generated > now + 300000) throw Error("Invalid feed date");
  const seen = new Set();
  const properties = feed.properties.map(card => {
    if (typeof card?.id !== "string" || !idPattern.test(card.id) || seen.has(card.id) || card.location !== "Cumbuco" || !["sale","development"].includes(card.transaction) || !types.has(card.type)) throw Error("Invalid sales card");
    seen.add(card.id);
    const imagePath = new RegExp("^/images/properties/" + card.id + "/[a-zA-Z0-9_./-]+\\.webp$");
    return {
      id: card.id, title: plain(card.title, 180), summary: plain(card.summary, 900, 0), transaction: card.transaction, type: card.type,
      location: "Cumbuco", areaLabel: plain(card.areaLabel, 160), url: atOrigin(card.url, /^\/imoveis\/[a-z0-9-]+\/$/),
      price: plain(card.price, 60), area: card.area === null ? null : plain(card.area, 60), bedrooms: card.bedrooms === null ? null : plain(card.bedrooms, 60),
      image: { url: atOrigin(card.image?.url, imagePath), alt: plain(card.image?.alt, 300) },
    };
  });
  return { version: 1, source: SALES_ORIGIN, generatedAt: new Date(generated).toISOString(), checkedAt: new Date(now).toISOString(), properties };
}
export async function readLimited(response, maxBytes) {
  if (!response.ok) throw Error("Source unavailable");
  const length = Number(response.headers.get("content-length"));
  if (length > maxBytes || !response.body) throw Error("Invalid source size");
  const reader = response.body.getReader();
  const buffers = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw Error("Source too large");
      buffers.push(Buffer.from(value));
    }
  } finally { await reader.cancel().catch(()=>{}); }
  return Buffer.concat(buffers);
}
export async function fetchSalesInventory(request = fetch, now = Date.now()) {
  try {
    const response = await request(SALES_FEED, { signal: AbortSignal.timeout(7000), redirect: "error", headers: { accept: "application/json" }, cache: "no-store" });
    if (!response.headers.get("content-type")?.includes("application/json")) throw Error("Unexpected content type");
    const body = await readLimited(response, 200000);
    return { available: true, ...validateSalesFeed(JSON.parse(body.toString("utf8")), now) };
  } catch {
    // Do not keep a stale listing, price, or copied image when the source cannot be checked.
    return { available: false, version: 1, source: SALES_ORIGIN, checkedAt: new Date(now).toISOString(), properties: [] };
  }
}
export function salesGroups(properties) {
  return {
    houses: properties.filter(p => p.transaction === "sale" && ["house","villa"].includes(p.type)),
    apartments: properties.filter(p => p.transaction === "sale" && p.type === "apartment"),
    developments: properties.filter(p => p.transaction === "development"),
    other: properties.filter(p => p.transaction === "sale" && ["commercial","land"].includes(p.type)),
  };
}
