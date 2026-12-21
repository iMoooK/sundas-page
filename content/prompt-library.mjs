import { promptCopy } from './prompt-library-copy.mjs';
import { realPromptExamples } from './prompt-examples.mjs';

export const promptSources = Object.freeze([
  { label:'BytePlus ModelArk · Seedance 2.6', url:'https://docs.byteplus.com/en/docs/ModelArk/seedance-2-6' },
  { label:'Volcengine ModelArk · Seedance 2.5 & 2.6', url:'https://docs.volcengine.com/docs/ark/seedance-2-5-and-2-6?lang=zh' },
  { label:'Runway · How to use Seedance 2.6', url:'https://runway.com/articles/how-to-use-seedance-2-6' },
  { label:'EVA API · Video generation API', url:'https://www.eveapis.com/docs/published/video-generation-api' },
]);

const scenarioOrder=['product','comics','social','world'];

const fallbackSeedance = [
  {
    id:'seedance-2-6', name:'Seedance 2.6', kind:'video', duration:[4,30], direct:true,
    url:'https://www.eveapis.com/pricing/seedance-2-6-second-line-l',
  },
  {
    id:'seedance-2-6-flash', name:'Seedance 2.6 Flash', kind:'video', duration:[4,30], direct:true,
    url:'https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-l',
  },
];

const retiredSeedance26Route = /^seedance-2-6(?:-flash)?-second-line-[vj]$/;

const featuredFirst = new Map([
  ['seedance-2-6', 0],
  ['seedance-2-6-flash', 1],
]);

function nameKey(kind, name) {
  return kind+'\u0000'+String(name || '').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
}

function routeRank(model) {
  const id=String(model.id || '');
  const url=String(model.url || '');
  return [
    /^tj[-_]/i.test(id)?1:0,
    model.direct===true || /^https:\/\/www\.eveapis\.com\/pricing\//.test(url)?0:1,
    model.rule?0:1,
    id.length,
    id,
  ];
}

function compareRank(a,b) {
  const left=routeRank(a);
  const right=routeRank(b);
  for(let index=0;index<left.length;index++) {
    if(left[index]===right[index]) continue;
    return left[index] < right[index] ? -1 : 1;
  }
  return 0;
}

export function promptModels(models) {
  const source=[...(Array.isArray(models)?models:[]),...fallbackSeedance];
  const groups=new Map();
  for(const raw of source) {
    if(!raw || !['image','video'].includes(raw.kind)) continue;
    const model={ ...raw, name:String(raw.name || raw.id || '').trim() || String(raw.id || '') };
    if(!model.id) continue;
    if(retiredSeedance26Route.test(model.id) || /\/seedance-2-6(?:-flash)?-second-line-[vj]$/.test(model.url || '')) continue;
    const key=nameKey(model.kind,model.name);
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(model);
  }
  return [...groups.values()]
    .map(candidates=>[...candidates].sort(compareRank)[0])
    .sort((a,b)=>{
      const left=featuredFirst.get(a.id);
      const right=featuredFirst.get(b.id);
      if(left!==undefined || right!==undefined) {
        if(left===undefined) return 1;
        if(right===undefined) return -1;
        return left-right;
      }
      return a.name.localeCompare(b.name,'en',{sensitivity:'base',numeric:true}) || a.id.localeCompare(b.id);
    });
}

function familyFor(model, mode='none') {
  const id=model.id;
  if(/^seedance-2-(?:5|6)(?:-|$)/.test(id)) {
    if(mode==='reference') return 'seedanceReference';
    if(mode==='first') return 'seedanceFirst';
    return 'seedanceText';
  }
  if(/^seedance(?:-|$)/.test(id)) return 'seedanceText';
  if(/^seedream/.test(id)) return 'seedream';
  if(/^gpt-image/.test(id)) return 'gpt-image';
  if(/^midjourney/.test(id)) return 'midjourney';
  if(/^gemini-omni/.test(id)) return 'gemini-video';
  if(/^gemini.*(?:banana|image)/.test(id)) return 'nano-banana';
  if(/^veo/.test(id)) return 'veo';
  if(/^h3-video|minimax|hailuo/.test(id)) return 'minimax';
  if(/^happywan|^wan/.test(id)) return 'wan';
  if(/^vidu/.test(id)) return 'vidu';
  if(/^muse-video/.test(id)) return 'muse';
  return model.kind==='video' ? 'generic-video' : 'generic-image';
}

