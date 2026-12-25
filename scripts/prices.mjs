import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {modelKey,requiredPricingRoute,selectModels} from '../src/lib/model-selection.mjs';
import {links} from '../src/lib/catalog.mjs';
import {MAX_AGE_MS} from '../src/lib/pricing.mjs';
import { EXCHANGE_RATE } from '../src/lib/currency.mjs';

export function priceFingerprint(catalog){
  const models=selectModels(catalog.models).map(({checkedAt,...model})=>model).sort((a,b)=>a.id.localeCompare(b.id));
  return createHash('sha256').update(JSON.stringify([catalog.schema,catalog.currency,models])).digest('hex');
}

export function priceNeedsRelease(current,next){
  const age=Date.parse(next.checkedAt)-Date.parse(current?.checkedAt);
  return current?.fingerprint!==next.fingerprint || !Number.isFinite(age) || age>=MAX_AGE_MS/2;
}

export function snapshot(catalog,currency='CNY'){
  const rates=[];
  for(const m of selectModels(catalog.models)){
    if(!m.rule || !m.direct) continue;
    for(const tier of m.rule.tiers){
      if(!Number.isFinite(tier.rate)||tier.rate<=0) continue;
      const amount=currency==='USD'
        ? {usd:tier.rate/EXCHANGE_RATE}
        : {cny:tier.rate};
      rates.push({id:m.id,kind:m.kind,size:tier.size,
        unit:m.rule.outputsPerRequest?'request':m.rule.unit,
        outputs:m.rule.outputsPerRequest||1,...amount,
        minSeconds:m.rule.min??null,maxSeconds:m.rule.max??null,source:m.url});
    }
  }
  return {checkedAt:catalog.checkedAt,rates};
}

function publicSnapshot(day, currency) {
  return {
    ...day,
    currency,
    rates:(day.rates||[]).flatMap(rate=>{
      const field=currency==='USD'?'usd':'cny';
      const {cny:ignoredCny,usd:ignoredUsd,...rest}=rate;
      if(day.currency===currency&&Number.isFinite(rate[field])&&rate[field]>0){
        return [{...rest,[field]:rate[field]}];
      }
      const cny=Number.isFinite(rate.cny)?rate.cny:Number.isFinite(rate.usd)?rate.usd*EXCHANGE_RATE:NaN;
      if(!Number.isFinite(cny)||cny<=0)return [];
      return [{...rest,[field]:currency==='USD'?cny/EXCHANGE_RATE:cny}];
    }),
  };
}

export function recordPrices(db,catalog,now=Date.now()){
  db.exec('CREATE TABLE IF NOT EXISTS price_daily(day TEXT PRIMARY KEY, checked TEXT, data TEXT)');
  const stamp=Date.parse(catalog.checkedAt);
  if(!Number.isFinite(stamp)||stamp>now||now-stamp>MAX_AGE_MS)return;
  const entry=snapshot(catalog);
  if(!entry.rates.length)return;
  const day=new Date(stamp+8*3600000).toISOString().slice(0,10);
  db.prepare(`INSERT INTO price_daily VALUES(?,?,?) ON CONFLICT(day) DO UPDATE SET
    checked=excluded.checked,data=excluded.data WHERE excluded.checked>price_daily.checked`)
    .run(day,new Date(stamp).toISOString(),JSON.stringify(entry));
}

const csvCell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
function pricingMarkdown(current,meta,validUntil){
  const field=current.currency==='USD'?'usd':'cny';
  const lines=[
    '# AI video and image generation API pricing','',
    `Snapshot checked: ${current.checkedAt}. Valid until: ${validUntil}.`,
    `Currency: ${current.currency}. Source: ${meta.source}.`,
    `Basis: ${meta.basis}`,
    'Markdown prices are rounded to 6 decimals. Use pricing.json for exact values.','',
    'Machine-readable copies: [pricing.json](/datasets/pricing.json), [video-pricing.csv](/datasets/video-pricing.csv), [image-pricing.csv](/datasets/image-pricing.csv).','',
  ];
  for(const [kind,title] of [['video','Video models'],['image','Image models']]){
    const rows=current.rates.filter(r=>r.kind===kind);
    if(!rows.length) continue;
    lines.push(`## ${title}`,'','| Model | Size or tier | Unit | Price per unit | Min seconds | Max seconds | Source |','| --- | --- | --- | ---: | ---: | ---: | --- |');
    for(const r of rows){
      const unit=r.unit+(r.outputs>1?` (${r.outputs} outputs)`:'');
      lines.push(`| ${r.id} | ${r.size} | ${unit} | ${Number(r[field].toFixed(6))} ${current.currency} | ${r.minSeconds??''} | ${r.maxSeconds??''} | ${r.source} |`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
export async function datasets(root,config,currency='USD'){
  if(!['CNY','USD'].includes(currency))throw Error('Unsupported dataset currency');
  const folder=resolve(root,'datasets');
  await mkdir(folder,{recursive:true});
  const file=config.CATALOG_FILE||process.env.CATALOG_FILE||'data/seed.json';
  const current=publicSnapshot(snapshot(JSON.parse(await readFile(file,'utf8'))),currency);
  const storedHistory=config.PRICE_HISTORY_FILE?JSON.parse(await readFile(config.PRICE_HISTORY_FILE,'utf8')):[current];
  const history=storedHistory.map(day=>publicSnapshot(day,currency));
  const publicHistory=history.map(day=>({...day,rates:day.rates.filter(rate=>{
    const route=requiredPricingRoute(rate.id);
    return !route || (rate.id===modelKey(rate.id) && rate.source===links.pricing+'/'+route);
  })}));
  const meta={currency,basis:'Default group, no reference inputs. Only directly calculable models. Per-request rates cover the indicated outputs. Check source for terms.',source:'https://www.eveapis.com/pricing'};
  const validUntil=new Date(Date.parse(current.checkedAt)+MAX_AGE_MS).toISOString();
  await writeFile(resolve(folder,'pricing.json'),JSON.stringify({...meta,...current,validUntil})+'\n');
  await writeFile(resolve(root,'pricing.md'),pricingMarkdown(current,meta,validUntil));
  await writeFile(resolve(folder,'history.json'),JSON.stringify({...meta,period:'Last observation per Asia/Shanghai day, up to 90 observations',days:publicHistory})+'\n');
  for(const kind of ['image','video']){
    const field=currency==='USD'?'usd':'cny';
    const rows=['currency,checked_at_utc,model,size,unit,outputs_per_unit,'+field+'_per_unit_no_reference,min_seconds,max_seconds,source'];
    for(const r of current.rates.filter(r=>r.kind===kind)){
      rows.push([currency,current.checkedAt,r.id,r.size,r.unit,r.outputs,r[field],r.minSeconds,r.maxSeconds,r.source].map(csvCell).join(','));
    }
    await writeFile(resolve(folder,kind+'-pricing.csv'),rows.join('\r\n')+'\r\n');
  }
}
