import catalogue from "./property-catalogue.json";
const sharedPaths = new Set(["/", "/properties/", "/about-us/", "/contact-cumbuco-rentals/", "/featured-partners/", "/list-your-property/", "/privacy-cookies/", "/terms-and-conditions/", "/action/entire-home/", "/listings/apartment/", "/listings/villa/", "/city/cumbuco/", "/city/cumbuco/beaches/", "/city/cumbuco/kiteboarding/", "/city/cumbuco/local-businesses/", "/city/cumbuco/restaurants/", "/city/cumbuco/things-to-do/", "/city/cumbuco/travel-information/", "/city/cumbuco/where-to-stay/"]);
export function alternatePath(path: string): string | null {
 const property = catalogue.find((item) => path === `/properties/${item.pt}/`);
 if (property) return `/properties/${property.en}/`;
 return sharedPaths.has(path) ? path : null;
}
export function alternateLanguageUrl(path: string): string {
 const purchasePaths = new Set(["/morar-no-cumbuco/","/imoveis-a-venda/","/casas-a-venda/","/apartamentos-a-venda/","/lancamentos/"]);
 return new URL(alternatePath(path) ?? (purchasePaths.has(path) ? "/" : "/properties/"), "https://www.cumbuco.net").toString();
}
