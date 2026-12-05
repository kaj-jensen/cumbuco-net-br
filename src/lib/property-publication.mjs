export function isPublishedProperty(data, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  return (!data.status || data.status === "published") && (!data.publishOn || data.publishOn <= today) && Boolean(data.gallery?.length);
}
