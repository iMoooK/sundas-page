import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  promptExampleSources,
  promptModelMap,
  realPromptExamples,
} from '../content/prompt-examples.mjs';
import { buildPromptLibrary } from '../content/prompt-library.mjs';
import { promptCardMatches } from '../src/lib/prompt-filter.mjs';
import { selectModels } from '../src/lib/model-selection.mjs';
import { staticFileResponse } from '../scripts/serve.mjs';

const languages=['en','zh-cn','fr','ru','ja','vi','zh-tw'];
const seed=JSON.parse(readFileSync('data/seed.json','utf8'));
const selected=selectModels(seed.models);
const assets=resolve('public/media/prompt-examples');
const expectedPromptHashes={
  'seedance-fashion-594':'ff070320c9889c95299e360452b0fd4b08512bc92d4d11c63db1fc43cedc14c5',
  'fox-snow-forest':'454482034b7bef90bf108c123886a7ccc526f1816e647d0ed5da501b4a8459b0',
  'tokyo-rain-night':'f20d33ea25d91317a93a39cdc39cf5b5df9b1768fd41078fe9abd5ea113789af',
  'iceland-aurora':'fa51d9db7d651315755b6cca944faec8d473a29ad375847b38a3b4067f893fdc',
  'seedance-rural-288':'bd4ed44e0e8223e42ac00bb153a3b4fda65437b7d96303a879d0aac772c1118e',
  'perfume-water-splash':'f57d990f87d04d158157f74ce2ec3d74df11712e39e969a03fd11230530edc5f',
  'sneaker-exploded':'eae3c8f72ae9c3c04466e63774acee4aa7b1a545d73ed3e2558f62e9dc859d44',
  'matcha-latte-flatlay':'62b66ed9dfcb6cb94c4732cb02a8f5fd74fddca1f93bd6bcb870beb428bf7315',
  'ukiyoe-astronaut':'d9f56f4c3a881dd8aaa1da6e3ed4ca47a14f287bb8d38aa8ff210b3b802e2a64',
  'storybook-bear-picnic':'792e7d3c87e7d3ff1eff71394d8be9e22181999b566fbfd66f343d58385fb10a',
  'isometric-coffee-shop':'5f4afaab02e47a0d0d8ae08a8c4174b6136587ab4626de7e18a52a6f57de5851',
  'solarpunk-city':'27621ae8ba89d8e7ab36369d00d49d04710b28f9ce6666d3c11f129f1f910f3b',
  'floating-island-castle':'6fa22aeb14abcba5a8229046db3f00f746ef4fbd54caa9a65bae9b2d4567e4ba',
  'forest-spirit-deer':'cbdc49472f4fca024d106b4e143785efcdf7d6d17056c20a658f2d52297f7c3e',
};

