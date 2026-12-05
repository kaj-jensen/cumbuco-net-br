import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { isPublishedProperty } from '../src/lib/property-publication.mjs';
const now = new Date('2026-12-05T15:00:00Z');
const valid = { status:'published', publishOn:'2026-12-05', gallery:[{src:'/photo.jpg'}] };
test('publication excludes drafts, withdrawn records, future dates and missing photos',()=>{
 assert.equal(isPublishedProperty(valid,now),true);
 for(const status of ['draft','withdrawn','inactive','archived'])assert.equal(isPublishedProperty({...valid,status},now),false);
 assert.equal(isPublishedProperty({...valid,publishOn:'2026-12-06'},now),false);
 assert.equal(isPublishedProperty({...valid,gallery:[]},now),false);
 assert.equal(isPublishedProperty({...valid,status:undefined,publishOn:undefined},now),true);
});
test('JA monthly properties have real local galleries, neutral references and no invented booking dates',()=>{
 const catalogue=JSON.parse(readFileSync('src/config/property-catalogue.json'));
 const entries=catalogue.filter(x=>x.id.startsWith('ja-'));
 assert.equal(entries.length,3);assert.equal(new Set(entries.map(x=>x.identifier)).size,3);
 const rents={'P001-004':14000,'P001-005':4500,'P001-006':4000};
 for(const entry of entries){const p=JSON.parse(readFileSync(`src/content/properties/${entry.id}.json`));
  assert.equal(isPublishedProperty(p,now),true);assert.equal(p.agentId,'ja');assert.equal(p.reference,entry.identifier);
  assert.equal(p.rentalPurpose,'long-term');assert.equal(p.monthlyRentBrl,rents[p.reference]);assert.deepEqual(p.reservedDates,[]);
  assert.ok(p.gallery.length>=3);assert.ok(!/jeanderson|98568.?2519|17222/i.test(JSON.stringify(p)));
  for(const image of p.gallery){assert.ok(existsSync('public'+image.src));assert.ok(image.alt.length>15);}
 }
});
