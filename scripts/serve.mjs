import { crawlerCounter } from './traffic.mjs';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, realpath, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { domains, languageCodes } from './build.mjs';

const types={'.csv':'text/csv; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/markdown; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.mp4':'video/mp4','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
const values = /^[a-zA-Z0-9_./-]{1,155}$/;
const hosts = /^(?:[a-z0-9](?:[a-z0-9.-]{0,180}[a-z0-9])?)?$/i;

function rangeFor(header,size){
  if(typeof header!=='string') return null;
  const value=header.trim();
  if(!/^bytes=/i.test(value)) return null;
  const spec=value.slice(6).trim();
  if(spec.includes(',')) return null;
  const match=/^(\d*)-(\d*)$/.exec(spec);
  if(!match||(!match[1]&&!match[2])) return null;
  if(size<=0) return {unsatisfiable:true};
  let start;
  let end;
  if(!match[1]) {
    const suffix=Number(match[2]);
    if(!Number.isSafeInteger(suffix)||suffix<=0) return {unsatisfiable:true};
    start=Math.max(0,size-suffix);
    end=size-1;
  }else{
    start=Number(match[1]);
    end=match[2]?Number(match[2]):size-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||end<start) return {unsatisfiable:true};
    end=Math.min(end,size-1);
  }
  return {start,end};
}

export function staticFileResponse({file,size,name,method,rangeHeader,success=true}){
  const extension=extname(file).toLowerCase();
  const noCache=extension==='.html'||name.startsWith('/datasets/')||name==='/pricing.md';
  const rangeable=success&&extension==='.mp4';
  const range=rangeable?rangeFor(rangeHeader,size):null;
  const headers={
    'Content-Type':types[extension]||'application/octet-stream',
    'Content-Length':size,
    'Cache-Control':name.startsWith('/_astro/')?'public, max-age=31536000, immutable':noCache?'no-cache':'public, max-age=3600',
  };
  if(rangeable)headers['Accept-Ranges']='bytes';
  if(range?.unsatisfiable)return {status:416,headers:{...headers,'Content-Length':0,'Content-Range':`bytes */${size}`},range:null};
  if(range)return {
    status:206,
    headers:{...headers,'Content-Length':range.end-range.start+1,'Content-Range':`bytes ${range.start}-${range.end}/${size}`},
    range,
  };
  return {status:success?200:404,headers,range:null};
}

