import test from 'node:test';
import assert from 'node:assert/strict';
import {capacity,offers} from '../src/lib/budget.mjs';
import {titleFor,descFor,sites,topics} from '../src/lib/pages.mjs';
import {acquisition} from '../src/lib/acquisition.mjs';
test('whole jobs, exact decimal boundaries and remainder',()=>{
 assert.deepEqual(capacity(100,2.3),{count:43,remaining:1.1});
 assert.deepEqual(capacity(.3,.1),{count:3,remaining:0});
 assert.deepEqual(capacity(100,.072),{count:1388,remaining:.064});
 for(const args of [[-1,.1],[0,0],[NaN,2],[1,Infinity],[1000001,.1]])assert.equal(capacity(...args),null);
});
test('all budget entries are localized and GitHub links are attributable',()=>{
 for(const site of Object.values(sites))for(const page of offers.filter(o=>o.site===site.type)){
  assert(topics(site).includes(page));
  for(const lang of site.locales){
   assert(titleFor(page,site,lang));
   assert(descFor(page,site,lang));
  }
 }
 for(const key of ['en_limits','en_seedance_prices','zh-cn_image_prices','zh-cn_guard']){
  assert.equal(acquisition('?utm_source=github&utm_campaign=sundas_page&utm_content='+key,'').slot,key);
 }
});
