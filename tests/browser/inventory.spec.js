import {test,expect} from '@playwright/test';
test('public rental feed and contextual purchase links match published pages',async({page,request})=>{
  await page.goto('/properties/');
  const pt=await page.locator('html').getAttribute('lang')==='pt-BR';
  const origin=pt?'https://www.cumbuco.net.br':'https://www.cumbuco.net';
  const response=await request.get('/rental-inventory.json');
  expect(response.status()).toBe(200);
  const feed=await response.json();
  expect(feed.source).toBe(origin);
  expect(feed.properties.length).toBeGreaterThan(0);
  expect(feed.properties.map(p=>p.url.replace(origin,''))).toEqual(await page.locator('.card h3 a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))));
  expect(new Set(feed.properties.map(p=>p.id)).size).toBe(feed.properties.length);
  expect(JSON.stringify(feed)).not.toContain('reservedDates');
  await expect(page.locator('.purchase-links a')).toHaveAttribute('href',pt?'https://fortalezaimoveis.com.br/imoveis/cumbuco/':'https://www.fortalezarealestate.com.br/properties-for-sale/');
  await expect(page.locator('.purchase-links')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
