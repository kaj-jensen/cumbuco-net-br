import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {delimiter,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {releaseContext,previewURL} from '../scripts/release-policy.mjs';
const sha='a'.repeat(40);
const env={GITHUB_REPOSITORY:'kaj-jensen/cumbuco-net-br',GITHUB_EVENT_NAME:'push',GITHUB_REF:'refs/heads/codex/initial-build',RELEASE_SHA:sha,GITHUB_ACTOR:'kaj-jensen'};
test('production release policy rejects wrong repository, branch and trigger',()=>{
 assert.equal(releaseContext(env,{}).preview,false);
 for(const change of [{GITHUB_REPOSITORY:'other/site'},{GITHUB_REF:'refs/heads/other'},{GITHUB_EVENT_NAME:'pull_request_target'},{RELEASE_SHA:'main'}]) assert.throws(()=>releaseContext({...env,...change},{}));
});
test('preview policy accepts only the exact open same-repository PR commit',()=>{
 const vars={...env,GITHUB_EVENT_NAME:'pull_request',PR_NUMBER:'28'};
 const event={number:28,pull_request:{state:'open',head:{sha,repo:{full_name:env.GITHUB_REPOSITORY}}}};
 assert.equal(releaseContext(vars,event).number,28);
 assert.throws(()=>releaseContext({...vars,GITHUB_ACTOR:'dependabot[bot]'},event));
 for(const change of [{state:'closed'},{head:{sha:'b'.repeat(40),repo:{full_name:env.GITHUB_REPOSITORY}}},{head:{sha,repo:{full_name:'fork/site'}}}]) assert.throws(()=>releaseContext(vars,{...event,pull_request:{...event.pull_request,...change}}));
});
test('preview verification refuses unrelated or credential-bearing URLs',()=>{
 assert.equal(previewURL('https://pr-28-cumbuco-net-br.kaj-jensen-d29.workers.dev'),'https://pr-28-cumbuco-net-br.kaj-jensen-d29.workers.dev');
 for(const url of ['https://evil.example','http://pr-28-cumbuco-net-br.kaj-jensen-d29.workers.dev','https://user@pr-28-cumbuco-net-br.kaj-jensen-d29.workers.dev','https://pr-28-cumbuco-net-br.kaj-jensen-d29.workers.dev/?x=1']) assert.throws(()=>previewURL(url));
});

// Run the real release script against local Git/Wrangler doubles, without network access.
function deploymentFixture(overrides={},preview=false,failure='') {
 const root=mkdtempSync(join(tmpdir(),'cumbuco-release-test-'));
 const temporary=join(root,'temporary');
 const bin=join(root,'bin');
 mkdirSync(temporary);mkdirSync(bin);mkdirSync(join(root,'node_modules/wrangler/bin'),{recursive:true});
 writeFileSync(join(bin,'git'),`#!/usr/bin/env node\nconsole.log('${sha}');\n`,{mode:0o700});
 writeFileSync(join(root,'release-settings.json'),readFileSync(new URL('../release-settings.json',import.meta.url)));
 const event=preview?{number:43,pull_request:{state:'open',head:{sha,repo:{full_name:env.GITHUB_REPOSITORY}}}}:{};
 writeFileSync(join(root,'event.json'),JSON.stringify(event));
 writeFileSync(join(root,'node_modules/wrangler/bin/wrangler.js'),`
 const fs=require('node:fs'),path=require('node:path');
 const args=process.argv.slice(2),record={args};
 const index=args.indexOf('--secrets-file');
 if(index!==-1){
  record.file=args[index+1];
  record.mode=fs.statSync(record.file).mode&0o777;
  record.directoryMode=fs.statSync(path.dirname(record.file)).mode&0o777;
  record.secrets=JSON.parse(fs.readFileSync(record.file,'utf8'));
 }
 fs.appendFileSync('calls.jsonl',JSON.stringify(record)+'\\n');
 if(process.env.MOCK_FAILURE===args[1])process.exit(1);
 if(args[0]==='preview')console.log(JSON.stringify({preview:{urls:['https://pr-43-cumbuco-net-br.kaj-jensen-d29.workers.dev']},deployment:{id:'11111111-1111-4111-8111-111111111111'}}));
 else if(args[1]==='upload')console.log(process.env.MOCK_FAILURE==='version'?'Missing version':'Worker Version ID: 11111111-1111-4111-8111-111111111111');
 `);
 const variables={...process.env,...env,CLOUDFLARE_API_TOKEN:'test-only',
  EMAIL_FORWARD_TO:'first@example.invalid,second@example.invalid',
  GITHUB_EVENT_PATH:join(root,'event.json'),GITHUB_OUTPUT:join(root,'output'),GITHUB_STEP_SUMMARY:join(root,'summary'),
  PATH:bin+delimiter+process.env.PATH,TMPDIR:temporary,TMP:temporary,TEMP:temporary,MOCK_FAILURE:failure,
  ...(preview?{GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/43/merge',PR_NUMBER:'43'}:{}),...overrides};
 if(variables.EMAIL_FORWARD_TO===undefined)delete variables.EMAIL_FORWARD_TO;
 const result=spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/deploy-verified.mjs',import.meta.url))],{cwd:root,env:variables,encoding:'utf8'});
 const calls=existsSync(join(root,'calls.jsonl'))?readFileSync(join(root,'calls.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line)):[];
 return {root,temporary,result,calls,cleanup(){rmSync(root,{recursive:true,force:true});}};
}

test('production deployment rejects missing or malformed recipients before invoking Wrangler',()=>{
 for(const value of [undefined,'','  ','invalid','first@example.invalid,','first@example.invalid,invalid','first@example.invalid\nsecond@example.invalid','first@-example.invalid','first..last@example.invalid']){
  const fixture=deploymentFixture({EMAIL_FORWARD_TO:value});
  try{
   assert.notEqual(fixture.result.status,0);
   assert.match(fixture.result.stderr,/EMAIL_FORWARD_TO/);
   assert.deepEqual(fixture.calls,[]);
  }finally{fixture.cleanup();}
 }
});

test('production upload receives a private normalized secrets file and then deploys that exact version',()=>{
 const fixture=deploymentFixture({EMAIL_FORWARD_TO:' first+tag@example.invalid , second@example.invalid '});
 try{
  assert.equal(fixture.result.status,0,fixture.result.stderr);
  assert.deepEqual(fixture.calls.map(call=>call.args.slice(0,2)),[['versions','upload'],['versions','deploy']]);
  const upload=fixture.calls[0];
  assert.equal(upload.mode,0o600);assert.equal(upload.directoryMode,0o700);
  assert.equal(dirname(dirname(upload.file)),fixture.temporary);
  assert.deepEqual(upload.secrets,{EMAIL_FORWARD_TO:'first+tag@example.invalid,second@example.invalid'});
  assert.equal(existsSync(upload.file),false);assert.equal(existsSync(dirname(upload.file)),false);
  assert.equal(fixture.calls[1].args[2],'11111111-1111-4111-8111-111111111111@100%');
  assert.equal(fixture.calls[1].args.includes('--secrets-file'),false);
  assert.equal(fixture.result.stdout.includes('first+tag@example.invalid'),false);
 }finally{fixture.cleanup();}
});

test('temporary production secrets are removed on upload, version-parsing and deployment failures',()=>{
 for(const failure of ['upload','version','deploy']){
  const fixture=deploymentFixture({},false,failure);
  try{
   assert.notEqual(fixture.result.status,0);
   const upload=fixture.calls[0];assert.ok(upload.file);
   assert.equal(existsSync(upload.file),false);assert.equal(existsSync(dirname(upload.file)),false);
   assert.equal(existsSync(join(fixture.root,'deployment-result.json')),false);
   assert.equal(fixture.calls.length,failure==='deploy'?2:1);
  }finally{fixture.cleanup();}
 }
});

test('preview deployment ignores production recipients and never uploads a secrets file',()=>{
 const fixture=deploymentFixture({EMAIL_FORWARD_TO:'not an email'},true);
 try{
  assert.equal(fixture.result.status,0,fixture.result.stderr);
  assert.equal(fixture.calls.length,1);assert.equal(fixture.calls[0].args[0],'preview');
  assert.equal(fixture.calls[0].args.includes('--secrets-file'),false);
  assert.equal(fixture.calls[0].secrets,undefined);
 }finally{fixture.cleanup();}
});
