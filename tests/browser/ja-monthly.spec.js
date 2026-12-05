import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const catalogue=JSON.parse(readFileSync('src/config/property-catalogue.json'));
const entries=catalogue.filter(x=>x.id.startsWith('ja-'));
test('JA rentals show monthly terms, own enquiry routing, canonical and translated links',async({page,request})=>{
 test.setTimeout(90000);
 await page.route('https://challenges.cloudflare.com/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
 await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.abort());
 const sitemap=await (await request.get('/sitemap.xml')).text();
 for(const item of entries){
  await page.goto(`/properties/${item.id}/`);
  const pt=await page.locator('html').getAttribute('lang')==='pt-BR';
  const origin=pt?'https://www.cumbuco.net.br':'https://www.cumbuco.net';
  await expect(page.locator('.property-head .eyebrow')).toContainText(pt?'mensal':'monthly');
  await expect(page.locator('.monthly-terms')).toContainText(pt?'mês':'month');
  await expect(page.locator('.partner-agent')).toContainText('JA');
  await expect(page.locator('.partner-agent')).toContainText(item.identifier);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`${origin}/properties/${item.id}/`);
  await expect(page.locator('.language-switch')).toHaveAttribute('href',`${pt?'https://www.cumbuco.net':'https://www.cumbuco.net.br'}/properties/${item.id}/`);
  expect(sitemap).toContain(`/properties/${item.id}/`);
  await expect(page.locator('[data-availability-calendar]')).toHaveCount(0);
  await expect(page.locator('a[href="#availability"]')).toHaveCount(0);
  await expect(page.locator('input[name=property]')).toHaveValue(new RegExp(item.identifier));
  await expect(page.locator('input[name=arrival]').locator('..')).toContainText(pt?'início':'move-in');
  const images=page.locator('.gallery img');for(const img of await images.all()){await expect.poll(()=>img.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(await page.locator('body').innerText()).not.toMatch(/Jeanderson|98568.?2519|17222/);
  const structured=await page.locator('script[type="application/ld+json"]').allTextContents();
  if(pt)await expect(page.locator('.mobile-property-actions a').first()).toHaveAttribute('href','#enquire');
  if(item.identifier==='P001-004'){
   const start=new Date();start.setDate(start.getDate()+10);const end=new Date(start);end.setMonth(end.getMonth()+2);
   const iso=d=>d.toISOString().slice(0,10);
   await page.locator('input[name=arrival]').fill(iso(start));await page.locator('input[name=departure]').fill(iso(end));
   await page.locator('input[name=guests]').fill('2');await page.locator('input[name=name]').fill('Browser QA');await page.locator('input[name=consent]').check();
   await page.evaluate(()=>{window.open=url=>{window.__qaWhatsAppUrl=url;return null;};});
   await page.locator('[data-whatsapp-submit]').click();
   const url=await page.evaluate(()=>window.__qaWhatsAppUrl);expect(url).toMatch(/^https:\/\/wa.me\/5585988139402\?/);
   const message=new URL(url).searchParams.get('text');expect(message).toContain(item.identifier);expect(message).toContain(pt?'Moradores':'Residents');
  }
  await page.screenshot({path:test.info().outputPath(item.identifier+'.png'),fullPage:true});
  expect(structured.join('')).toContain('RealEstateListing');expect(structured.join('')).not.toContain('VacationRental');
 }
 await page.goto('/properties/');await expect(page.locator('.card[data-rental-purpose=long-term]')).toHaveCount(3);
});
