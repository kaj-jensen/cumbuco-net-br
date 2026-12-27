import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const settings=JSON.parse(readFileSync('release-settings.json'));
test.beforeEach(async({page})=>{await page.route('https://challenges.cloudflare.com/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));await page.route('**/api/**',r=>{if(r.request().method()!=='GET')return r.fulfill({status:503,contentType:'application/json',body:'{"error":"Browser check: delivery disabled"}'});return r.continue();});});
test('pages render and navigation works',async({page})=>{
 test.skip(settings.private,'Private workspace is tested through its authentication boundary');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const route of settings.paths){const response=await page.goto(route);expect(response.status(),route).toBe(200);await expect(page.locator('h1').first()).toBeVisible();const csp=response.headers()['content-security-policy'];expect(csp,'Production security policy must be present').toBeTruthy();expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);await expect(page.locator('body')).not.toHaveText(/^\s*$/);}
 const home=page.locator('a[href="/"]').first();if(await home.isVisible()){await home.click();await expect(page.locator('h1').first()).toBeVisible();}
 expect(errors).toEqual([]);await page.screenshot({path:test.info().outputPath('site.png'),fullPage:true});
});
test('forms reject incomplete input without sending enquiries',async({page})=>{
 test.skip(settings.private,'No public forms');
 for(const route of settings.paths){await page.goto(route);for(const input of await page.locator('form input[required]:not([type=hidden]):not([type=checkbox]):not([type=number]), form textarea[required]').all()){if(await input.isVisible() && await input.evaluate(e=>e.willValidate)){await input.fill('');expect(await input.evaluate(e=>e.checkValidity())).toBe(false);}}}
});
test('private workspace rejects anonymous and forged identities',async({page,request,baseURL})=>{
 test.skip(!settings.private,'Public website');
 const r=await request.get('/',{headers:{'Cf-Access-Jwt-Assertion':'invalid','Cf-Access-Authenticated-User-Email':'test@example.invalid'},maxRedirects:0});
 expect([302,303,403]).toContain(r.status());if(r.status()===403)expect(await r.text()).toContain('Sign in through Cloudflare Access');else expect(new URL(r.headers().location,baseURL).hostname).toMatch(/\.cloudflareaccess\.com$/);
 await page.goto('/');await expect(page.locator('body')).toContainText(/Sign in|email|Access/i);await page.screenshot({path:test.info().outputPath('access-boundary.png')});
});


test('villa categories include former houses and keep apartment navigation',async({page,request})=>{
 await page.goto('/');
 await expect(page.locator('.type-grid a')).toHaveCount(2);
 await expect(page.locator('.type-grid')).toContainText('Villas');
 await expect(page.locator('.type-grid')).toContainText('Apartamentos');
 await expect(page.locator('a[href="/listings/house/"]')).toHaveCount(0);
 await page.goto('/listings/villa/');
 await expect(page.locator('h1')).toHaveText('Villas em Cumbuco.');
 await expect(page.getByRole('heading',{name:'Dunas Village Cumbuco',exact:true})).toBeVisible();
 await expect(page.locator('.card .type')).toHaveText(['Villa', 'Villa', 'Villa', 'Villa', 'Villa', 'Villa']);
 const redirected=await request.get('/listings/house/',{maxRedirects:0});
 expect(redirected.status()).toBe(301);
 expect(redirected.headers().location).toContain('/listings/villa/');
 await page.goto('/listings/apartment/');
 await expect(page.locator('h1')).toContainText('Apartamentos');
});


test('shared catalogue and language switch cover every published property',async({page})=>{
 test.setTimeout(120000);
 const {readFileSync}=await import('node:fs');
 const catalogue=JSON.parse(readFileSync('src/config/property-catalogue.json','utf8'));
 const otherLanguage='en';
 await page.goto('/');
 await expect(page.locator('.property-grid .card h3 a')).toHaveCount(Math.min(6, catalogue.length));
 await expect(page.locator('.view-all a')).toHaveText(`Ver todos os ${catalogue.length} imóveis`);
 await expect(page.locator('.featured-label, .card--featured')).toHaveCount(0);
 await expect(page.locator('.language-switch')).toBeVisible();
 await expect(page.locator('.language-switch')).toHaveText('EN');
 await page.goto('/properties/');
 const links=await page.locator('.property-grid .card h3 a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
 expect(links).toEqual(catalogue.map(item=>`/properties/${item.pt}/`));
 await page.goto('/contact-cumbuco-rentals/');
 await expect(page.locator('select[name=propertyChoice] option[value]:not([value=""])')).toHaveCount(catalogue.length);
 for(const item of catalogue){
  const response=await page.goto(`/properties/${item.pt}/`);expect(response.status()).toBe(200);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.language-switch')).toBeVisible();
  await expect(page.locator('.language-switch')).toHaveAttribute('href',`https://www.cumbuco.net/properties/${item[otherLanguage]}/`);
  await expect(page.locator('link[rel=alternate][hreflang="en"]')).toHaveAttribute('href',`https://www.cumbuco.net/properties/${item[otherLanguage]}/`);
  const hero=page.locator('.gallery img').first();
  await expect.poll(()=>hero.evaluate(img=>img.complete && img.naturalWidth>0)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1)).toBe(true);
 }
});


test('every sitemap page renders without script errors or mobile overflow', async ({page,request}) => {
 test.setTimeout(180000);
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);
 const urls=[...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 for(const path of urls){
  const response=await page.goto(path);expect(response.status(),path).toBe(200);
  await expect(page.locator('h1'),path).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('lang','pt-BR');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' horizontal overflow').toBe(true);
  for(const block of await page.locator('script[type="application/ld+json"]').all()){const text=await block.textContent();expect(()=>JSON.parse(text)).not.toThrow();}
 }
 expect(errors).toEqual([]);
});


test('enquiry security loads near the form without delaying property photos', async ({page}) => {
 const requests=[];page.on('request',r=>{if(r.url()==='https://challenges.cloudflare.com/turnstile/v0/api.js')requests.push(r.url());});
 await page.goto('/properties/villa-branca/');
 await expect(page.locator('.gallery img').first()).toBeVisible();
 expect(requests).toHaveLength(0);
 await page.locator('[data-enquiry-form]').scrollIntoViewIfNeeded();
 await expect.poll(()=>requests.length).toBe(1);
 await page.locator('input[name=arrival]').focus();
 expect(requests).toHaveLength(1);
});


test('paged calendar and sticky enquiry bar', async ({page,isMobile}) => {
 await page.goto('/properties/villa-branca/');
 await expect(page.locator('[data-calendar-months] .month')).toHaveCount(isMobile?1:2);
 const bar=page.locator('[data-sticky-enquiry]');
 await page.evaluate(()=>scrollTo(0,0));
 await expect(bar).not.toHaveClass(/is-visible/);
 await page.locator('.property-videos').evaluate(e=>e.scrollIntoView());
 await expect(bar).toHaveClass(/is-visible/);
 await expect(bar.getByRole('link',{name:/WhatsApp/})).toHaveAttribute('href',/wa\.me\/5585988139402/);
 await expect(bar.locator('.sticky-enquiry__primary')).toHaveText('Ver datas e consultar');
 await page.locator('#enquire').scrollIntoViewIfNeeded();
 await expect(bar).not.toHaveClass(/is-visible/);
});

const stay=()=>{const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA');};return {arrival:day(40),departure:day(45)};};

test('home search filters rentals and carries dates to the property',async({page})=>{
 await page.route('**/api/availability**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"live":true,"reservedDates":[]}'}));
 const {arrival,departure}=stay();
 await page.goto('/');
 const search=page.locator('[data-stay-search]');
 await search.locator('[name=arrival]').fill(arrival);
 await search.locator('[name=departure]').fill(departure);
 await search.locator('[name=guests]').selectOption('20');
 await search.getByRole('button',{name:'Ver imóveis'}).click();
 await expect(page).toHaveURL(/\/properties\/\?/);
 const visible=page.locator('[data-rental-results] .card:visible');
 await expect(visible).toHaveCount(1);
 await expect(page.locator('[data-result-count]')).toContainText('1 de ');
 await page.locator('[data-rental-filters] [name=guests]').selectOption('8');
 expect(await visible.count()).toBeGreaterThan(1);
 await page.locator('.card h3 a[href*="/properties/villa-branca/"]').click();
 await expect(page.locator('input[name=arrival]')).toHaveValue(arrival);
 await expect(page.locator('input[name=departure]')).toHaveValue(departure);
 await expect(page.locator('[data-calendar-selection]')).toContainText('5 noites');
 await page.goto('/properties/?guests=20&type=apartment');
 await expect(page.locator('[data-no-results]')).toBeVisible();
 await page.locator('[data-clear-filters]').click();
 await expect(page.locator('[data-rental-results] .card[hidden]')).toHaveCount(0);
});

