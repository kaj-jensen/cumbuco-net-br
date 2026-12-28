import {test,expect} from '@playwright/test';
test('public rental feed and contextual purchase links match published pages',async({page,request})=>{
  test.setTimeout(90000);
  await page.goto('/properties/');
  const pt=await page.locator('html').getAttribute('lang')==='pt-BR';
  const origin=pt?'https://www.cumbuco.net.br':'https://www.cumbuco.net';
  const response=await request.get('/rental-inventory.json');
  expect(response.status()).toBe(200);
  const feed=await response.json();
  expect(feed.source).toBe(origin);
  expect(feed.properties.length).toBeGreaterThan(0);
  expect(feed.properties.map(p=>p.url.replace(origin,''))).toEqual(await page.locator('.card[data-rental-purpose=holiday] h3 a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))));
  expect(new Set(feed.properties.map(p=>p.id)).size).toBe(feed.properties.length);
  const label=pt?'Aluguel por temporada':'Holiday rental';
  await expect(page.locator('.card[data-rental-purpose=holiday] .rental-label')).toHaveCount(feed.properties.length);
  for(const property of feed.properties){
    await page.goto(property.url.replace(origin,''));
    await expect(page.locator('.property-head .eyebrow')).toContainText(label);
    const eyebrow=await page.locator('.property-head .eyebrow').boundingBox(),heading=await page.locator('h1').boundingBox();
    expect(eyebrow.y).toBeLessThan(heading.y);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.goto('/properties/');
  expect(JSON.stringify(feed)).not.toContain('reservedDates');
  if(pt){
    await expect(page.locator('.purchase-links a[href="/imoveis-a-venda/"]')).toBeVisible();
    await expect(page.locator('.purchase-links a[href="/morar-no-cumbuco/"]')).toBeVisible();
    await page.locator('.purchase-links a[href="/imoveis-a-venda/"]').click();
    await expect(page).toHaveURL(/\/imoveis-a-venda\/$/);
    await expect(page.locator('.source-note a')).toHaveAttribute('href','https://fortalezaimoveis.com.br/imoveis/cumbuco/');
    await page.goto('/properties/');
  } else {
    await expect(page.locator('.purchase-links a')).toHaveAttribute('href','https://www.fortalezarealestate.com.br/properties-for-sale/');
  }
  await expect(page.locator('.purchase-links')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
