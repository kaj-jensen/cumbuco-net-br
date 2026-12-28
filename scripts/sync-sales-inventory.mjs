import { mkdir, rm, writeFile } from "node:fs/promises";
import { fetchSalesInventory, readLimited } from "../src/lib/sales-feed.mjs";

const dir = new URL("../public/sales-cards/", import.meta.url);
const data = new URL("../.sales-cache/", import.meta.url);
await rm(dir, {recursive:true,force:true});
await mkdir(dir, {recursive:true});
await mkdir(data, {recursive:true});
const feed = await fetchSalesInventory();
if (feed.available && feed.properties.length) {
  // No new browser origins or CSP exceptions: cards are optimized and served locally.
  const {default:sharp} = await import("sharp");
  const download = async card => {
    try {
      const response = await fetch(card.image.url, {signal:AbortSignal.timeout(8000), redirect:"error",headers:{accept:"image/webp"}});
      if (!response.headers.get("content-type")?.includes("image/webp")) throw Error("Unexpected card media");
      const bytes = await readLimited(response, 2000000);
      const result = await sharp(bytes,{limitInputPixels:25000000}).resize(720,480,{fit:"cover",position:"centre",withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});
      await writeFile(new URL(card.id+".webp",dir),result.data);
      return {...card, localImage:{src:"/sales-cards/"+card.id+".webp",alt:card.image.alt,width:result.info.width,height:result.info.height}};
    } catch { return {...card,localImage:null}; }
  };
  const cards = [];
  for(let i=0;i<feed.properties.length;i+=4) cards.push(...await Promise.all(feed.properties.slice(i,i+4).map(download)));
  feed.properties = cards;
}
await writeFile(new URL("inventory.json", data), JSON.stringify(feed,null,2)+"\n");
console.log(feed.available ? `Cumbuco sales: ${feed.properties.length} current public cards, ${feed.properties.filter(p=>p.localImage).length} local images.` : "Cumbuco sales feed unavailable: show live agency links, never stale cards.");
