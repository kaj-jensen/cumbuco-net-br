import {test,expect} from "@playwright/test";
const routes=["/imoveis-a-venda/","/casas-a-venda/","/apartamentos-a-venda/","/lancamentos/","/morar-no-cumbuco/"];
test.beforeEach(async({page})=>{await page.route("**/api/**",r=>r.request().method()==="GET"?r.continue():r.abort());});
test("purchase sections are discoverable, localized and preserve rental-first homepage",async({page,request})=>{
 await page.goto("/");
 await expect(page.locator(".hero a")).toHaveAttribute("href","/properties/");
 await expect(page.locator(".discover-grid a[href='/imoveis-a-venda/']")).toBeVisible();
 const sitemap=await (await request.get("/sitemap.xml")).text();
 for(const path of routes){
  const response=await page.goto(path);expect(response.status()).toBe(200);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href","https://www.cumbuco.net.br"+path);
  await expect(page.locator("link[rel=alternate][hreflang=en]")).toHaveCount(0);
  expect(sitemap).toContain("https://www.cumbuco.net.br"+path);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
});
test("inventory cards link only to original agency property pages and provide safe fallback",async({page})=>{
 for(const path of routes.slice(0,4)){
  await page.goto(path);
  await expect(page.locator(".source-note a")).toHaveAttribute("href","https://fortalezaimoveis.com.br/imoveis/cumbuco/");
  const cards=page.locator(".sale-card");
  if(await page.locator(".sales-empty").count()){
   await expect(cards).toHaveCount(0);
   await expect(page.locator(".sales-empty a")).toHaveAttribute("href","https://fortalezaimoveis.com.br/imoveis/cumbuco/");
  }
  for(const card of await cards.all()){
   const type=await card.getAttribute("data-sale-category"), transaction=await card.getAttribute("data-sale-transaction");
   if(path==="/casas-a-venda/"){expect(["house","villa"]).toContain(type);expect(transaction).toBe("sale");}
   if(path==="/apartamentos-a-venda/"){expect(type).toBe("apartment");expect(transaction).toBe("sale");}
   if(path==="/lancamentos/")expect(transaction).toBe("development");
   await expect(card.locator(".sale-detail")).toHaveAttribute("href",/^https:\/\/fortalezaimoveis\.com\.br\/imoveis\/[a-z0-9-]+\/$/);
   await expect(card.locator(".sale-price")).toBeVisible();
   for(const image of await card.locator("img").all()){
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute("src",/^\/sales-cards\/[a-z0-9-]+\.webp$/);
    await expect.poll(()=>image.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
   }
  }
 }
});
