import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { scriptPolicy } from "./script-policy.js";
test("policy authorizes exact trusted script bytes, not modified inline code",async()=>{
 const code="window.ready = true;";
 const policy=await scriptPolicy(`<script>${code}</script><script src="/app.js"></script>`,"default-src 'self'; script-src 'self'; object-src 'none'");
 assert.ok(policy.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`));
 assert.ok(!policy.includes(createHash('sha256').update(code+'alert(1)').digest('base64')));
 assert.ok(!policy.includes("unsafe-inline"));
 assert.ok(policy.endsWith("; object-src 'none'"));
});


test('deployed policy permits the configured Cloudflare beacon without broad inline execution', async () => {
 const { default: worker } = await import('./index.js');
 const response = await worker.fetch(new Request('https://www.cumbuco.net.br/'), {ASSETS:{fetch:async()=>new Response('<!doctype html><title>Site</title>', {headers:{'content-type':'text/html'}})}}, {waitUntil(){}});
 const csp=response.headers.get('content-security-policy');
 assert.match(csp,/script-src[^;]*https:\/\/static\.cloudflareinsights\.com/);
 assert.match(csp,/connect-src[^;]*https:\/\/cloudflareinsights\.com/);
 assert.doesNotMatch(csp,/script-src[^;]*'unsafe-inline'/);
});