export async function serve({ domain, port, host='127.0.0.1', root, events, liveRoot }) {
  if(!domains.includes(domain)) throw Error('Unknown SITE_DOMAIN');
  if(events) await mkdir(resolve(events,'..'),{recursive:true});
  const database = events ? new DatabaseSync(events) : null;
  database?.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS day_events (
      day TEXT, site TEXT, page TEXT, lang TEXT, session TEXT, event TEXT,
      slot TEXT, model TEXT, via TEXT, PRIMARY KEY(day,site,page,lang,session,event,slot,model)
    );
  `);
  const add=database?.prepare('INSERT OR IGNORE INTO day_events VALUES (?,?,?,?,?,?,?,?,?)');
  const send=(res,status,body,extra={})=>{
    res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8',...extra});
    res.end(body);
  };
  const countCrawler=crawlerCounter(database,domain);
  const server=createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader('Strict-Transport-Security','max-age=31536000; includeSubDomains');
    res.setHeader('X-Frame-Options','SAMEORIGIN');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; img-src 'self' data:; media-src 'self'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'");
    try{
      const url=new URL(req.url,'http://localhost');
      if(url.pathname==='/healthz'&&req.method==='GET') {
        const target=liveRoot&&existsSync(liveRoot)?liveRoot:root;
        const health=await stat(resolve(target,'sitemap.xml')).then(s=>s.isFile(),()=>false);
        return send(res,health?200:503,health?'ok':'unavailable');
      }
      if(url.pathname.startsWith('/_events/')) {
        if(req.method!=='POST') return send(res,405,'Method not allowed',{Allow:'POST'});
        const event=url.pathname.split('/').at(-1);
        if(!['click','view','action'].includes(event)||!database) return send(res,404,'Not found');
        const origin=req.headers.origin;
        if (req.headers['sec-fetch-site']==='cross-site' || (origin&&origin!=='https://'+domain&&origin!==('http://'+req.headers.host))) return send(res,403,'Not allowed');
        if(/bot|crawler|spider|headless/i.test(req.headers['user-agent']||'')) return send(res,204,'');
        let body='';
        for await(const chunk of req) {
          body+=chunk;
          if (body.length>2048) return send(res,413,'Request too large');
        }
        const input=JSON.parse(body);
        if(!input||!values.test(input.page)||!values.test(input.lang)||!/^[-a-f0-9]{36}$/i.test(input.session)) return send(res,400,'Invalid event');
        const value=(value)=>typeof value==='string'&&values.test(value)?value:'';
        if(event==='action' && !['calculate','copy-code','share-budget','email','whatsapp','telegram','wechat','qq','download-prices','download-code'].includes(input.slot)) return send(res,400,'Invalid action');
        const via=typeof input.via==='string'&&hosts.test(input.via)?input.via:'';
        add.run(new Date().toISOString().slice(0,10),domain,input.page,input.lang,input.session,event,value(input.slot),value(input.model),via);
        return send(res,204,'');
      }
      if(!['GET','HEAD'].includes(req.method)) return send(res,405,'Method not allowed',{Allow:'GET, HEAD'});
      countCrawler(req,res,url.pathname);
      const name=decodeURIComponent(url.pathname);
      if(name.includes('\\')||name.includes('\0')) return send(res,400,'Invalid path');
      if(name==='/'&&domain!=='lonemade.cn') return send(res,308,'',{Location:'/en/'+url.search});
      const base=await realpath(liveRoot&&existsSync(liveRoot)?liveRoot:root);
      let file=resolve(base,'.'+name);
      if(!file.startsWith(base+sep)&&file!==base) return send(res,403,'Not allowed');
      const info=await stat(file).catch(()=>null);
      if(info?.isDirectory()){
        if(!name.endsWith('/')) return send(res,308,'',{Location:name+'/'+url.search});
        file=resolve(file,'index.html');
      }
      let detail=await stat(file).catch(()=>null);
      if(!detail&&liveRoot&&name.startsWith('/_astro/')){
        const previous=await realpath(resolve(liveRoot,'..','previous')).catch(()=>null);
        if(previous) {
          const asset=resolve(previous,'.'+name);
          const record=asset.startsWith(previous+sep) ? await stat(asset).catch(()=>null) : null;
          if(record?.isFile()) {file=asset;detail=record;}
        }
      }
      const success=Boolean(detail?.isFile()&&!name.endsWith('/404/'));
      if(!success && (name.startsWith('/_astro/') || name.startsWith('/media/'))) return send(res,404,'Not found');
      if(!success){
        const locale=name.split('/')[1];
        const localError=domain!=='lonemade.cn'&&Object.hasOwn(languageCodes,locale)?resolve(base,locale,'404/index.html'):null;
        file=localError&&existsSync(localError)?localError:resolve(base,'404.html');
        detail=await stat(file).catch(()=>null);
      }
      if(!detail) return send(res,404,'Not found');
      const response=staticFileResponse({file,size:detail.size,name,method:req.method,rangeHeader:req.headers.range,success});
      res.writeHead(response.status,response.headers);
      if(response.status===416)return res.end();
      if(req.method==='HEAD') return res.end();
      createReadStream(file,response.range?{start:response.range.start,end:response.range.end}:undefined).on('error',()=>res.destroy()).pipe(res);
    }catch{
      if(!res.headersSent) send(res,400,'Invalid request');
      else res.destroy();
    }
  });
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,host,ok)});
  console.log(domain,'listening on',host+':'+server.address().port);
  return server;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const domain=process.env.SITE_DOMAIN||'lonemade.com';
  const local = process.env.RELEASES_DIR;
  await serve({domain,port:Number(process.env.PORT||4321),host:process.env.BIND||'127.0.0.1',root:resolve(process.env.DIST_DIR||'dist',domain),events:process.env.EVENT_DB,liveRoot:local&&resolve(local,domain,'current')});
}
