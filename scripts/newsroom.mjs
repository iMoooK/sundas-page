import {intervalDays} from './cadence.mjs';
import {briefFor,relatedTitles,overlaps} from './briefs.mjs';
import {recovery} from '../content/seedance-recovery.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {selectModels} from '../src/lib/model-selection.mjs';
import {storySignature,textProvider,writeFeature} from './editor.mjs';
import {assertStoriesPublishable,editorialStorySlug} from '../src/lib/story-routes.mjs';

const day=86400000;
const localDay=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);

function interest(site){
  if(!process.env.EDITOR_EVENTS)return new Map();
  let events;
  try {
    events=new DatabaseSync(process.env.EDITOR_EVENTS,{readOnly:true});
    const rows=events.prepare("SELECT model,count(distinct session) n FROM day_events WHERE site=? AND day>=date('now','-27 days') AND event='click' AND model!='' GROUP BY model").all(site);
    return new Map(rows.map(r=>[r.model,r.n]));
  }catch{return new Map();}
  finally{events?.close();}
}

function night(){
  const hour=(new Date().getUTCHours()+8)%24;
  return hour>=20||hour<7;
}

function metered(db,provider,site,cap){
  return async(messages,max,stage)=>{
    if(!night())throw Error('Outside DeepSeek off-peak window');
    const date=localDay(),month=date.slice(0,7);
    if(db.prepare('SELECT 1 FROM editor_stop WHERE month=? AND site=?').get(month,site))throw Error('Monthly editorial allowance exhausted');
    const count=db.prepare('SELECT requests FROM ai_usage WHERE day=?').get(date)?.requests||0;
    const limit=Number(process.env.AI_MAX_REQUESTS_PER_DAY||6);
    if(!Number.isInteger(limit)||limit<1||limit>100||count>=limit)throw Error('Daily request cap');
    // CNY millionths. Peak uncached Flash price, conservative byte ceiling plus overhead.
    const reserve=(Buffer.byteLength(JSON.stringify(messages))+1024)*2+max*8;
    const used=db.prepare('SELECT sum(reserved) n FROM editorial_spend WHERE site=? AND month=?').get(site,month).n||0;
    if(used+reserve>Math.floor(cap*1e6)){
      db.prepare('INSERT OR IGNORE INTO editor_stop VALUES (?,?)').run(month,site);
      throw Error('Monthly editorial allowance exhausted');
    }
    const entry=db.prepare('INSERT INTO editorial_spend VALUES (?,?,?)').run(site,month,reserve);
    db.prepare('INSERT INTO ai_usage VALUES (?,1) ON CONFLICT(day) DO UPDATE SET requests=requests+1').run(date);
    return provider(messages,max,usage=>{
      const input=usage?.prompt_tokens, output=usage?.completion_tokens;
      if(!Number.isSafeInteger(input)||!Number.isSafeInteger(output)||input<=0||output<0)return;
      // Beijing off-peak CNY per million tokens, ignore cache discounts.
      // completion_tokens already includes reasoning; keep only the count for monitoring.
      const reasoning=usage?.completion_tokens_details?.reasoning_tokens;
      db.prepare('INSERT INTO editor_usage VALUES (?,?,?,?)').run(site,new Date().toISOString(),stage,Number.isSafeInteger(reasoning)?reasoning:null);
      const cost=input+4*output;
      db.prepare('UPDATE editorial_spend SET reserved=? WHERE rowid=?').run(cost,entry.lastInsertRowid);
      if(cost>reserve)db.prepare('INSERT OR IGNORE INTO editor_stop VALUES (?,?)').run(month,site);
    },stage);
  };
}

