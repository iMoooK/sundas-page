import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { estimate, quoteRules } from '../src/lib/pricing.mjs';
import { selectModels } from '../src/lib/model-selection.mjs';
import { seedance26Copy, seedance26Languages } from '../content/seedance-26-copy.mjs';
import { seedance26Pages } from '../content/seedance-26.mjs';
import { seedance26ObservedRoutes, selectCatalogModels } from '../src/lib/seedance-26-rates.mjs';

test('Seedance 2.6 and Flash require their per-second L routes and include references at every size', () => {
  const stdId='seedance-2-6-second-line-l';
  const flashId='seedance-2-6-flash-second-line-l';
  const stdExpression='u("resolution") == "720p" ? tier("720p", u("seconds") * 0.07397260273972603) : u("resolution") == "1080p" ? tier("1080p", u("seconds") * 0.26986301369863014) : tier("4k", u("seconds") * 0.42054794520547945)';
  const flashExpression='u("resolution") == "720p" ? tier("720p", u("seconds") * 0.026027397260273973) : tier("1080p", u("seconds") * 0.07671232876712329)';
  const rule=(id,expr)=>quoteRules({model_name:id,enable_groups:['default'],billing_mode:'tiered_expr',billing_expr:expr},1);
  const standard=rule(stdId,stdExpression);
  const flash=rule(flashId,flashExpression);
  const [main,fast]=selectModels([
    {id:'seedance-2-6-second-line-v',rule:standard},
    {id:'seedance-2-6-flash-second-line-j',rule:flash},
    {id:stdId,rule:standard,url:'https://www.eveapis.com/pricing/'+stdId},
    {id:flashId,rule:flash,url:'https://www.eveapis.com/pricing/'+flashId},
  ]);
  const job={count:1,seconds:5,size:'720p'};
  assert.equal(main.id,'seedance-2-6');
  assert.equal(fast.id,'seedance-2-6-flash');
  assert.equal(new URL(main.url).pathname,'/pricing/'+stdId);
  assert.equal(new URL(fast.url).pathname,'/pricing/'+flashId);
  assert.equal(estimate(main.rule,job),2.7);
  assert.equal(estimate(fast.rule,job),0.95);
  assert.equal(estimate(main.rule,{count:1,seconds:5,size:'1080p'}),9.85);
  assert.equal(estimate(main.rule,{count:1,seconds:5,size:'4k'}),15.35);
  assert.equal(estimate(fast.rule,{count:1,seconds:5,size:'1080p'}),2.8);
  for(const [selected,size] of [[main,'720p'],[main,'1080p'],[main,'4k'],[fast,'720p'],[fast,'1080p']]) {
    const base=estimate(selected.rule,{...job,size});
    assert.equal(estimate(selected.rule,{...job,size,referenceSeconds:31}),base,size+' must include reference video');
  }
  assert.equal(estimate(fast.rule,{...job,size:'4k'}),null);
  assert.equal(estimate(standard,{...job,size:'1080p',referenceSeconds:12}),9.85);
  assert.equal(seedance26ObservedRoutes.length,2);
  const oldOnly=selectModels([
    {id:'seedance-2-6-second-line-v',rule:standard},
    {id:'seedance-2-6-flash-second-line-j',rule:flash},
  ]);
  assert(oldOnly.every(model=>model.rule===null && model.direct===false));
});

test('bundled Seedance routes fill only the local seed and never a supplied catalog', () => {
  const bundled = selectCatalogModels({ models: [] });
  const standard = bundled.find(model => model.id === 'seedance-2-6');
  const flash = bundled.find(model => model.id === 'seedance-2-6-flash');
  assert(standard?.rule && flash?.rule);

  const supplied = selectCatalogModels({
    models: [
      { id: 'seedance-2-6-second-line-v', rule: standard.rule, url: 'https://www.eveapis.com/pricing/seedance-2-6-second-line-v' },
    ],
  }, '/tmp/catalog.json');
  const selected = supplied.find(model => model.id === 'seedance-2-6');
  assert.equal(selected?.rule, null);
  assert.equal(selected?.direct, false);
  assert.equal(supplied.some(model => model.url?.includes('second-line-l') && model.rule), false);
});

