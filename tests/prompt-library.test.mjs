import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  buildPromptLibrary,
  promptFamily,
  promptModels,
  promptSources,
} from '../content/prompt-library.mjs';
import { seedanceGuide } from '../content/seedance-guide.mjs';
import { seedance26Pages } from '../content/seedance-26.mjs';
import { selectModels } from '../src/lib/model-selection.mjs';

const languages=['en','zh-cn','fr','ru','ja','vi','zh-tw'];
const seed=JSON.parse(readFileSync('data/seed.json','utf8'));
const selected=selectModels(seed.models);
const publicModels=promptModels(selected);

test('prompt library unifies public models and prefers canonical direct routes',()=>{
  const grouped=promptModels([
    { id:'tj-happywan-720p', name:'HappyWan', kind:'video', direct:true, url:'https://www.eveapis.com/pricing/tj-happywan-720p' },
    { id:'happywan', name:'HappyWan', kind:'video', direct:true, url:'https://www.eveapis.com/pricing/happywan' },
    { id:'muse-video-20s', name:'Muse 2 (Muse Video)', kind:'video', direct:true, url:'https://www.eveapis.com/pricing/muse-video-20s' },
    { id:'muse-video-10s', name:'Muse 2 (Muse Video)', kind:'video', direct:true, url:'https://www.eveapis.com/pricing/muse-video-10s' },
    { id:'seedream-5.5-overseas', name:'Seedream 5.5', kind:'image', direct:true, url:'https://www.eveapis.com/pricing/seedream-5.5-overseas' },
    { id:'seedream-5.5', name:'Seedream 5.5', kind:'image', direct:true, url:'https://www.eveapis.com/pricing/seedream-5.5' },
    { id:'happywan', name:'HappyWan', kind:'image', direct:true, url:'https://www.eveapis.com/pricing/happywan-image' },
  ]);
  assert.deepEqual(grouped.filter(model=>model.name==='HappyWan').map(model=>[model.kind,model.id]),[['video','happywan'],['image','happywan']]);
  assert.deepEqual(grouped.filter(model=>model.name==='Muse 2 (Muse Video)').map(model=>model.id),['muse-video-10s']);
  assert.deepEqual(grouped.filter(model=>model.name==='Seedream 5.5').map(model=>model.id),['seedream-5.5']);
  assert.equal(grouped.find(model=>model.kind==='video'&&model.name==='HappyWan').url,'https://www.eveapis.com/pricing/happywan');
  assert.equal(new Set(grouped.map(model=>model.kind+'|'+model.name)).size,grouped.length);

  const names=publicModels.map(model=>model.kind+'|'+model.name);
  assert.equal(new Set(names).size,publicModels.length,`duplicate display names in ${publicModels.length} prompt models`);
  assert.deepEqual(publicModels.slice(0,2).map(model=>model.id),['seedance-2-6','seedance-2-6-flash']);
  assert.deepEqual(promptModels([]).map(model=>model.id),['seedance-2-6','seedance-2-6-flash'],'offline guide keeps its Seedance fallback');
  assert.deepEqual(promptModels([]).map(model=>new URL(model.url).pathname),[
    '/pricing/seedance-2-6-second-line-l',
    '/pricing/seedance-2-6-flash-second-line-l',
  ]);
  const retired=[
    {id:'seedance-2-6-second-line-v',name:'Seedance 2.6',kind:'video',direct:true,url:'https://www.eveapis.com/pricing/seedance-2-6-second-line-v'},
    {id:'seedance-2-6-flash-second-line-j',name:'Seedance 2.6 Flash',kind:'video',direct:true,url:'https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-j'},
  ];
  assert.deepEqual(promptModels(retired).filter(model=>model.id.startsWith('seedance-2-6')).map(model=>model.url),
    promptModels([]).map(model=>model.url));
  for(const model of publicModels) {
    assert(!model.name.includes('second-line'),`route suffix shown for ${model.id}`);
    assert(!model.name.includes('-third-line'),`route suffix shown for ${model.id}`);
  }
});

test('every language has native prompts with one entry per model and scenario',()=>{
  for(const language of languages){
    const library=buildPromptLibrary(selected,language);
    assert.equal(library.examples.length,publicModels.length*4);
    assert.equal(new Set(library.examples.map(example=>example.uid)).size,library.examples.length);
    for(const example of library.examples){
      assert.equal(example.slug,undefined,'prompt cards must not create story slugs');
      assert(example.prompt.length>140,`${language} ${example.uid} is too thin`);
      assert(example.note.length>15,`${language} ${example.uid} needs a useful note`);
      assert(example.inputs.length>0);
      assert(example.prompt.includes(Object.values(library.copy.fields)[0]+library.copy.colon));
      if(language!=='en') assert(!example.prompt.includes('Subject:'),`English field labels leaked into ${language}`);
    }
  }
});

