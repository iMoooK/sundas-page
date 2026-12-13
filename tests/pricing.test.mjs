import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { estimate, estimateFresh, estimateSequence, quoteRules, MAX_AGE_MS } from '../src/lib/pricing.mjs';
import { normalize } from '../scripts/sync.mjs';
import { trackedLink } from '../src/lib/catalog.mjs';

const catalog = JSON.parse(await readFile(new URL('../data/seed.json',import.meta.url),'utf8'));
const model=id=>catalog.models.find(m=>m.id===id);
const lineV=model('seedance-2-5-second-line-v');
const video={count:1,size:'1080p',seconds:5};
const day=new Date(lineV.checkedAt).getTime();

test('Seedance 1080p reference takes the reference rate without adding its seconds',()=>{
  assert.equal(estimateFresh(lineV,video,day),3.95);
  assert.equal(estimateFresh(lineV,{...video,referenceSeconds:4},day),6.45);
  const lineJ=model('seedance-2-5-second-line-j');
  assert.equal(estimate(lineJ.rule,{...video,referenceSeconds:4}),12.6);
  assert.equal(estimate(lineV.rule,{...video,count:20,size:'720p'}),33);
});
test('compares fixed request and duration rates only on supported resolutions',()=>{
  const lineA=model('seedance-2-5-request-line-a').rule;
  assert.equal(estimate(lineA,video),null);
  assert.equal(estimate(lineA,{...video,seconds:6,size:'720p',count:20}),104);
});
test('image output tiers use dimensions and availability',()=>{
  const image=model('gpt-image-2.6').rule;
  assert.equal(estimate(image,{count:100,size:'≤1536 px'}),3);
  assert.equal(estimate(image,{count:100,size:'1537–2048 px'}),3.3);
  assert.equal(estimate(image,{count:100,size:'>2048 px'}),3.75);
  assert.equal(estimate(image,{count:10,size:'>2048 px',referenceImages:1}),null);
  assert.equal(estimate(model('gemini-3.1-flash-image').rule,{count:100,size:'2K',referenceImages:4}),12);
});
test('unsupported prices, stale prices and invalid conditions yield unknown',()=>{
  assert.equal(estimate(null,video),null);
  assert.equal(estimateFresh(lineV,video,day+MAX_AGE_MS+1),null);
  assert.equal(estimateFresh(lineV,video,day-1),null);
  assert.equal(estimate(lineV.rule,{...video,seconds:0}),null);
  assert.equal(estimate(lineV.rule,{...video,count:1.5}),null);
  assert.equal(estimate(lineV.rule,{...video,size:'100p'}),null);
  assert.equal(quoteRules({model_name:'gemini-3.1-flash-image',enable_groups:['default'],description:'¥0／张'},1),null);
  assert.equal(quoteRules({model_name:'gemini-3.1-flash-image',enable_groups:['default'],description:'¥0.10／张'},2),null);
});
test('a retake adds only the chosen shot and enforces the declared count',()=>{
  const input={...video,count:3,attempts:1};
  assert.equal(estimateSequence(lineV,input,'5, 8×2, 5',day),20.54);
  assert.equal(estimateSequence(lineV,input,'5,8',day),null);
  assert.equal(estimateSequence(lineV,input,'5,8×0,5',day),null);
});
test('catalog normalization rejects nonpublic model links and excludes other modalities',()=>{
  const data=[{model_name:'image-a',enable_groups:['default'],supported_endpoint_types:['openai_image']},
    {model_name:'video-a',enable_groups:['default'],supported_endpoint_types:['openai_video']},
    {model_name:'text',enable_groups:['default'],supported_endpoint_types:['openai']}];
  const out=normalize({success:true,data,group_ratio:{default:1}},['https://www.eveapis.com/pricing/video-a']);
  assert.equal(out.models.length,2);
  assert.equal(out.models.find(x=>x.kind==='image').url,'https://www.eveapis.com/solutions/image-generation-api');
  assert.equal(out.models.find(x=>x.kind==='video').url,'https://www.eveapis.com/pricing/video-a');
  assert.throws(()=>normalize({success:true,data:[],group_ratio:{default:1}},[]));
});
test('parameter tracking retains target and requires EVA origin',()=>{
  const url=new URL(trackedLink('https://www.eveapis.com/pricing/seedance?existing=1#rates','t2do.cc','ja','tools/video-cost','quote','seedance'));
  assert.equal(url.pathname,'/pricing/seedance');
  assert.equal(url.searchParams.get('existing'),'1');
  assert.equal(url.searchParams.get('utm_source'),'t2do.cc');
  assert.equal(url.hash,'#rates');
  assert.throws(()=>trackedLink('https://www.eveapis.com.example.com','t2do.cc','en','test','test'));
});
