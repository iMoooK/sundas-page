import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {workedExample, seedanceIds} from '../src/lib/worked-examples.mjs';
import {selectModels} from '../src/lib/model-selection.mjs';
const raw=JSON.parse(await readFile(new URL('../data/seed.json',import.meta.url),'utf8'));
const catalog={...raw,models:selectModels(raw.models)};
const now=Date.parse(raw.checkedAt);

test('static examples use the same active route and billing math as the calculator',()=>{
  const video=workedExample('video',catalog,now);
  assert.equal(video.rows[0].total,2.3);
  assert.match(video.rows[0].model.url,/second-line-l$/);
  assert.equal(workedExample('image',catalog,now).rows[0].total,12);
  assert.equal(workedExample('compare',catalog,now).rows.length,seedanceIds.length);
  assert.equal(workedExample('compare',catalog,now).total,null);
  assert.equal(workedExample('comic',catalog,now).total,30.48);
  assert.equal(workedExample('commerce',catalog,now).total,58);
});

test('a stale or missing part cannot become a partial or zero price estimate',()=>{
  assert.equal(workedExample('commerce',catalog,now+3*86400000),null);
  const withoutVideo={...catalog,models:catalog.models.filter(model=>model.id!==seedanceIds[0])};
  assert.equal(workedExample('commerce',withoutVideo,now),null);
  assert.equal(workedExample('compare',withoutVideo,now),null);
});
