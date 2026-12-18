import { crawlerCounter } from './traffic.mjs';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, realpath, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { domains, languageCodes } from './build.mjs';

const types={'.csv':'text/csv; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon','.webp':'image/webp','.png':'image/png','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
const values = /^[a-zA-Z0-9_./-]{1,155}$/;
const hosts = /^(?:[a-z0-9](?:[a-z0-9.-]{0,180}[a-z0-9])?)?$/i;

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
      const success=detail?.isFile()&&!name.endsWith('/404/');
      if(!success && (name.startsWith('/_astro/') || name.startsWith('/media/'))) return send(res,404,'Not found');
      if(!success){
        const locale=name.split('/')[1];
        const localError=domain!=='lonemade.cn'&&Object.hasOwn(languageCodes,locale)?resolve(base,locale,'404/index.html'):null;
        file=localError&&existsSync(localError)?localError:resolve(base,'404.html');
        detail=await stat(file).catch(()=>null);
      }
      if(!detail) return send(res,404,'Not found');
      const noCache=extname(file)==='.html'||name.startsWith('/datasets/');
      res.writeHead(success?200:404,{
        'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':detail.size,
        'Cache-Control':name.startsWith('/_astro/')?'public, max-age=31536000, immutable':noCache?'no-cache':'public, max-age=3600',
      });
      if(req.method==='HEAD') return res.end();
      createReadStream(file).on('error',()=>res.destroy()).pipe(res);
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
