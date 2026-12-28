import catalogue from "./property-catalogue.json";
export const site = {
  name: "Cumbuco Aluguéis por Temporada",
  shortName: "Cumbuco Aluguéis",
  url: "https://www.cumbuco.net.br",
  phone: "+55 85 98813 9402",
  email: "info@cumbuco.net.br",
  whatsapp: "https://wa.me/5585988139402",
  description:
    "Portal de Cumbuco, Ceará: turismo, hospedagem, aluguel por temporada, moradia e imóveis à venda.",
  locale: "pt-BR",
  primaryNavigation: [
    {
      label: "Aluguéis",
      href: "/properties/",
      children: [
        { label: "Todos os imóveis", href: "/properties/" },
        { label: "Villas com piscina", href: "/casas-de-praia-cumbuco/" },
        { label: "Apartamentos", href: "/listings/apartment/" },
        { label: "Villas", href: "/listings/villa/" },
      ],
    },
    {
      label: "Guia de Cumbuco",
      href: "/city/cumbuco/",
      children: [
        { label: "Visão geral", href: "/city/cumbuco/" },
        { label: "Onde ficar", href: "/city/cumbuco/where-to-stay/" },
        { label: "Restaurantes", href: "/city/cumbuco/restaurants/" },
        { label: "O que fazer", href: "/city/cumbuco/things-to-do/" },
        { label: "Praias e lagoas", href: "/city/cumbuco/beaches/" },
        { label: "Kitesurf", href: "/city/cumbuco/kiteboarding/" },
        { label: "Planeje sua viagem", href: "/city/cumbuco/travel-information/" },
        { label: "Guia local", href: "/city/cumbuco/local-businesses/" },
      ],
    },
    {
      label: "Morar e comprar",
      href: "/morar-no-cumbuco/",
      children: [
        { label: "Morar no Cumbuco", href: "/morar-no-cumbuco/" },
        { label: "Imóveis à venda", href: "/imoveis-a-venda/" },
        { label: "Casas à venda", href: "/casas-a-venda/" },
        { label: "Apartamentos à venda", href: "/apartamentos-a-venda/" },
        { label: "Lançamentos", href: "/lancamentos/" },
      ],
    },
    { label: "Anuncie seu imóvel", href: "/list-your-property/" },
    { label: "Sobre", href: "/about-us/" },
    { label: "Contato", href: "/contact-cumbuco-rentals/" },
  ],
  footerNavigation: [
    { label: "Termos e condições", href: "/terms-and-conditions/" },
    { label: "Privacidade e cookies", href: "/privacy-cookies/" },
    { label: "Parceiros", href: "/featured-partners/" },
  ],
} as const;

export type PropertyType = "apartment" | "house" | "villa";


// Both language sites use the same approved property identities and order.
export const propertyDisplayOrder = catalogue.map((property) => property.pt);
// Homes shown on the homepage, in this order. Every published rental stays listed on /properties/.
// Homes whose bookings are kept in our own Google Calendar. Other owners keep their own dates, so those pages take enquiries only.
export const calendarPropertySlugs = new Set(["villa-branca", "dream-village-401-h"]);
export const homepageFeaturedSlugs = ["villa-branca", "beach-sun-cumbuco", "casa-chick", "breezes-cumbuco", "casa-maria-flor-cumbuco", "casa-jardim-das-palmeiras"];
export const publishedPropertySlugs = new Set(propertyDisplayOrder);
export const comparePropertyEntries = (a: any, b: any) => {
  const aSlug = a.data?.slug ?? a.slug;
  const bSlug = b.data?.slug ?? b.slug;
  return propertyDisplayOrder.indexOf(aSlug) - propertyDisplayOrder.indexOf(bSlug);
};
export const brazilianPropertySlugs = publishedPropertySlugs;
