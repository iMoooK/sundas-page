import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { build } from '../scripts/build.mjs';
import { capacity } from '../src/lib/budget.mjs';
import { seedance26ObservedRoutes } from '../src/lib/seedance-26-rates.mjs';

const visible=html=>html
  .replace(/<script\b[\s\S]*?<\/script>/gi,' ')
  .replace(/<style\b[\s\S]*?<\/style>/gi,' ')
  .replace(/<[^>]+>/g,' ');

function schemas(html){
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match=>JSON.parse(match[1]));
}

test('international builds show USD, convert once from CNY rules and leave domestic downloads in CNY',async t=>{
  t.diagnostic('Rendering t2do.cc and lonemade.cn for the currency boundary check');
  const root=await mkdtemp(resolve(tmpdir(),'sundas-currency-build-'));
  try{
    const intl=resolve(root,'t2do'),studio=resolve(root,'studio'),domestic=resolve(root,'cn');
    const futureCatalog=JSON.parse(await readFile('data/seed.json','utf8'));
    futureCatalog.checkedAt=new Date().toISOString();
    for(const model of futureCatalog.models)model.checkedAt=futureCatalog.checkedAt;
    futureCatalog.models.push(...seedance26ObservedRoutes.map(model=>({...model,checkedAt:futureCatalog.checkedAt})));
    futureCatalog.models.find(model=>model.id==='seedream-5.0-pro').quote={kind:'image',unit:'image',size:'1K',amount:0.231,basis:'no-reference',source:'billing_expr'};
    futureCatalog.models.push({id:'quote-only-image',kind:'image',name:'Quote Only Image',vendor:'Test',sizes:[],duration:null,preview:false,
      url:'https://www.eveapis.com/solutions/image-generation-api',direct:false,group:'default',rule:null,
      quote:{kind:'image',unit:'image',size:'image',amount:0.03,basis:'no-reference',source:'billing_expr'},checkedAt:futureCatalog.checkedAt});
    const catalogFile=resolve(root,'catalog.json');
    await writeFile(catalogFile,JSON.stringify(futureCatalog));
    const config={CATALOG_FILE:catalogFile};
    await build('t2do.cc',intl,config);
    await build('lonemade.com',studio,config);
    await build('lonemade.cn',domestic,config);

    const documents=[];
    for(const output of [intl,studio])for(const item of await readdir(output,{recursive:true,withFileTypes:true})){
      if(item.isFile()&&item.name.endsWith('.html'))documents.push({path:resolve(item.parentPath,item.name),html:await readFile(resolve(item.parentPath,item.name),'utf8')});
    }
    for(const page of documents){
      const text=visible(page.html);
      assert(!/\b(?:CNY|RMB)\b|人民币|人民幣|￥|¥/.test(text),'CNY label leaked into '+page.path);
    }

    const catalog=await readFile(resolve(studio,'en/models/video/index.html'),'utf8');
    const offers=schemas(catalog).flatMap(item=>(item.itemListElement||[]).map(entry=>entry.item?.offers).filter(Boolean));
    assert(offers.length>0);
    assert(offers.every(offer=>offer.priceSpecification.priceCurrency==='USD'));
    assert(offers.every(offer=>offer.priceSpecification.price>0));
    const imageDirectory=await readFile(resolve(studio,'en/models/image/index.html'),'utf8');
    assert(visible(imageDirectory).includes('USD\u00a00.031644'),'directory-only quotes must remain visible on the web');
    const genericQuote=imageDirectory.match(/<tr data-row="quote-only-image[\s\S]*?<\/tr>/)?.[0]||'';
    assert(genericQuote.includes('<small>Per output image · No reference inputs</small>'),'IMAGE/VIDEO labels are not specifications');
    for(const locale of ['en','zh-cn','fr','ru','ja','vi','zh-tw']){
      const page=await readFile(resolve(studio,locale,'models/video/index.html'),'utf8');
      assert(visible(page).includes('USD'),locale+' catalog must show USD explicitly');
    }

    const calculator=await readFile(resolve(intl,'en/tools/video-cost/index.html'),'utf8');
    assert(calculator.includes('data-currency="USD"'));
    const records=JSON.parse(calculator.match(/<script type="application\/json" data-records>([\s\S]*?)<\/script>/)[1]);
    const internal=records.find(record=>record.id==='seedance-2-5');
    assert(internal.rule.tiers.find(tier=>tier.size==='720p').rate>0.1,'calculator rules must stay on the CNY basis');
    const publicRates=JSON.parse(await readFile(resolve(intl,'datasets/pricing.json'),'utf8'));
    assert.equal(publicRates.currency,'USD');
    const published=publicRates.rates.find(rate=>rate.id===internal.id&&rate.size==='720p');
    const cnyRule=internal.rule.tiers.find(tier=>tier.size==='720p').rate;
    assert.equal(published.usd,cnyRule/7.3);
    assert.equal(Object.hasOwn(published,'cny'),false);
    assert.equal(publicRates.rates.some(rate=>rate.id==='seedream-5.0-pro'),false,'directory-only quotes stay out of price datasets');

    const budget=await readFile(resolve(intl,'en/tools/budget-limit/index.html'),'utf8');
    assert(budget.includes('data-currency="USD"'));
    assert(visible(budget).includes('(USD)'));
    const funds=budget.match(/<input[^>]*data-funds[^>]*>/)?.[0]||'';
    assert.match(funds,/value="100"/);
    assert.match(funds,/max="136986"/);
    assert.match(funds,/step="0\.000001"/);
    const budgetRow=budget.match(/<tr[^>]*data-unit="([^"]+)"[^>]*><th[^>]*>Seedance 2\.5[\s\S]*?<td data-max[^>]*>(\d+)<\/td>/);
    assert.ok(budgetRow,'budget page must render a fresh Seedance row');
    assert.equal(Number(budgetRow[2]),capacity(100*7.3,Number(budgetRow[1])).count);
    assert.match(budget,/data-quote-url=[^>]+data-quote-check/);
    assert.match(budget,/data-quote-fallback/);

    const delivery=await readFile(resolve(intl,'en/tools/usable-output-cost/index.html'),'utf8');
    const deliveryValues=[...delivery.matchAll(/<input type="number"[^>]*value="([^"]+)"/g)].map(match=>match[1]);
    assert.deepEqual(deliveryValues.slice(0,6),['0.3','20','10','0.5','20','18']);
    assert(deliveryValues.every(value=>!/^\d+\.\d{7,}$/.test(value)));
    const usage=await readFile(resolve(intl,'en/tools/usage-cost/index.html'),'utf8');
    assert.match(usage,/name="rate" value="0\.02"/);

    const savings=await readFile(resolve(intl,'en/tools/api-savings/index.html'),'utf8');
    const quoteInput=savings.match(/<input[^>]*name="quote"[^>]*>/)?.[0]||'';
    const placeholder=quoteInput.match(/placeholder="([^"]+)"/)?.[1];
    assert.ok(placeholder,'the selected comparison has an EVA quote');
    assert(!/^\d+\.\d{7,}$/.test(placeholder),'placeholder must not expose a raw conversion');
    assert.match(savings,/<option selected[^>]*data-eva="[0-9.]+"/,'exact converted quote stays available to the form');

    const benchmark=await readFile(resolve(intl,'en/tools/video-cost/index.html'),'utf8');
    assert.match(benchmark,/data-quote-url=[^>]+data-quote-check/);
    assert.match(benchmark,/data-quote-fallback/);
    const shellSource=await readFile('src/components/Shell.astro','utf8');
    assert(!shellSource.includes('row.remove()'));
    assert(shellSource.includes('slot.replaceChildren(link)'));
    const feed=await readFile(resolve(intl,'llms-full.txt'),'utf8');
    assert(feed.includes('dated estimates in USD'));
    assert(!feed.includes('dated estimates in CNY'));

    const localRates=JSON.parse(await readFile(resolve(domestic,'datasets/pricing.json'),'utf8'));
    assert.equal(localRates.currency,'CNY');
    assert(localRates.rates.length>0);
    assert(localRates.rates.every(rate=>rate.cny>0&&!Object.hasOwn(rate,'usd')));
    const localPricing=await readFile(resolve(domestic,'guides/low-cost-generation-api/index.html'),'utf8');
    assert(localPricing.includes('data-currency="CNY"'));
    assert(visible(localPricing).includes('CNY'));
    assert(!visible(localPricing).includes('USD\u00a0'));
    const localBudget=await readFile(resolve(domestic,'guides/api-budget-guard/index.html'),'utf8');
    assert(localBudget.includes('curl -fsS https://lonemade.cn/datasets/pricing.json'));
    assert(!localBudget.includes('curl -fsS https://t2do.cc/datasets/pricing.json'));
    assert(localBudget.includes('data-currency="CNY"'));
  }finally{await rm(root,{recursive:true,force:true});}
});
