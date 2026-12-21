import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { calculateSeedance26 } from '../examples/seedance-26/cost.mjs';
import { seedance26Request } from '../examples/seedance-26/request.mjs';
import { snapshot as pricingSnapshot } from '../scripts/prices.mjs';
import { CNY_PER_USD_CREDIT, quoteRules } from '../src/lib/pricing.mjs';

const snapshot = JSON.parse(readFileSync('examples/seedance-26/rates.snapshot.json', 'utf8'));

function publishedRates(checkedAt = snapshot.checkedAt) {
  const { rates } = pricingSnapshot(snapshot);
  return {
    currency: 'CNY',
    checkedAt,
    source: 'https://www.eveapis.com/pricing',
    rates,
  };
}

function publishedUsdRates(checkedAt = snapshot.checkedAt) {
  const { rates } = pricingSnapshot(snapshot, 'USD');
  return {currency:'USD',checkedAt,source:'https://www.eveapis.com/pricing',rates};
}

function runCost(command, script, args) {
  const result = spawnSync(command, [script, ...args], { encoding: 'utf8' });
  return { ...result, json: result.status === 0 ? JSON.parse(result.stdout) : null };
}

test('offline Seedance 2.6 requests select the L routes and enforce supported settings', () => {
  const standard = seedance26Request();
  assert.deepEqual(standard, {
    model: 'seedance-2-6-second-line-l',
    prompt: 'A slow push-in on a celadon cup beside a window. Keep the handle on the right. No cuts.',
    seconds: 5,
    resolution: '720p',
    aspect_ratio: '16:9',
  });
  assert.equal(seedance26Request({ model: 'flash', resolution: '1080p', seconds: 8 }).model,
    'seedance-2-6-flash-second-line-l');
  assert.throws(() => seedance26Request({ model: 'flash', resolution: '4k' }), /resolution/);
  assert.throws(() => seedance26Request({ seconds: 3 }), /seconds/);
});

test('offline cost arithmetic uses the observed per-second L quotes and includes reference video', () => {
  const standard = calculateSeedance26({ model: 'standard', resolution: '720p', seconds: 5 }, snapshot);
  assert.equal(standard.estimateCny, 2.7);
  assert.equal(standard.routeId, 'seedance-2-6-second-line-l');
  assert.equal(standard.quoteStatus, 'dated-offline-snapshot');

  for(const [resolution,price] of [['720p',2.7],['1080p',9.85],['4k',15.35]]) {
    assert.equal(calculateSeedance26({ model: 'standard', resolution, seconds: 5 }, snapshot).estimateCny,price);
    assert.equal(calculateSeedance26({ model: 'standard', resolution, seconds: 5, referenceSeconds: 31 }, snapshot).estimateCny,price);
  }
  for(const [resolution,price] of [['720p',0.95],['1080p',2.8]]) {
    assert.equal(calculateSeedance26({ model: 'flash', resolution, seconds: 5 }, snapshot).estimateCny,price);
    assert.equal(calculateSeedance26({ model: 'flash', resolution, seconds: 5, referenceSeconds: 31 }, snapshot).estimateCny,price);
  }
  assert.throws(() => calculateSeedance26({ model: 'flash', resolution: '4k' }, snapshot), /not supported/);

  for(const model of snapshot.models) {
    const parsed=quoteRules({model_name:model.id,enable_groups:model.enable_groups,billing_mode:model.billing_mode,billing_expr:model.billing_expr},model.default_multiplier);
    assert.deepEqual(JSON.parse(JSON.stringify(parsed)),model.rule,model.id+' snapshot rule differs from its billing expression');
  }
  const supplied = { models: snapshot.models.map(model => ({ ...model })) };
  assert.equal(calculateSeedance26({ model: 'standard' }, supplied).quoteStatus, 'calculated-from-supplied-rates');

  const oldOnly={models:snapshot.models.map(model=>({...model,id:model.id.replace(/line-l$/,'line-v'),url:model.url.replace(/line-l$/,'line-v')}))};
  assert.throws(() => calculateSeedance26({ model: 'standard' },oldOnly), /no verified Seedance 2\.6 standard rule/);
  assert.throws(() => calculateSeedance26({ model: 'flash' },oldOnly), /no verified Seedance 2\.6 flash rule/);
});