const localizedPrice = /(?:[¥￥]\s*\d)|(?:\d+[.,]\d+\s*(?:[¥￥]|\/?\s*(?:s\b|秒|giây|сек)))/i;
const oldRouteBilling = /\bV\/J\b|\b[Vv]\s+(?:route|line)\b|V\s*[线線]|V\s*ルート|маршрут\s+V(?!\p{L})|tuyến\s+V(?!\p{L})|route\s+V(?!\p{L})|\bFlash\s+J\b|J\s*[线線]|J\s*ルート|маршрут\s+J(?!\p{L})|tuyến\s+J(?!\p{L})|route\s+J(?!\p{L})/u;
const knownSeedance26Amount = /(?:^|[^\d.])(?:0[.,](?:19|54|56|95)|1[.,]97|2[.,]70|3[.,]07|9[.,]85|15[.,]35)(?!\d)/;

test('Seedance 2.6 comparison, gallery attribution and offline links are localized for all seven languages', () => {
  assert.deepEqual(seedance26Languages, ['en', 'zh-cn', 'fr', 'ru', 'ja', 'vi', 'zh-tw']);
  const comparisons = [];
  const galleryNotes = [];
  for (const language of seedance26Languages) {
    const copy = seedance26Copy(language);
    assert(copy.comparison.length > 100, language + ' needs a complete 2.5 comparison');
    assert(copy.comparison.includes('2.6') && copy.comparison.includes('2.5'));
    assert(copy.comparison.includes('480p'));
    assert(copy.comparison.includes('L'));
    assert(copy.comparison.includes('720p') && copy.comparison.includes('1080p'));
    assert(!localizedPrice.test(copy.comparison));
    assert(!knownSeedance26Amount.test(copy.comparison));
    assert(!oldRouteBilling.test(copy.comparison));
    assert(copy.referenceNote.includes('EVA'));
    assert(copy.galleryNote.includes('2.0') && copy.galleryNote.includes('2.6'));
    assert(copy.offlineNote.includes('Seedance 2.6'));
    for (const value of Object.values(copy)) {
      assert.equal(typeof value, 'string');
      assert(value.trim().length > 3, language + ' contains an empty label');
      assert(!localizedPrice.test(value), language + ' contains a hard-coded amount: ' + value);
      assert(!knownSeedance26Amount.test(value), language + ' contains a fixed Seedance 2.6 amount: ' + value);
      assert(!oldRouteBilling.test(value), language + ' contains old V/J billing: ' + value);
    }
    comparisons.push(copy.comparison);
    galleryNotes.push(copy.galleryNote);
  }
  assert.equal(new Set(comparisons).size, seedance26Languages.length);
  assert.equal(new Set(galleryNotes).size, seedance26Languages.length);

  for (const site of ['studio', 'tool']) {
    const page = seedance26Pages.find(item => item.site === site);
    const summaries = page.summary.split('|');
    assert.equal(summaries.length, 7);
    assert.equal(new Set(summaries).size, 7);
    assert(summaries.every(summary => summary.includes('2.6') && summary.includes('2.5')));
  }
});

test('all seven localized Seedance component copies omit fixed amounts and old V/J billing', () => {
  for (const file of ['src/components/Seedance26.astro', 'src/components/OfficialPricing.astro']) {
    const source = readFileSync(file, 'utf8');
    assert(!localizedPrice.test(source), file + ' contains a hard-coded amount');
    assert(!knownSeedance26Amount.test(source), file + ' contains a fixed Seedance 2.6 amount');
    assert(!oldRouteBilling.test(source), file + ' contains old V/J billing');
    const rows = [...source.matchAll(/\bl\('((?:[^'\\]|\\.)*)'\)/g)]
      .map(match => match[1].split('|'))
      .filter(parts => parts.some(part => part.includes('Seedance 2.6')));
    assert(rows.length > 0, file + ' needs Seedance 2.6 copy rows');
    for (const parts of rows) {
      assert.equal(parts.length, 7, file + ' must localize every Seedance 2.6 passage seven ways');
      for (const value of parts) {
        assert(!localizedPrice.test(value));
        assert(!knownSeedance26Amount.test(value));
        assert(!oldRouteBilling.test(value));
      }
    }
  }
});