test('taken dates from the search are not copied into the enquiry',async({page})=>{
 const {arrival,departure}=stay();
 await page.route('**/api/availability**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({live:true,reservedDates:[arrival]})}));
 await page.goto(`/properties/villa-branca/?arrival=${arrival}&departure=${departure}`);
 await expect(page.locator('[data-calendar-selection]')).toContainText('não está livre');
 await expect(page.locator('input[name=arrival]')).toHaveValue('');
});

test('choosing calendar dates fills the enquiry form',async({page})=>{
 await page.route('**/api/availability**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"live":true,"reservedDates":[]}'}));
 await page.goto('/properties/casa-chick/');
 await page.locator('[data-calendar-open]').click();
 await page.locator('[data-calendar-next]').click();
 const days=page.locator('[data-calendar-dialog-months] .month:visible button.day');
 await days.nth(9).click();await days.nth(13).click();
 await expect(page.locator('input[name=arrival]')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
 await expect(page.locator('[data-calendar-selection]')).toContainText('4 noites');
});

test('final cleaning is listed with the extra costs',async({page})=>{
 await page.goto('/properties/villa-branca/');
 await expect(page.locator('.costs')).toContainText('limpeza final');
});

test('WhatsApp is the first enquiry option and email stays optional',async({page})=>{
 await page.goto('/properties/villa-branca/');
 await expect(page.locator('.form-actions button').first()).toContainText('WhatsApp');
 await expect(page.locator('input[name=email]')).not.toHaveAttribute('required','');
});