export async function newsroom({catalog,existing,sites,db,state,log}){
  if(!night())return;
  const env={...process.env};
  const file=resolve(state,'deepseek.json');
  const config=await readFile(file,'utf8').then(JSON.parse,e=>{if(e.code!=='ENOENT')throw e;return null});
  if(config)Object.assign(env,{AI_ENABLED:config.enabled?'1':'0',AI_BASE_URL:'https://api.deepseek.com',AI_MODEL:'deepseek-flash',AI_API_KEY:config.key,AI_MAX_OUTPUT_TOKENS:'8000'});
  const provider=textProvider(env);
  if(!provider)return;
  db.exec(`CREATE TABLE IF NOT EXISTS editor_usage(site TEXT, at TEXT, stage TEXT, reasoning_tokens INTEGER);
    CREATE TABLE IF NOT EXISTS editor_stop(month TEXT,site TEXT,PRIMARY KEY(month,site));
    CREATE TABLE IF NOT EXISTS editorial_spend(site TEXT,month TEXT,reserved INTEGER);
    CREATE TABLE IF NOT EXISTS editor_attempt(site TEXT,model TEXT,attempt INTEGER,PRIMARY KEY(site,model));
    CREATE TABLE IF NOT EXISTS editor_drafts(site TEXT,model TEXT,version TEXT,body TEXT,updated INTEGER,PRIMARY KEY(site,model));
    CREATE TABLE IF NOT EXISTS editor_seen(site TEXT,model TEXT,first_seen INTEGER,PRIMARY KEY(site,model));`);
  const models=selectModels(catalog.models).filter(m=>m.direct&&m.sizes.length&&m.name);
  const now=Date.now();
  db.prepare('DELETE FROM editor_drafts WHERE updated<?').run(now-30*day);
  const cap=Math.min(10,Number(config?.monthlyCny??env.AI_MONTHLY_CNY??0))/3;
  if(!Number.isFinite(cap)||cap<=0)throw Error('No monthly writing allowance');
  const month=localDay().slice(0,7);
  const queue=[];
  for(const site of sites){
    if(db.prepare('SELECT 1 FROM editor_stop WHERE month=? AND site=?').get(localDay().slice(0,7),site))continue;
    if(process.env.EDITOR_RETRY&&process.env.EDITOR_RETRY!==site)continue;
    const stories=existing.filter(s=>s.site===site);
    const last=Math.max(0,...stories.map(s=>Date.parse(s.modified||s.published)));
    const monthSpent=db.prepare('SELECT coalesce(sum(reserved),0) n FROM editorial_spend WHERE site=? AND month=?').get(site,month).n/1e6;
    const published=stories.filter(s=>new Date(Date.parse(s.modified||s.published)+8*3600000).toISOString().startsWith(month)).length;
    const spacing=intervalDays(site,now,cap,monthSpent,published);
    const clicks=interest(site);
    const started=db.prepare('SELECT count(*) n FROM editor_seen WHERE site=?').get(site).n;
    const recent=db.prepare('SELECT max(attempt) n FROM editor_attempt WHERE site=?').get(site).n||0;
    for(const model of models){
      db.prepare('INSERT OR IGNORE INTO editor_seen VALUES (?,?,?)').run(site,model.id,started?now:0);
      if(model.id===recovery.modelId)continue;
      const old=stories.find(s=>s.modelId===model.id);
      const version=JSON.stringify(['depth-v2',storySignature(model),model.name,model.rule?.unit,model.rule?.reference,old?.modified]);
      const pending=db.prepare('SELECT body FROM editor_drafts WHERE site=? AND model=? AND version=?').get(site,model.id,version);
      const changed=old&&old.signature!==storySignature(model);
      const age=old?(now-Date.parse(old.modified||old.published))/day:0;
      if(old&&!changed&&age<60)continue;
      if((now-recent<day*0.95&&process.env.EDITOR_RETRY!==site)||(!changed&&now-last<day*(spacing-0.05)))continue;
      const attempt=db.prepare('SELECT attempt FROM editor_attempt WHERE site=? AND model=?').get(site,model.id)?.attempt||0;
      if(!pending&&now-attempt<day*6.9&&process.env.EDITOR_RETRY!==site)continue;
      const fresh=now-db.prepare('SELECT first_seen FROM editor_seen WHERE site=? AND model=?').get(site,model.id).first_seen<14*day;
      const score=(pending?800:0)+(changed?500:fresh?200:old?80:0)+Math.min(clicks.get(model.id)||0,30)
        +(/^(seedance|happywan|veo|gpt-image|gemini-3|seedream)/.test(model.id)?20:0)
        +(['gpt-image-2-fast','gemini-3.1-flash-image','seedance-2-0-fast','seedance-2-5-flash'].includes(model.id)?12:0)
        +(model.kind===(stories.length%2?'image':'video')?35:0)+(model.rule?10:0)+(model.id==='seedance-2-5'?15:0);
      if(site==='t2do.cc'&&!model.rule)continue;
      queue.push({site,model,old,stories,last,score,recent,version,cache:pending?JSON.parse(pending.body):{}});
    }
  }
  queue.sort((a,b)=>a.recent-b.recent||a.last-b.last||b.score-a.score);
  const chosen=queue[0];
  if(!chosen)return;
  const {site,model,old,stories,version,cache}=chosen;
  const spent=db.prepare('SELECT requests FROM ai_usage WHERE day=?').get(localDay())?.requests||0;
  const completed=Object.keys(cache.draft||{}).length;
  const needed=(cache.draft?.['zh-cn']?0:2)+(site==='lonemade.cn'?0:1+7-Math.max(1,completed));
  if(spent+needed>Number(env.AI_MAX_REQUESTS_PER_DAY||6))return;
  db.prepare('INSERT OR REPLACE INTO editor_attempt VALUES (?,?,?)').run(site,model.id,now);
  const request=metered(db,provider,site,cap);
  const save=value=>db.prepare('INSERT OR REPLACE INTO editor_drafts VALUES (?,?,?,?,?)')
    .run(site,model.id,version,JSON.stringify(value),Date.now());
  const brief=cache.brief??=briefFor(site,model,stories,old);
  const previousTitles=await relatedTitles(site,existing,old);
  const slug=old?.slug||editorialStorySlug(site,model.id,existing);
  const article=await writeFeature({site,model,old,slug,request,cache,save,previousTitles,brief});
  const body=article.translations['zh-cn'].paragraphs.join('');
  if(existing.some(s=>s!==old&&overlaps(body,s.translations['zh-cn'].paragraphs.join('')))){
    db.prepare('DELETE FROM editor_drafts WHERE site=? AND model=?').run(site,model.id);
    throw Error('Body too similar to existing story');
  }
  if(stories.some(s=>s!==old&&s.translations['zh-cn'].title===article.translations['zh-cn'].title))throw Error('Duplicate story title');
  const candidate=existing.map(story=>story===old?article:story);
  if(!old)candidate.push(article);
  assertStoriesPublishable(site,candidate);
  existing.splice(0,existing.length,...candidate);
  db.prepare('DELETE FROM editor_drafts WHERE site=? AND model=?').run(site,model.id);
  log('editor-'+site,(old?'revised ':'new ')+article.slug);
}
