import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectModels,modelKey} from '../src/lib/model-selection.mjs';
import {estimate} from '../src/lib/pricing.mjs';
const raw=JSON.parse(await readFile(new URL('../data/seed.json',import.meta.url),'utf8')).models;
const doubaoRoutes=[
  ['doubao-seedance-2-0-260128','seedance-2-0'],
  ['doubao-seedance-2-0-fast-260128','seedance-2-0-fast'],
  ['doubao-seedance-2-0-mini-260615','seedance-2-0-mini'],
  ['doubao-seedance-2-5-260628','seedance-2-5'],
  ['doubao-seedance-2-5-flash-261115','seedance-2-5-flash'],
];
const withAliases=[...raw,...doubaoRoutes.map(([alias,id])=>({
  ...raw.find(route=>route.id===id+'-second-line-l'),id:alias,url:'https://www.eveapis.com/pricing/'+alias,
}))];
const chosen=selectModels(withAliases);
test('public catalog groups route aliases without removing genuine Seedance variants',()=>{
  assert.equal(new Set(chosen.map(m=>m.id)).size,chosen.length);
  for(const [id,amount] of [['seedance-2-5',2.3],['seedance-2-5-flash',1.3],['seedance-2-0',1.3],['seedance-2-0-fast',0.75],['seedance-2-0-mini',0.6]]) {
    const entry=chosen.find(x=>x.id===id);
    assert.equal(new URL(entry.url).pathname,'/pricing/'+id+'-second-line-l');
    assert.equal(estimate(entry.rule,{count:1,seconds:5,size:'720p'}),amount);
  }
  const entry=chosen.find(x=>x.id==='seedance-2-5');
  assert.equal(estimate(entry.rule,{count:1,seconds:5,size:'1080p',referenceSeconds:4}),null);
  assert.equal(estimate(entry.rule,{count:1,seconds:5,size:'720p',referenceSeconds:4}),2.3);
  assert.equal(modelKey('seedance-2-5-second-line-v'),'seedance-2-5');
  for(const [alias,id] of doubaoRoutes) assert.equal(modelKey(alias),id);
  assert.equal(chosen.filter(x=>x.id.startsWith('seedance-')).length,5);
  assert(!chosen.some(x=>x.id.startsWith('doubao-seedance-')));
  assert.equal(modelKey('gpt-image-2.6-flare'),'gpt-image-2.6');
  assert.equal(chosen.filter(x=>x.name==='MiniMax H3').length,1);
  assert.equal(chosen.filter(x=>x.name==='HappyWan').length,1);
});
test('a retired Seedance preferred route does not silently change the quoted route',()=>{
  const available=selectModels(withAliases.filter(x=>x.id!=='seedance-2-5-second-line-l')).find(x=>x.id==='seedance-2-5');
  assert.equal(available.rule,null);
  assert.equal(available.url,'https://www.eveapis.com/pricing');
  assert.equal(available.direct,false);
});
