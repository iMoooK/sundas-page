import { estimateFresh } from './pricing.mjs';

export const seedanceIds=['seedance-2-5','seedance-2-5-flash','seedance-2-0','seedance-2-0-fast','seedance-2-0-mini'];

export function workedExample(mode, catalog, now=Date.now()) {
  const video=(id,count=1)=>({id,count,size:'720p',seconds:5});
  const image=count=>({id:'gemini-3.1-flash-image',count,size:'1K'});
  const cases={
    video:[video(seedanceIds[0])],
    image:[image(100)],
    compare:seedanceIds.map(id=>video(id)),
    comic:[image(24),video(seedanceIds[0],12)],
    commerce:[image(100),video(seedanceIds[0],20)],
  };
  const specs=cases[mode];
  if(!specs) return null;
  const rows=[];
  for(const spec of specs) {
    const model=catalog.models.find(entry=>entry.id===spec.id);
    const total=model ? estimateFresh(model,spec,now) : null;
    if(total===null || !model.direct || model.rule.unit!==(spec.seconds?'second':'image')) return null;
    rows.push({...spec,model,total,rate:model.rule.tiers.find(tier=>tier.size===spec.size).rate});
  }
  return {rows,total:mode==='comic'||mode==='commerce'?Number(rows.reduce((sum,row)=>sum+row.total,0).toFixed(7)):null,checkedAt:catalog.checkedAt};
}
