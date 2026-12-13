import { recordPrices } from './prices.mjs';
import { mkdir, readFile, writeFile, rename, readdir } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { build, domains } from './build.mjs';
import { sync } from './sync.mjs';
import { verifySite } from './verify.mjs';
import { newsroom } from './newsroom.mjs';
import { prepareDiscovery, notify } from './discovery.mjs';
import { publish, rollback } from './releases.mjs';

const {values,args} = parseArgs({options:{watch:{type:'boolean'},offline:{type:'boolean'},rollback:{type:'string'},site:{type:'string'}},strict:true});
const requestedSites=(values.site||process.env.DEPLOY_SITES||domains.join(',')).split(',').map(site=>site.trim());
const siteFilter=[...new Set(requestedSites)];
if (!siteFilter.length||siteFilter.some(site=>!domains.includes(site))) throw Error('Unknown deployment site');
const state=resolve(process.env.STATE_DIR||'.runtime/state');
const releaseRoot=resolve(process.env.RELEASES_DIR||'.runtime/releases');
const catalogPath=resolve(state,'catalog.json');
const articlesPath=resolve(state,'stories.json');
const interval=Number(process.env.SYNC_INTERVAL_MINUTES||360)*60*1000;
if(!Number.isFinite(interval)||interval<60000||interval>7*86400000) throw Error('SYNC_INTERVAL_MINUTES is out of range');
await mkdir(state,{recursive:true});
const db=new DatabaseSync(resolve(state,'operations.sqlite'));
db.exec(`
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS lease (name TEXT PRIMARY KEY, owner TEXT, expiry INTEGER);
  CREATE TABLE IF NOT EXISTS runs (id TEXT, time TEXT, event TEXT, result TEXT, PRIMARY KEY(id,event));
  CREATE TABLE IF NOT EXISTS discovery (site TEXT PRIMARY KEY, secret TEXT, pages TEXT DEFAULT '{}', submitted TEXT DEFAULT '{}');
  CREATE TABLE IF NOT EXISTS ai_usage (day TEXT PRIMARY KEY, requests INTEGER NOT NULL);
`);
const id=randomUUID();
function log(event,result,run=id) {
  db.prepare('INSERT OR REPLACE INTO runs VALUES (?,?,?,?)').run(run,new Date().toISOString(),event,result);
  console.log(event,result);
}
function lock() {
  const now=Date.now();
  return db.prepare("INSERT INTO lease VALUES ('publish',?,?) ON CONFLICT(name) DO UPDATE SET owner=excluded.owner,expiry=excluded.expiry WHERE lease.expiry < ?").run(id,now+90000,now).changes===1;
}
async function withLock(action) {
  if(!lock()) throw Error('Another release job is active');
  const timer=setInterval(()=>db.prepare("UPDATE lease SET expiry=? WHERE owner=?").run(Date.now()+90000,id),25000);
  try{return await action();}
  finally{clearInterval(timer);db.prepare("DELETE FROM lease WHERE owner=?").run(id);}
}
async function readJSON(name, fallback) {
  return readFile(name,'utf8').then(JSON.parse,error=>{if(error.code!=='ENOENT') throw error;return fallback;});
}
async function atomicJSON(path,value){
  const next=path+'.'+randomUUID();
  await writeFile(next,JSON.stringify(value,null,2)+'\n');
  await rename(next,path);
}
async function sourceFingerprint(){
  const hash=createHash('sha256');
  const entries=(await Promise.all(['src','content','public'].map(async dir=>(await readdir(dir,{recursive:true,withFileTypes:true})).filter(x=>x.isFile()).map(x=>relative('.',resolve(x.parentPath,x.name)))))).flat().sort();
  for(const file of [...entries,'astro.config.mjs','package-lock.json','scripts/build.mjs','scripts/discovery.mjs','scripts/feeds.mjs','scripts/prices.mjs','scripts/update.mjs']){
    hash.update(file);
    hash.update(await readFile(file));
  }
  return hash.digest('hex');
}
async function update(run){
  return withLock(async()=>{
    const seed=await readJSON('data/seed.json',null);
    const prior=await readJSON(catalogPath,seed);
    let catalog=prior;
    if(!values.offline) {
      try{catalog=await sync(catalogPath);log('sync',String(catalog.models.length)+' verified entries',run);}
      catch(error){log('sync-error',error.message,run);}
    }
    if(!catalog) throw Error('Public model catalog unavailable');
    if(values.offline || catalog===prior) await atomicJSON(catalogPath,catalog);
    const historyPath=resolve(state,'price-history.json');
    if(siteFilter.includes('t2do.cc')){
      recordPrices(db,catalog);
      const days=db.prepare('SELECT data FROM price_daily ORDER BY day DESC LIMIT 90').all();
      await atomicJSON(historyPath,days.map(row=>JSON.parse(row.data)));
    }
    let existing=await readJSON(articlesPath,[]);
    if(!values.offline && catalog!==prior){
      try{
        await newsroom({catalog,existing,sites:siteFilter,db,state,log:(event,result)=>log(event,result,run)});
      }catch(error){log('editor-held-'+(process.env.EDITOR_RETRY||siteFilter.join(',')),error instanceof SyntaxError?'Invalid editor configuration':error.message.slice(0,120),run);}
    }
    await atomicJSON(articlesPath,existing);
    const source=await sourceFingerprint();
    const errors=[];
    for(const site of siteFilter) {
      try {
        db.prepare('INSERT OR IGNORE INTO discovery(site,secret) VALUES (?,?)').run(site,randomUUID().replaceAll('-',''));
        const {secret}=db.prepare('SELECT secret FROM discovery WHERE site=?').get(site);
        const fingerprint=createHash('sha256').update(JSON.stringify([source,secret,catalog,existing.filter(story=>story.site===site)])).digest('hex');
        let pages;
        const released=await publish({
          root:releaseRoot,site,fingerprint,
          render:async(site,path)=>{
            const paths=await build(site,path,{CATALOG_FILE:catalogPath,STORIES_FILE:articlesPath,PRICE_HISTORY_FILE:historyPath});
            pages=await prepareDiscovery(site,path,paths,db,secret);
          },
          verify:verifySite,
        });
        if(pages) db.prepare('UPDATE discovery SET pages=? WHERE site=?').run(JSON.stringify(pages),site);
        log(site,JSON.stringify(released),run);
        if(!values.offline && process.env.INDEXNOW_ENABLED==='1'){
          try{
            const status=await notify(site,db);
            log('indexnow-'+site,status?JSON.stringify(status):'unchanged',run);
          }catch(error){log('indexnow-'+site,error.message,run);}
        }
      }catch(error){errors.push(site);log(site,'held: '+error.message.slice(-1800),run);}
    }
    if(errors.length) throw Error('Release failure: '+errors.join(', '));
  });
}
if(values.rollback) await withLock(async()=>console.log('Restored',values.rollback,await rollback(releaseRoot,values.rollback)));
else if(values.watch) {
  let stopping=false;
  let timer;
  process.on('SIGTERM',()=>{stopping=true;clearTimeout(timer);});
  process.on('SIGINT',()=>{stopping=true;clearTimeout(timer);});
  const run=async()=>{
    try{await update(randomUUID());}catch(error){console.error(error.message);}
    if(!stopping) timer=setTimeout(run,interval);
  };
  // A deployment restart must not trigger an extra paid writing cycle.
  const latest=db.prepare("SELECT max(time) ts FROM runs WHERE event='sync'").get().ts;
  const remaining=Date.parse(latest)+interval-Date.now();
  if(remaining>0 && remaining<=interval) timer=setTimeout(run,remaining);
  else await run();
} else await update(randomUUID());
