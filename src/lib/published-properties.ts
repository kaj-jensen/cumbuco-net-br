import { getCollection } from "astro:content";
import catalogue from "../config/property-catalogue.json";
import { isPublishedProperty } from "./property-publication.mjs";
const slugs = new Set(catalogue.map(item => item.pt));
export const getPublishedProperties = () => getCollection("properties", ({ data }) => slugs.has(data.slug) && isPublishedProperty(data));
