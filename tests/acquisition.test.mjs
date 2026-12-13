import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {acquisition,budgetURL} from '../src/lib/acquisition.mjs';
import {recordPrices} from '../scripts/prices.mjs';
import {serve} from '../scripts/serve.mjs';

test('GitHub works without a referrer, arbitrary parameters cannot leak into a budget',()=>{
 assert.deepEqual(acquisition('?utm_source=github&utm_campaign=sundas_page&utm_content=en_retakes',''),{via:'github.com',slot:'en_retakes'});
 assert.deepEqual(acquisition('?utm_source=unknown&utm_content=secret','https://github.com/foo'),{via:'github.com',slot:''});
 const link=budgetURL(new URL('https://t2do.cc/en/?private=abc#secret'),[['videoSequence','8x2,4'],['items','2'],['key','secret']]);
 assert.equal(link,'https://t2do.cc/en/?videoSequence=8x2%2C4&items=2&utm_source=budget_share');
});

test('daily observations follow Shanghai midnight, ignore stale and older data',()=>{
 const db=new DatabaseSync(':memory:');
 const now=Date.parse('2026-12-13T16:30:00Z');
 for(const hour of [15,16,14,10]){
   const checkedAt=new Date(now+(hour-16.5)*3600000).toISOString();
   recordPrices(db,{checkedAt,models:[{id:'test',name:'test',direct:true,rule:{unit:'image',tiers:[{size:'1K',rate:hour}]}}]},now);
 }
 recordPrices(db,{checkedAt:'2020-01-01T00:00:00Z',models:[]},now);
 assert.deepEqual(db.prepare('select data from price_daily order by day').all().map(r=>JSON.parse(r.data).rates[0].cny),[15,16]);
 db.close();
});

test('dashboard separates crawler hits, first-touch source, actions and subsequent conversions',async()=>{
 const root=await mkdtemp(join(tmpdir(),'sundas-test-'));
 const events=join(root,'traffic.sqlite');
 await writeFile(join(root,'sitemap.xml'),'<xml/>');
 const server=await serve({domain:'t2do.cc',port:0,root,events});
 try {
  const url='http://127.0.0.1:'+server.address().port;
  await fetch(url+'/sitemap.xml',{headers:{'user-agent':'Googlebot/2.1'}});
  async function post(event,page,slot='',via=''){
   return (await fetch(url+'/_events/'+event,{method:'POST',body:JSON.stringify({page,slot,via,lang:'en',session:'11ecddf2-c4df-4dc3-997a-ffa44f510e33'})})).status;
  }
  assert.equal(await post('view','home','en_retakes','github.com'),204);
  await post('view','tools','', 't2do.cc');
  assert.equal(await post('action','tools','invalid'),400);
  await post('action','tools','calculate');
  await post('action','tools','calculate');
  await post('click','tools','quote');
  await post('action','tools','copy-code');
  const rows=JSON.parse(execFileSync(process.execPath,['monitor/query.mjs'],{env:{...process.env,EVENT_DB:events}}));
  const stats=(d,s)=>rows.filter(r=>r.dimension===d&&r.label.startsWith(s)).map(r=>[r.views,r.clicks]);
  for(const [d,s] of [['total',''],['source','GitHub'],['github','en_retakes'],['action','calculate']])assert.deepEqual(stats(d,s),[[1,1]]);
  assert.deepEqual(stats('action','copy-code'),[[1,0]]);
  assert.deepEqual(stats('crawler','Googlebot / /sitemap.xml / 200'),[[1,0]]);
 } finally {await new Promise(ok=>server.close(ok));await rm(root,{recursive:true,force:true});}
});