test('real prompt gallery contains only the approved twelve images and two videos with exact prompts',()=>{
  assert.equal(realPromptExamples.length,14);
  assert.equal(realPromptExamples.filter(item=>item.media==='image').length,12);
  assert.equal(realPromptExamples.filter(item=>item.media==='video').length,2);
  assert.deepEqual(realPromptExamples.filter(item=>item.media==='image').map(item=>item.id).sort(),[
    'floating-island-castle','forest-spirit-deer','fox-snow-forest','iceland-aurora','isometric-coffee-shop',
    'matcha-latte-flatlay','perfume-water-splash','sneaker-exploded','solarpunk-city','storybook-bear-picnic',
    'tokyo-rain-night','ukiyoe-astronaut',
  ]);
  const expectedFiles=realPromptExamples.flatMap(item=>[item.src,item.poster].filter(Boolean).map(path=>path.split('/').at(-1))).sort();
  assert.deepEqual(readdirSync(assets).sort(),expectedFiles);
  assert(!existsSync(resolve(assets,'189.mp4')));
  for(const item of realPromptExamples){
    assert(existsSync(resolve('public',item.src.replace(/^\//,''))));
    assert.equal(createHash('sha256').update(item.prompt).digest('hex'),expectedPromptHashes[item.id],item.id+' prompt changed');
    assert(!item.prompt.includes('```'));
    if(item.poster)assert(existsSync(resolve('public',item.poster.replace(/^\//,''))));
  }
  assert(!readdirSync('content').some(name=>/^(?:images|videos)\.md$/.test(name)));
});

test('source badges resolve to exact catalog ids and real results stay ahead of templates',()=>{
  assert.deepEqual(promptModelMap,{
    'Gemini 3 Pro Image':'gemini-3-pro-image',
    'Nano Banana 2.1':'gemini-nano-banana-2.1',
    'GPT Image 2.5':'gpt-image-2.5',
    'Seedance 2.0':'seedance-2-0',
  });
  for(const id of ['gemini-3-pro-image','gemini-nano-banana-2.1','gpt-image-2.5']){
    assert.equal(realPromptExamples.filter(item=>item.modelId===id).length,4,id+' image count');
  }
  assert.deepEqual(realPromptExamples.filter(item=>item.media==='video').map(item=>item.modelId),['seedance-2-0','seedance-2-0']);
  assert(!realPromptExamples.some(item=>item.modelId==='seedance-2-6'));
  for(const language of languages){
    const library=buildPromptLibrary(selected,language);
    assert.equal(library.examples.length,104,'localized templates remain available');
    assert.equal(library.realExamples.length,14);
    assert.equal(library.realExamples[0].media,'video');
    assert.equal(library.realExamples[4].media,'video');
    assert.deepEqual(new Set(library.realExamples.slice(0,8).map(item=>item.media)),new Set(['image','video']));
    for(const example of library.realExamples){
      assert.equal(example.model.id,example.modelId);
      assert.equal(example.model.kind,example.media);
      assert.equal(example.prompt,realPromptExamples.find(item=>item.id===example.id).prompt);
      assert(example.caption.length>0,`${language} ${example.id} needs a localized caption`);
    }
  }
});

test('real results carry the required CC0 and CC BY attribution without an EVA render claim',()=>{
  assert.equal(promptExampleSources.images.repository,'https://github.com/zenlee123/awesome-ai-image-prompts');
  assert.equal(promptExampleSources.images.license.url,'https://creativecommons.org/publicdomain/zero/1.0/');
  assert.equal(promptExampleSources.videos.repository,'https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts');
  assert.equal(promptExampleSources.videos.license.url,'https://creativecommons.org/licenses/by/4.0/');
  for(const item of realPromptExamples.filter(example=>example.media==='image')){
    assert.equal(item.modelId,promptModelMap[item.source.badge]);
    assert.equal(item.source.sourceUrl,'https://github.com/zenlee123/awesome-ai-image-prompts#'+item.id);
    assert.equal(item.source.license.label,'CC0 1.0');
  }
  for(const item of realPromptExamples.filter(example=>example.media==='video')){
    assert.equal(item.source.author.label,'John');
    assert.equal(item.source.author.url,'https://x.com/johnAGI168');
    assert.match(item.source.original.url,/^https:\/\/x\.com\/johnAGI168\/status\/\d+$/);
    assert.equal(item.source.repository,'https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts');
    assert.equal(item.source.license.url,'https://creativecommons.org/licenses/by/4.0/');
    assert.equal(item.source.promptVersion,'repository');
    assert.equal(item.source.preview,'silent');
    assert.equal(item.source.poster,'extracted');
  }
  assert(!/EVA render|rendered on EVA|generated by EVA/i.test(JSON.stringify(realPromptExamples)));
});

test('real results carry their scenario and filters keep matching products visible',()=>{
  const library=buildPromptLibrary(selected,'en');
  const cards=[
    ...library.realExamples.map(item=>({id:item.id,media:item.media,model:item.model.id,scenario:item.scenario,resultType:'real'})),
    ...library.examples.map(item=>({id:item.id,media:item.media,model:item.model.id,scenario:item.scenario,resultType:'template'})),
  ];
  assert.deepEqual(Object.fromEntries(library.realExamples.map(item=>[item.id,item.scenario])),{
    'seedance-fashion-594':'social',
    'fox-snow-forest':'world',
    'tokyo-rain-night':'world',
    'iceland-aurora':'world',
    'seedance-rural-288':'social',
    'perfume-water-splash':'product',
    'sneaker-exploded':'product',
    'matcha-latte-flatlay':'product',
    'ukiyoe-astronaut':'comics',
    'storybook-bear-picnic':'comics',
    'isometric-coffee-shop':'world',
    'solarpunk-city':'world',
    'floating-island-castle':'world',
    'forest-spirit-deer':'world',
  });
  const noReal=cards.filter(card=>promptCardMatches(card,{media:'all',model:'gpt-image-2.6',scenario:'all',collection:'all'}));
  assert.equal(noReal.length,4);
  assert(noReal.every(card=>card.resultType==='template'));

  const gpt={media:'all',model:'gpt-image-2.5',scenario:'all',collection:'all'};
  const both=cards.filter(card=>promptCardMatches(card,gpt));
  assert.equal(both.length,8);
  assert.deepEqual(both.slice(0,4).map(card=>card.resultType),['real','real','real','real']);
  assert.deepEqual(both.slice(4).map(card=>card.resultType),['template','template','template','template']);
  assert.equal(cards.filter(card=>promptCardMatches(card,{...gpt,collection:'real'})).length,4);
  assert.equal(cards.filter(card=>promptCardMatches(card,{...gpt,collection:'template'})).length,4);

  const product=cards.filter(card=>promptCardMatches(card,{...gpt,scenario:'product'}));
  assert.equal(product.length,2);
  assert.deepEqual(product.map(card=>card.resultType),['real','template']);

  const realProducts=cards.filter(card=>promptCardMatches(card,{media:'all',model:'all',scenario:'product',collection:'real'}));
  assert.deepEqual(realProducts.map(card=>card.id).sort(),['matcha-latte-flatlay','perfume-water-splash','sneaker-exploded']);
});

test('static MP4 responses support MIME, byte ranges and HEAD while other static media keep their types',()=>{
  const mp4=resolve(assets,'594.mp4');
  const size=statSync(mp4).size;
  const bytes=readFileSync(mp4);
  const request=(rangeHeader,file=mp4,method='GET')=>staticFileResponse({
    file,
    size:statSync(file).size,
    name:'/media/prompt-examples/'+file.split('/').at(-1),
    method,
    rangeHeader,
  });

  const head=request(undefined,mp4,'HEAD');
  assert.equal(head.status,200);
  assert.equal(head.headers['Content-Type'],'video/mp4');
  assert.equal(head.headers['Accept-Ranges'],'bytes');
  assert.equal(head.headers['Content-Length'],size);
  assert.equal(head.range,null);

  const partial=request('bytes=0-99');
  assert.equal(partial.status,206);
  assert.equal(partial.headers['Content-Type'],'video/mp4');
  assert.equal(partial.headers['Content-Range'],`bytes 0-99/${size}`);
  assert.equal(partial.headers['Content-Length'],100);
  assert.deepEqual(bytes.subarray(partial.range.start,partial.range.end+1),bytes.subarray(0,100));

  const tailStart=size-17;
  const tail=request(`bytes=${tailStart}-`);
  assert.equal(tail.status,206);
  assert.equal(tail.headers['Content-Range'],`bytes ${tailStart}-${size-1}/${size}`);
  assert.deepEqual(bytes.subarray(tail.range.start,tail.range.end+1),bytes.subarray(tailStart));

  const rangedHead=request('bytes=10-19',mp4,'HEAD');
  assert.equal(rangedHead.status,206);
  assert.equal(rangedHead.headers['Content-Length'],10);
  assert.equal(rangedHead.range.start,10);

  const invalid=request(`bytes=${size}-`);
  assert.equal(invalid.status,416);
  assert.equal(invalid.headers['Content-Range'],`bytes */${size}`);
  assert.equal(invalid.headers['Content-Length'],0);

  const image=request(undefined,resolve(assets,'288.jpg'));
  assert.equal(image.status,200);
  assert.equal(image.headers['Content-Type'],'image/jpeg');
  assert.equal(image.headers['Content-Length'],statSync(resolve(assets,'288.jpg')).size);
  assert.equal(image.headers['Accept-Ranges'],undefined);
  const webp=request(undefined,resolve(assets,'fox-snow-forest.webp'),'HEAD');
  assert.equal(webp.status,200);
  assert.equal(webp.headers['Content-Type'],'image/webp');

  const missing=staticFileResponse({
    file:resolve('dist','does-not-exist.html'),
    size:0,
    name:'/does-not-exist/',
    method:'GET',
    success:false,
  });
  assert.equal(missing.status,404);
  assert.equal(missing.range,null);
});