test('the same prompt slot is written separately in each locale',()=>{
  for(const scenario of ['product','comics','social','world']){
    const prompts=languages.map(language=>buildPromptLibrary(selected,language).examples.find(example=>example.uid==='seedream-5.5--'+scenario).prompt);
    assert.equal(new Set(prompts).size,languages.length);
  }
});

test('Seedance includes text-only, first-frame and named-reference drafts',()=>{
  for(const language of languages){
    const library=buildPromptLibrary(selected,language);
    const textOnly=library.examples.find(example=>example.uid==='seedance-2-6--product');
    assert.equal(textOnly.mode,'none');
    assert(!textOnly.prompt.includes('@图片'));
    assert(!textOnly.prompt.includes('@视频'));

    const reference=library.examples.find(example=>example.uid==='seedance-2-6--social');
    assert.equal(reference.mode,'reference');
    assert(reference.prompt.includes('@图片1'));
    assert(reference.prompt.includes('@视频1'));
    assert(reference.inputs.some(input=>input.includes('@图片1')));
    assert(reference.inputs.some(input=>input.includes('@视频1')));

    const first=library.examples.find(example=>example.uid==='seedance-2-6--comics');
    assert.equal(first.mode,'first');
    assert(!first.prompt.includes('@图片'));
    assert(!first.prompt.includes('@视频'));
    assert(first.inputs.some(input=>input.length>25));
  }
});

test('fixed-duration models get no six-second instructions and unknown video is generic',()=>{
  const fixed={ id:'veo3.1-lite', name:'Veo 3.1 Lite', kind:'video', duration:null, rule:{kind:'video',fixedDuration:true,tiers:[]} };
  assert.equal(promptFamily(fixed),'veo');
  for(const language of languages){
    const example=buildPromptLibrary([fixed],language).examples.find(item=>item.uid==='veo3.1-lite--product');
    assert(!/0[–-]2|2[–-]4|4[–-]6|6\s?(?:s|sec|秒|s |giây)/i.test(example.prompt));
  }
  assert.equal(promptFamily({id:'unknown-video',name:'Unknown',kind:'video'}),'generic-video');
  assert.equal(promptFamily({id:'unknown-image',name:'Unknown',kind:'image'}),'generic-image');
  assert.notEqual(promptFamily({id:'seedream-5.5',kind:'image'}),promptFamily({id:'gpt-image-2',kind:'image'}));
  assert.notEqual(promptFamily({id:'midjourney',kind:'image'}),promptFamily({id:'gemini-3.1-flash-image',kind:'image'}));
});

test('seven language interfaces and before examples are localized and concise',()=>{
  const notes=languages.map(language=>buildPromptLibrary(selected,language).copy.languageNote);
  const befores=languages.map(language=>buildPromptLibrary(selected,language).copy.beforeProduct);
  assert.equal(new Set(notes).size,languages.length);
  assert.equal(new Set(befores).size,languages.length);
  for(let index=0;index<languages.length;index++){
    const language=languages[index];
    const library=buildPromptLibrary(selected,language);
    assert(library.copy.intro.length>30);
    assert(library.copy.languageNote.length>35);
    assert(library.copy.copyFailed.length>25);
    assert(library.copy.results(4).includes('4'));
    assert(library.copy.loadMore(4).includes('4'));
    if(language!=='en'){
      assert(!library.copy.languageNote.includes('prompts are English'));
      assert(!library.copy.beforeProduct.includes('premium tea jar'));
    }
  }
});

test('Seedance guide is localized, natural and source-linked',()=>{
  for(const language of languages){
    const studio=seedanceGuide(language,'studio');
    const tool=seedanceGuide(language,'tool');
    const docs=seedanceGuide(language,'docs');
    assert(studio.focus.length>45);
    assert(tool.focus.length>45);
    assert(docs.focus.length>45);
    assert.notEqual(studio.focus,tool.focus);
    assert.notEqual(tool.focus,docs.focus);
    assert(studio.anatomy.length>90);
    assert(studio.rolesPrompt.includes('@图片1'));
    assert(studio.rolesPrompt.includes('@视频1'));
    assert(studio.modeFirst.length>35);
    assert(studio.modeMulti.length>35);
    assert.equal(studio.workflow.length,4);
    assert(studio.testNote.length>25);
  }
  const zh=seedanceGuide('zh-cn','studio');
  assert(!/锚点|所给|冒称|没有作为/.test(JSON.stringify(zh)));
  assert.deepEqual(new Set(seedance26Pages.map(page=>page.site)),new Set(['studio','tool','docs']));
  assert.deepEqual(promptSources.map(source=>source.url),[
    'https://docs.byteplus.com/en/docs/ModelArk/seedance-2-6',
    'https://docs.volcengine.com/docs/ark/seedance-2-5-and-2-6?lang=zh',
    'https://runway.com/articles/how-to-use-seedance-2-6',
    'https://www.eveapis.com/docs/published/video-generation-api',
  ]);
});