export function promptFamily(model, mode='none') {
  if(!model || !['image','video'].includes(model.kind)) return 'generic-image';
  return familyFor(model,mode==='image'?'none':mode);
}

function modeFor(model, scenarioKey) {
  if(model.kind==='image') return 'image';
  if(/^seedance-2-(?:5|6)(?:-|$)/.test(model.id)) {
    if(scenarioKey==='social') return 'reference';
    if(scenarioKey==='comics') return 'first';
  }
  return 'none';
}

function inputCopy(copy, mode) {
  if(mode==='first') return [copy.firstInputs];
  if(mode==='reference') return [copy.refInputs];
  return [copy.noneInputs];
}

function modeCopy(copy, mode) {
  if(mode==='reference') return { label:copy.referenceMode, note:copy.referenceNote };
  if(mode==='first') return { label:copy.firstFrameMode, note:copy.firstFrameNote };
  if(mode==='image') return { label:copy.imageMode, note:copy.imageNote };
  return { label:copy.textVideoMode, note:copy.textVideoNote };
}

function promptLine(copy, label, value) {
  const clean=String(value).replace(/[.!?。！？]+$/u,'');
  return `${copy.fields[label]}${copy.colon}${clean}${copy.period}`;
}

function videoPrompt(copy, model, scenario, mode) {
  const family=familyFor(model,mode);
  const style=`${scenario.style}${copy.clauseJoin}${copy.families[family]}`;
  const sound=`${scenario.sound}${copy.clauseJoin}${copy.videoDirection.sound}`;
  return [
    promptLine(copy,'subject',scenario.subject),
    promptLine(copy,'action',scenario.action.join(copy.actionJoin)),
    promptLine(copy,'scene',scenario.scene),
    promptLine(copy,'style',style),
    promptLine(copy,'camera',copy.videoDirection.camera),
    promptLine(copy,'cuts',copy.videoDirection.cuts),
    promptLine(copy,'sound',sound),
  ].join('\n');
}

function imagePrompt(copy, model, scenario) {
  const family=familyFor(model,'image');
  const style=`${scenario.style}${copy.clauseJoin}${copy.families[family]}`;
  return [
    promptLine(copy,'subject',scenario.subject),
    promptLine(copy,'action',scenario.imageAction),
    promptLine(copy,'scene',scenario.scene),
    promptLine(copy,'style',style),
    promptLine(copy,'composition',copy.imageDirection.composition),
    promptLine(copy,'lighting',copy.imageDirection.lighting),
  ].join('\n');
}

export function buildPromptLibrary(models, lang) {
  const copy=promptCopy[lang];
  if(!copy) throw new Error('Unsupported prompt library language: '+lang);
  const selected=promptModels(models);
  const examples=[];
  for(const model of selected) {
    for(const scenarioKey of scenarioOrder) {
      const scenario=copy.scenarios[scenarioKey];
      const mode=modeFor(model,scenarioKey);
      const labels=modeCopy(copy,mode);
      const family=familyFor(model,mode);
      examples.push({
        uid:`${model.id}--${scenarioKey}`,
        model,
        media:model.kind,
        scenario:scenarioKey,
        family,
        mode,
        modeLabel:labels.label,
        note:labels.note,
        inputs:inputCopy(copy,mode),
        prompt:model.kind==='video'
          ? videoPrompt(copy,model,scenario,mode)
          : imagePrompt(copy,model,scenario),
      });
    }
  }
  const modelById=new Map(selected.map(model=>[model.id,model]));
  const realExamples=realPromptExamples.flatMap(example=>{
    const model=modelById.get(example.modelId);
    if(!model||model.kind!==example.media) return [];
    const source={...example.source};
    if(example.media==='video') {
      source.author={...example.source.author,role:copy.author};
      source.original={...example.source.original,label:copy.originalPost};
      source.repositoryLabel=copy.githubSource;
    }
    return [{
      ...example,
      uid:`real--${example.id}`,
      model,
      caption:copy.gallery[example.captionKey],
      modeLabel:example.media==='video'?copy.video:copy.image,
      source,
    }];
  });
  return {
    copy,
    models:selected,
    examples,
    realExamples,
    scenarioLabels:Object.fromEntries(scenarioOrder.map(key=>[key,copy[key]])),
  };
}