test('public pricing.json rates work in Node and Python while stale examples report fresh=false', () => {
  const pricing = publishedRates();
  assert.deepEqual([...new Set(pricing.rates.map(rate => rate.id))].sort(), [
    'seedance-2-6',
    'seedance-2-6-flash',
  ]);
  assert(pricing.rates.filter(rate => rate.id === 'seedance-2-6').every(rate =>
    rate.source === 'https://www.eveapis.com/pricing/seedance-2-6-second-line-l'));
  assert(pricing.rates.filter(rate => rate.id === 'seedance-2-6-flash').every(rate =>
    rate.source === 'https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-l'));
  assert.equal(calculateSeedance26({ model: 'standard', resolution: '720p', seconds: 5 }, pricing).estimateCny, 2.7);
  assert.equal(calculateSeedance26({ model: 'flash', resolution: '1080p', seconds: 5 }, pricing).estimateCny, 2.8);
  assert.equal(calculateSeedance26({ model: 'standard' }, pricing).quoteStatus, 'calculated-from-supplied-rates');

  const directory = mkdtempSync(join(tmpdir(), 'seedance-26-'));
  const file = join(directory, 'pricing.json');
  try {
    writeFileSync(file, JSON.stringify(publishedRates('2000-01-01T00:00:00.000Z')));
    for (const [command, script] of [
      [process.execPath, 'examples/seedance-26/cost.mjs'],
      ['python3', 'examples/seedance-26/cost.py'],
    ]) {
      for (const [model, expected] of [['standard', 2.7], ['flash', 0.95]]) {
        const result = runCost(command, script, ['--rates', file, '--model', model, '--seconds', '5']);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.json.estimateCny, expected);
        assert.equal(result.json.fresh, false);
        assert.equal(result.json.quoteStatus, 'calculated-from-supplied-rates');
      }
    }

    const wrongSource = publishedRates();
    wrongSource.rates.find(rate => rate.id === 'seedance-2-6' && rate.size === '720p').source =
      'https://t2do.cc/pricing/seedance-2-6-second-line-l';
    writeFileSync(file, JSON.stringify(wrongSource));
    for (const [command, script] of [
      [process.execPath, 'examples/seedance-26/cost.mjs'],
      ['python3', 'examples/seedance-26/cost.py'],
    ]) {
      const result = runCost(command, script, ['--rates', file, '--model', 'standard']);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /source must be exactly/);
    }

    const zeroRate = publishedRates();
    zeroRate.rates.find(rate => rate.id === 'seedance-2-6-flash' && rate.size === '720p').cny = 0;
    writeFileSync(file, JSON.stringify(zeroRate));
    for (const [command, script] of [
      [process.execPath, 'examples/seedance-26/cost.mjs'],
      ['python3', 'examples/seedance-26/cost.py'],
    ]) {
      const result = runCost(command, script, ['--rates', file, '--model', 'flash']);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /cny must be a finite positive number/);
    }

    writeFileSync(file, JSON.stringify(zeroRate).replace(/"cny":0(?=[,}])/, '"cny":NaN'));
    const pythonNan = runCost('python3', 'examples/seedance-26/cost.py', ['--rates', file, '--model', 'flash']);
    assert.notEqual(pythonNan.status, 0);
    assert.match(pythonNan.stderr, /cny must be a finite positive number/);

    for (const cny of [0, -1, NaN, Infinity]) {
      const invalid = publishedRates();
      invalid.rates.find(rate => rate.id === 'seedance-2-6' && rate.size === '720p').cny = cny;
      assert.throws(() => calculateSeedance26({ model: 'standard' }, invalid), /cny must be a finite positive number/);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('USD pricing.json uses usd fields in Node and Python while old CNY files stay supported', () => {
  assert.equal(CNY_PER_USD_CREDIT,7.3);
  assert.match(readFileSync('examples/seedance-26/cost.py','utf8'),/CNY_PER_USD_CREDIT = 7\.3/);
  const pricing=publishedUsdRates('2000-01-01T00:00:00.000Z');
  assert(pricing.rates.every(rate=>rate.usd>0&&!Object.hasOwn(rate,'cny')));
  assert.equal(calculateSeedance26({model:'standard',resolution:'720p',seconds:5},pricing).estimateUsd,0.369863);
  assert.equal(calculateSeedance26({model:'standard',resolution:'720p',seconds:5},pricing).estimateCny,2.7);
  const directory=mkdtempSync(join(tmpdir(),'seedance-26-usd-'));
  const file=join(directory,'pricing.json');
  try{
    writeFileSync(file,JSON.stringify(pricing));
    for(const [command,script] of [[process.execPath,'examples/seedance-26/cost.mjs'],['python3','examples/seedance-26/cost.py']]){
      const result=runCost(command,script,['--rates',file,'--model','standard','--seconds','5']);
      assert.equal(result.status,0,result.stderr);
      assert.equal(result.json.currency,'USD');
      assert.equal(result.json.estimate,0.369863);
      assert.equal(result.json.estimateCny,2.7);
      assert.equal(result.json.estimateUsd,0.369863);
    }
  }finally{rmSync(directory,{recursive:true,force:true});}
});

test('Node, Python and shell examples run locally without network or key code', () => {
  const nodeRequest = JSON.parse(execFileSync(process.execPath, [
    'examples/seedance-26/request.mjs', '--model', 'flash', '--resolution', '1080p', '--seconds', '8',
  ], { encoding: 'utf8' }));
  assert.equal(nodeRequest.model, 'seedance-2-6-flash-second-line-l');
  const pythonRequest = JSON.parse(execFileSync('python3', [
    'examples/seedance-26/request.py', '--model', 'standard', '--seconds', '6',
  ], { encoding: 'utf8' }));
  assert.equal(pythonRequest.seconds, 6);
  assert.equal(JSON.parse(execFileSync('sh', ['examples/seedance-26/request.sh'], { encoding: 'utf8' })).model,
    'seedance-2-6-second-line-l');

  const nodeCost = JSON.parse(execFileSync(process.execPath, [
    'examples/seedance-26/cost.mjs', '--model', 'flash', '--seconds', '5', '--reference-seconds', '2.6',
  ], { encoding: 'utf8' }));
  assert.equal(nodeCost.estimateCny, 0.95);
  const pythonCost = JSON.parse(execFileSync('python3', [
    'examples/seedance-26/cost.py', '--model', 'standard', '--seconds', '5',
  ], { encoding: 'utf8' }));
  assert.equal(pythonCost.estimateCny, 2.7);

  const scripts = ['request.mjs', 'request.py', 'request.sh', 'cost.mjs', 'cost.py']
    .map(file => readFileSync('examples/seedance-26/' + file, 'utf8')).join('\n');
  assert(!/\bfetch\(|urlopen|urllib|requests\.|http\.client|net\/http/.test(scripts));
  assert(!/EVA_API_KEY|--send|Authorization:/.test(scripts));
});

test('the example documentation records the L routes, exact defaults and all-resolution reference billing', () => {
  const readme = readFileSync('examples/seedance-26/README.md', 'utf8');
  assert(readme.includes('rates.snapshot.json'));
  assert(readme.includes('not a live quote'));
  assert(readme.includes('historical arithmetic example only'));
  assert(readme.includes('pricing.json'));
  assert(readme.includes('`currency: "USD"`, `usd` rates, `checkedAt`, and `rates[]`'));
  assert(readme.includes('historical public file with `currency: "CNY"`'));
  assert(readme.includes('canonical `id` `seedance-2-6`'));
  assert(readme.includes('`id` 必须为 `seedance-2-6`'));
  assert(readme.includes('`source` 严格等于标准版 `https://www.eveapis.com/pricing/seedance-2-6-second-line-l`'));
  assert(readme.includes('finite positive `usd` or legacy `cny` rate'));
  assert(readme.includes('`fresh: false`'));
  assert(readme.includes('有限正数'));
  assert(readme.includes("Both standard and Flash use EVA's L route"));
  assert(readme.includes('¥2.70 standard or ¥0.95 Flash'));
  assert(readme.includes('reference video adds no billed seconds at any supported resolution'));
  assert(readme.includes('缺少 L 线'));
  assert(!readme.includes('报价过期时都会报不可用'));
  assert(readme.includes('videoModel=seedance-2-6'));
  assert(readme.includes('?model=seedance-2-6#prompt-examples'));
  assert(!readme.includes('V route') && !readme.includes('Flash J'));
});
