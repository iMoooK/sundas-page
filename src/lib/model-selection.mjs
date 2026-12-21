import { links } from './catalog.mjs';

// Model names stay stable when EVA changes a billing or provider route.
// Keep official variants such as Seedance Flash, Fast and Mini separate.
const families = [
  { match:/^seedance-2-6-flash(?:-|$)/, id:'seedance-2-6-flash', name:'Seedance 2.6 Flash', preferred:['seedance-2-6-flash-second-line-l'], requirePreferred:true },
  { match:/^seedance-2-6(?:-|$)/, id:'seedance-2-6', name:'Seedance 2.6', preferred:['seedance-2-6-second-line-l'], requirePreferred:true },
  { match:/^(?:doubao-)?seedance-2-5-flash(?:-|$)/, id:'seedance-2-5-flash', name:'Seedance 2.5 Flash', preferred:['seedance-2-5-flash-second-line-l'], requirePreferred:true },
  { match:/^seedance-2-5(?:-|$)/, id:'seedance-2-5', name:'Seedance 2.5', preferred:['seedance-2-5-second-line-l'], requirePreferred:true },
  { match:/^seedance-2-0-fast(?:-|$)/, id:'seedance-2-0-fast', name:'Seedance 2.0 Fast', preferred:['seedance-2-0-fast-second-line-l'], requirePreferred:true },
  { match:/^seedance-2-0-mini(?:-|$)/, id:'seedance-2-0-mini', name:'Seedance 2.0 Mini', preferred:['seedance-2-0-mini-second-line-l'], requirePreferred:true },
  { match:/^seedance-2-0(?:-|$)/, id:'seedance-2-0', name:'Seedance 2.0', preferred:['seedance-2-0-second-line-l'], requirePreferred:true },
  { match:/^happywan(?:-|$)/, id:'happywan', name:'HappyWan', preferred:['happywan'] },
  { match:/^h3-video(?:-|$)/, id:'h3-video', name:'MiniMax H3', preferred:['h3-video'] },
  { match:/^veo3\.1-lite(?:-|$)/, id:'veo3.1-lite', name:'Veo 3.1 Lite', preferred:['veo3.1-lite'] },
  { match:/^midjourney(?:-|$)/, id:'midjourney', name:'Midjourney V8.2', preferred:['midjourney'] },
  { match:/^gpt-image-2\.6(?:-|$)/, id:'gpt-image-2.6', name:'GPT Image 2.6', preferred:['gpt-image-2.6-sunburst','gpt-image-2.6','gpt-image-2.6-flare'] },
  { match:/^gpt-image-2\.5(?:-|$)/, id:'gpt-image-2.5', name:'GPT Image 2.5', preferred:['gpt-image-2.5-sunburst','gpt-image-2.5','gpt-image-2.5-flare'] },
];

const names = {
  'gemini-omni-1.2-flash':'Gemini Omni 1.2 Flash',
  'gpt-image-2':'GPT Image 2',
  'gpt-image-2-fast':'GPT Image 2 Fast',
  'veo3.1-fast':'Veo 3.1 Fast',
  'viduq4-preview':'Vidu Q4',
};

function identity(id) {
  return families.find(family=>family.match.test(id.replace(/^doubao-(?=seedance-)/,'')));
}

export function modelKey(id) {
  return identity(id)?.id || id;
}

export function requiredPricingRoute(id) {
  const family=identity(id);
  return family?.requirePreferred ? family.preferred[0] : null;
}

export function selectModels(routes) {
  const groups=new Map();
  for(const route of routes) {
    const id=modelKey(route.id);
    if(!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(route);
  }
  return [...groups].map(([id, candidates])=>{
    const family=identity(id);
    const preferred=family?.preferred.map(routeId=>candidates.find(x=>x.id===routeId)).find(Boolean);
    if(family?.requirePreferred && !preferred){
      return {id, name:family.name, kind:'video', rule:null, sizes:[], duration:null, direct:false, url:links.pricing};
    }
    const route=preferred || [...candidates].sort((a,b)=>
      Number(Boolean(b.rule))-Number(Boolean(a.rule)) ||
      Number(Boolean(b.group))-Number(Boolean(a.group)) ||
      Number(Boolean(b.direct))-Number(Boolean(a.direct)) ||
      a.id.localeCompare(b.id)
    )[0];
    const rule=route.rule;
    return {
      ...route, id, name:family?.name || names[id] || route.name,
      rule,
      sizes:rule ? rule.tiers.map(tier=>tier.size.toUpperCase()) : route.sizes,
      duration:rule?.kind==='video' ? (rule.fixedDuration ? null : [rule.min,rule.max]) : route.duration,
    };
  }).sort((a,b)=>a.name.localeCompare(b.name));
}
