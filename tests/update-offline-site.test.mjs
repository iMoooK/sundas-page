import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';

const run = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));

test('lonemade.cn publishes from an empty state offline with CNY downloads',async t=>{
  t.diagnostic('Running the first offline release for lonemade.cn');
  const work=await mkdtemp(resolve(tmpdir(),'sundas-offline-release-'));
  const state=resolve(work,'state');
  const releases=resolve(work,'releases');
  try{
    await run(process.execPath,['scripts/update.mjs','--offline','--site','lonemade.cn'],{
      cwd:root,
      env:{...process.env,STATE_DIR:state,RELEASES_DIR:releases},
      maxBuffer:10*1024*1024,
      timeout:120000,
    });

    const recorded=JSON.parse(await readFile(resolve(state,'price-history.json'),'utf8'));
    assert.ok(Array.isArray(recorded),'the release must create a price history file');

    const site=resolve(releases,'lonemade.cn');
    const release=resolve(site,await readlink(resolve(site,'current')));
    const pricing=JSON.parse(await readFile(resolve(release,'datasets/pricing.json'),'utf8'));
    const history=JSON.parse(await readFile(resolve(release,'datasets/history.json'),'utf8'));
    assert.equal(pricing.currency,'CNY');
    assert.equal(history.currency,'CNY');
    assert.ok(pricing.rates.length>0);
    assert.ok(pricing.rates.every(rate=>rate.cny>0&&!Object.hasOwn(rate,'usd')));

    for(const kind of ['image','video']){
      const csv=await readFile(resolve(release,'datasets',kind+'-pricing.csv'),'utf8');
      assert(csv.startsWith('currency,checked_at_utc,'));
      assert(csv.slice(csv.indexOf('\n')).includes('"CNY"'));
    }
  }finally{
    await rm(work,{recursive:true,force:true});
  }
});
