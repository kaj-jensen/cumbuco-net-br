// Public card projection only. The catalogue is the publication allowlist.
export function rentalInventory(entries, catalogue, locale, origin, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const bySlug = new Map(entries.map(entry => {
    const data = entry.data ?? entry;
    return [data.slug, data];
  }));
  const properties = catalogue.flatMap(identity => {
    const data = bySlug.get(identity[locale]);
    if (data?.rentalPurpose === "long-term" || (data?.location && data.location !== "Cumbuco")) return [];
    if (!data || (data.status && data.status !== "published") || (data.publishOn && data.publishOn > today) || !data.gallery?.length) return [];
    const image = data.gallery[0];
    const card = image.src.replace(/\.[^.]+$/, "-card");
    return [{
      id: identity.id,
      title: data.title,
      type: data.propertyType === "apartment" ? "apartment" : "house",
      status: "published",
      location: "Cumbuco",
      url: new URL(`/properties/${data.slug}/`, origin).href,
      bedrooms: data.metrics.bedrooms,
      image: {
        src: new URL(`${card}.jpg`, origin).href,
        avif: new URL(`${card}.avif`, origin).href,
        smallAvif: new URL(`${card}-480.avif`, origin).href,
        alt: image.alt || `${data.title}, Cumbuco`,
        width: 720,
        height: 540,
      },
    }];
  });
  return { version: 1, locale, source: origin, generatedAt: now.toISOString(), properties };
}
