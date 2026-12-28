import test from "node:test";
import assert from "node:assert/strict";
import {validateSalesFeed,fetchSalesInventory,salesGroups,SALES_ORIGIN,SALES_FEED,readLimited} from "../src/lib/sales-feed.mjs";
const now=Date.parse("2026-12-27T12:00:00Z");
const card=(id, type="house",transaction="sale")=>({id,type,transaction,title:"Imóvel no Cumbuco",summary:"Descrição pública para o cartão.",location:"Cumbuco",areaLabel:"Cumbuco, Caucaia",url:SALES_ORIGIN+"/imoveis/"+id+"/",price:"Preço sob consulta",area:"95",bedrooms:"3",image:{url:SALES_ORIGIN+"/images/properties/"+id+"/hero-720.webp",alt:"Foto de imóvel"},privateField:"never exported"});
const feed=(properties=[card("test-house")])=>({version:1,locale:"pt",source:SALES_ORIGIN,generatedAt:new Date(now).toISOString(),properties});
test("public summary, facts and links pass; unknown fields are not exported",()=>{
 const result=validateSalesFeed(feed(),now);assert.equal(result.properties[0].summary,"Descrição pública para o cartão.");assert.equal(result.properties[0].price,"Preço sob consulta");assert.equal(result.properties[0].privateField,undefined);
});
test("rejects invalid provenance, URLs, categories, IDs, duplicates, dates and text",()=>{
 const original=card("test-house");
 const bad=[
  {...feed(),source:"https://other.example"}, {...feed(),locale:"en"}, {...feed(),generatedAt:"invalid"},
  {...feed(),generatedAt:"2099-01-01"}, feed([original,original]),
  ...[{url:"https://other.example/imoveis/test-house/"},{url:SALES_ORIGIN+"/imoveis/test-house/?a=1"},{url:SALES_ORIGIN+"/contato/"},{id:undefined},{id:"../bad"},{location:"Fortaleza"},{type:"unknown"},{transaction:"rental"},{summary:"<script>"},{image:{url:SALES_ORIGIN+"/images/properties/other/hero.webp",alt:"Photo"}}].map(p=>feed([{...original,...p}]))
 ];
 for(const value of bad)assert.throws(()=>validateSalesFeed(value,now));
});
test("sales groups separate houses, apartments, developments and other",()=>{
 const source=[card("a"),card("b","villa"),card("c","apartment"),card("d","apartment","development"),card("e","land")];
 const g=salesGroups(validateSalesFeed(feed(source),now).properties);
 assert.deepEqual(g.houses.map(c=>c.id),["a","b"]);assert.deepEqual(g.apartments.map(c=>c.id),["c"]);assert.deepEqual(g.developments.map(c=>c.id),["d"]);assert.deepEqual(g.other.map(c=>c.id),["e"]);
});
test("checks exact origin with no redirects, supports legitimately empty feed",async()=>{
 const result=await fetchSalesInventory(async(url,options)=>{assert.equal(url,SALES_FEED);assert.equal(options.redirect,"error");return new Response(JSON.stringify(feed([])),{headers:{"content-type":"application/json"}});},now);
 assert.equal(result.available,true);assert.deepEqual(result.properties,[]);
});
test("network, invalid JSON, wrong media and server errors do not preserve stale listings",async()=>{
 for(const request of [async()=>{throw Error("offline")},async()=>new Response("bad",{headers:{"content-type":"application/json"}}),async()=>new Response(JSON.stringify(feed()),{headers:{"content-type":"text/html"}}),async()=>new Response("",{status:503})]){
  const result=await fetchSalesInventory(request,now);assert.equal(result.available,false);assert.deepEqual(result.properties,[]);
 }
});
test("bounded response reads reject declared and streamed oversize bodies",async()=>{
 await assert.rejects(readLimited(new Response("abcdef",{headers:{"content-length":"6"}}),5));
 await assert.rejects(readLimited(new Response("abcdef"),5));
 assert.equal((await readLimited(new Response("abc"),5)).toString(),"abc");
});
