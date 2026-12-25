import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFile, readlink, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { publish, readCurrentRelease, rollback } from '../scripts/releases.mjs';
import { priceFingerprint, priceNeedsRelease } from '../scripts/prices.mjs';
import { serve } from '../scripts/serve.mjs';
import { createStory, textProvider, proposeTopics } from '../scripts/editor.mjs';

test('unverified candidate never replaces a release and rollback is site-specific', async ()=>{
  const root=await mkdtemp(resolve(tmpdir(),'eva-releases-'));
  try{
    const render=async(_,candidate)=>writeFile(resolve(candidate,'index.html'),'Example');
    const verify=async()=>{};
    const deploy=(site,fingerprint,revisionCheck=verify)=>publish({site,root,fingerprint,render,verify:revisionCheck});
    const tool='t2do.cc',selection='lonemade.com';
    const current=site=>readlink(resolve(root,site,'current'));
    const initial=await deploy(tool,'first');
    await deploy(selection,'first');
    const stable=await current(selection);
    assert.equal((await deploy(tool,'first')).changed,false);
    const latest=await deploy(tool,'second');
    await assert.rejects(deploy(tool,'third',async()=>{throw Error('missing translation')}));
    assert.equal(await current(tool),'versions/'+latest.version);
    assert.equal(await rollback(root,tool),initial.version);
    assert.equal(await current(tool),'versions/'+initial.version);
    assert.equal(await current(selection),stable);
  }finally{await rm(root,{recursive:true,force:true});}
});

test('price checks ignore timestamps and alternate Seedance routes, and track the active release',async()=>{
  const catalog=JSON.parse(await readFile(new URL('../data/seed.json',import.meta.url),'utf8'));
  const revision=next=>({fingerprint:priceFingerprint(next),checkedAt:next.checkedAt});
  const next=structuredClone(catalog);
  next.checkedAt=new Date(Date.parse(catalog.checkedAt)+300000).toISOString();
  for(const model of next.models) model.checkedAt=next.checkedAt;
  const alternative=next.models.find(m=>m.id==='seedance-2-5-second-line-v');
  alternative.rule.tiers[0].rate*=2;
  assert.equal(priceNeedsRelease(revision(catalog),revision(next)),false);
  assert.equal(priceNeedsRelease(null,revision(next)),true);
  const refreshed={...revision(next),checkedAt:new Date(Date.parse(catalog.checkedAt)+86400000).toISOString()};
  assert.equal(priceNeedsRelease(revision(catalog),refreshed),true);
  next.models.find(m=>m.id==='seedance-2-5-second-line-l').rule.tiers[0].rate*=2;
  const before=revision(catalog), after=revision(next);
  assert.equal(priceNeedsRelease(before,after),true);

  const root=await mkdtemp(resolve(tmpdir(),'eva-prices-'));
  const site='t2do.cc';
  const publishPrices=(prices,verify)=>publish({root,site,fingerprint:prices.fingerprint,prices,render:async()=>{},verify});
  try{
    await publishPrices(before,async()=>{});
    await assert.rejects(publishPrices(after,async()=>{throw Error('broken candidate');}));
    assert.equal(priceNeedsRelease((await readCurrentRelease(root,site)).prices,after),true);
    await publishPrices(after,async()=>{});
    assert.equal(priceNeedsRelease((await readCurrentRelease(root,site)).prices,after),false);
    await rollback(root,site);
    assert.equal(priceNeedsRelease((await readCurrentRelease(root,site)).prices,after),true);
  }finally{await rm(root,{recursive:true,force:true});}
});

test('configured text interface writes only verified full-locale output',async()=>{
  const sample={id:'test-model',kind:'image',sizes:['1K'],direct:true};
  const [candidate]=proposeTopics({models:[sample]},null,[]);
  const chinese={title:'准备商品图的参考素材',summary:'按项目分开保存参考图与输出图，让接入流程容易维护并核对。',paragraphs:['为输入素材命名，并把原始参考图与生成结果保存到不同目录。','核对线路文档中的输入规格后再安排批量提交，将响应记录保存在项目中。']};
  let phase=0;
  const outcome=await createStory({site:'lonemade.cn',candidate,request:async()=>[{angle:'task'},{'zh-cn':chinese},{approved:true}][phase++]});
  assert.equal(outcome.slug,'insights/test-model');
  assert.equal(outcome.translations['zh-cn'].title,chinese.title);
  phase=0;
  await assert.rejects(createStory({site:'t2do.cc',candidate,request:async()=>[{angle:'task'},{'zh-cn':chinese},{approved:true}][phase++]}),/guard checks/);
  assert.equal(textProvider({}),null);
});

test('provider uses only the configured completion endpoint',async()=>{
  let received;
  const stub=createServer(async(req,res)=>{
    let body='';
    for await(const part of req) body+=part;
    received={path:req.url,auth:req.headers.authorization,body:JSON.parse(body)};
    res.writeHead(200,{'Content-Type':'application/json'});
    res.end(JSON.stringify({choices:[{message:{content:'{"approved":true}'}}]}));
  });
  stub.listen(0,'127.0.0.1');
  await once(stub,'listening');
  try{
    const request=textProvider({AI_ENABLED:'1',AI_API_KEY:'local-test',AI_MODEL:'text-test',AI_BASE_URL:'http://127.0.0.1:'+stub.address().port+'/v1'});
    assert.deepEqual(await request([{role:'user',content:'Check test'}],64),{approved:true});
    assert.equal(received.path,'/v1/chat/completions');
    assert.equal(received.auth,'Bearer local-test');
    assert.equal(received.body.max_tokens,64);
  }finally{stub.close();}
});

test('HTTP serves canonical routes, real 404, and click collection',async()=>{
  const root=await mkdtemp(resolve(tmpdir(),'eva-http-'));
  await mkdir(resolve(root,'en'));
  await mkdir(resolve(root,'datasets'));
  for(const [path,text] of [['en/index.html','English'],['404.html','Not found'],['sitemap.xml','<xml/>'],['datasets/pricing.json','{}']]) await writeFile(resolve(root,path),text);
  const server=await serve({domain:'t2do.cc',port:0,root,events:resolve(root,'events.sqlite')});
  try{
    const url='http://127.0.0.1:'+server.address().port;
    assert.equal((await fetch(url,{redirect:'manual'})).headers.get('location'),'/en/');
    const home=await fetch(url+'/en/');
    assert.equal(home.headers.get('strict-transport-security'),'max-age=31536000; includeSubDomains');
    assert.equal(home.headers.get('x-frame-options'),'SAMEORIGIN');
    assert.equal(home.headers.get('permissions-policy'),'camera=(), microphone=(), geolocation=()');
    const csp=home.headers.get('content-security-policy')||'';
    assert(csp.includes("default-src 'self'"));
    assert(csp.includes("object-src 'none'"));
    assert(csp.includes("frame-ancestors 'self'"));
    assert.equal(await home.text(),'English');
    assert.equal((await fetch(url+'/does-not-exist/')).status,404);
    assert.equal((await fetch(url+'/healthz')).status,200);
    assert.equal((await fetch(url+'/datasets/pricing.json')).headers.get('cache-control'),'no-cache');
    const result=await fetch(url+'/_events/click',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:'home',lang:'en',session:'11ecddf2-c4df-4dc3-997a-ffa44f510e33',slot:'quote'})});
    assert.equal(result.status,204);
  }finally{await new Promise(ok=>server.close(ok)); await rm(root,{recursive:true,force:true});}
});
