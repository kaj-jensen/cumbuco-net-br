# Public rental card feed

`/rental-inventory.json` is a static, read-only card projection generated during the normal Astro build. `src/config/property-catalogue.json` remains the publication allowlist and the property content files remain authoritative. The feed exports only public identity, title, type, bedrooms, property URL and responsive card photos. It exports no full descriptions, prices, booking conditions, reserved dates, calendar URLs or private management fields.

Optional property `status` (published/draft/archived) and `publishOn` fields are supported by the content schema. The feed excludes non-published and future records, along with any property outside the approved catalogue. Existing records need no edits. Update the catalogue through the existing publication workflow when removing a rental; do not maintain a second feed inventory.

Fortaleza Imóveis uses this feed during its builds and saves a validated fallback snapshot. Rental descriptions, calendars and enquiries remain here. If a property is withdrawn, deploy that change here and rebuild Fortaleza so its selected cards refresh. No runtime integration or private API credentials are needed.

The contextual purchase section appears only on relevant rental/discovery pages and links to the corresponding real estate business. Canonicals and language switches continue to describe this site's own rental pages.

Verify with `npm test`, `npm run build`, `node scripts/audit-seo.mjs`, and `npm run test:browser` using the repository's isolated preview setup. The inventory browser test compares feed URLs with rendered published cards on desktop and mobile. Deploy through the existing gated GitHub workflow.
