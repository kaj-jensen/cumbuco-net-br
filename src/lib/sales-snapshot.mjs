import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SALES_ORIGIN, validateSalesFeed } from "./sales-feed.mjs";

// Only read the build-time snapshot, never request a remote URL at render/visitor time.
export function readSalesSnapshot(now = Date.now()) {
  try {
    const snapshot = JSON.parse(readFileSync(resolve(process.cwd(),".sales-cache/inventory.json"),"utf8"));
    const checked = Date.parse(snapshot.checkedAt);
    if (!snapshot.available || !Number.isFinite(checked) || checked > now + 300000 || now-checked > 36*3600000) throw Error("Sales snapshot is unavailable");
    const validated = validateSalesFeed({...snapshot,locale:"pt"},now);
    const originals = new Map(snapshot.properties.map(p=>[p.id,p]));
    return {...validated,available:true,checkedAt:snapshot.checkedAt,properties:validated.properties.map(p=>{
      const i=originals.get(p.id)?.localImage;
      const localImage=i?.src==="/sales-cards/"+p.id+".webp" && Number.isInteger(i.width) && i.width>0 && i.width<=720 && Number.isInteger(i.height) && i.height>0 && i.height<=540 ? {src:i.src,width:i.width,height:i.height,alt:p.image.alt} : null;
      return {...p,localImage};
    })};
  } catch { return {available:false,source:SALES_ORIGIN,properties:[]}; }
}
