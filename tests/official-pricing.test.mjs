import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selectModels } from '../src/lib/model-selection.mjs';
import { compareCost, officialExpiry, officialQuotes } from '../src/lib/official-pricing.mjs';
import { seedance26ObservedRoutes } from '../src/lib/seedance-26-rates.mjs';

test('official reference applies to 5-second Seedance on a current EVA L line only', () => {
  const seed = JSON.parse(readFileSync(new URL('../data/seed.json', import.meta.url)));
  const now = Date.parse('2026-12-18T10:00:00Z');
  const models = selectModels([...seed.models,...seedance26ObservedRoutes]).map(model => ({ ...model, checkedAt: new Date(now).toISOString() }));
  const get720 = data => officialQuotes({models:data},'video',now).find(row=>row.id==='seedance-2-5'&&row.size==='720p');
  assert.equal(get720(models).official,7.56);
  assert.equal(get720(models).eva,2.3);
  assert.equal(get720(models.map(m=>({...m,checkedAt:seed.checkedAt}))).eva,null);
  assert.equal(get720(models.map(m=>({...m,url:m.url?.replace('second-line-l','second-line-v')}))).eva,null);
  assert.equal(officialQuotes({models},'video',officialExpiry)[0].official,null);
  assert(officialQuotes({models},'image',now).every(row=>row.eva===null && row.official>0));

  const route = (id,size) => officialQuotes({models},'video',now).find(row=>row.id===id&&row.size===size);
  assert.equal(route('seedance-2-6','720p').eva,2.7);
  assert.equal(route('seedance-2-6-flash','720p').eva,0.95);
  const withoutL=models.map(model=>model.id==='seedance-2-6'?{...model,url:model.url.replace('second-line-l','second-line-v')}:model);
  assert.equal(officialQuotes({models:withoutL},'video',now).find(row=>row.id==='seedance-2-6'&&row.size==='720p').eva,null);
});

test('savings are signed and only calculated from two positive comparable quotes', () => {
  const row=compareCost(7.56,2.3,1000);
  assert.equal(row.official,7560);
  assert.equal(row.quote,2300);
  assert.equal(Math.round(row.difference),5260);
  assert.equal(Math.round(row.percent*10)/10,69.6);
  assert.equal(compareCost(0.13,0.15,1000).percent<0,true);
  for(const input of [[null,1,100],[1,null,100],[1,0,100],[1,1,0],[1,1,2.5],[1,1,100001],[Infinity,1,5]]) assert.equal(compareCost(...input),null);
});
