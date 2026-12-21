import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

export const sitemapLocales=['en','zh-cn','fr','ru','ja','vi','zh-tw'];
const sitemapLimit=50000;

export function contentHash(html){
  // A fresh sync timestamp or a different CSS asset is not an editorial update.
  const body=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || html;
  const core=body.replace(/<time\b[^>]*>[\s\S]*?<\/time>/g,'')
    .replace(/data-(?:quote-expiry|rates-until)="\d+"/g,'')
    .replace(/"checkedAt":"[^"]+"/g,'')
    .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g,'');
  const title=html.match(/<title>.*?<\/title>/)?.[0]||'';
  const description=html.match(/<meta name="description"[^>]*>/)?.[0]||'';
  return createHash('sha256').update(title+description+core).digest('hex');
}

export async function manifest(root,paths,prior={},day=new Date().toISOString().slice(0,10)){
  const result={};
  for(const path of paths){
    const html=await readFile(resolve(root,'.'+path,'index.html'),'utf8');
    const hash=contentHash(html);
    result[path]={hash,day:prior[path]?.hash===hash?prior[path].day:day};
  }
  return result;
}

export async function notify(site,db){
  const key=db.prepare('SELECT secret FROM discovery WHERE site=?').get(site)?.secret;
  if(!key) return;
  const {pages,submitted}=db.prepare('SELECT pages,submitted FROM discovery WHERE site=?').get(site);
  const current=JSON.parse(pages),previous=JSON.parse(submitted);
  const changes=[...new Set([...Object.keys(current),...Object.keys(previous)])]
    .filter(path=>current[path]?.hash!==previous[path]?.hash);
  if(!changes.length)return;
  const keyLocation='https://'+site+'/'+key+'.txt';
  const remote=await fetch(keyLocation,{signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!remote.ok||(await remote.text()).trim()!==key) throw Error('IndexNow ownership check failed');
  const urls=changes.slice(0,10000);
  const reply=await fetch('https://api.indexnow.org/indexnow',{
    method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:site,key,keyLocation,urlList:urls.map(path=>'https://'+site+path)}),
    signal:AbortSignal.timeout(15000),redirect:'error',
  });
  if(![200,202].includes(reply.status))throw Error('IndexNow HTTP '+reply.status);
  for(const path of urls){
    if(current[path])previous[path]=current[path];
    else delete previous[path];
  }
  db.prepare('UPDATE discovery SET submitted=? WHERE site=?').run(JSON.stringify(previous),site);
  return {count:urls.length,status:reply.status};
}

export async function prepareDiscovery(site,root,paths,db,secret){
  const prior=db?JSON.parse(db.prepare('SELECT pages FROM discovery WHERE site=?').get(site).pages):{};
  const pages=db?await manifest(root,paths,prior):{};
  if(paths.length>sitemapLimit) throw Error('Sitemap URL limit exceeded for '+site);
  if(new Set(paths).size!==paths.length) throw Error('Duplicate sitemap path for '+site);
  const header='<?xml version="1.0" encoding="UTF-8"?>\n';
  const namespace='xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
  const urlset=routes=>header+'<urlset '+namespace+'>\n'+routes.map(path=>{
    if(!/^\/[a-z0-9./_-]*$/i.test(path)) throw Error('Invalid sitemap path');
    const loc='https://'+site+path;
    if(loc.length>2048) throw Error('Sitemap URL is too long: '+path);
    return '<url><loc>'+loc+'</loc>'+(db?'<lastmod>'+pages[path].day+'</lastmod>':'')+'</url>';
  }).join('\n')+'\n</urlset>\n';
  await writeFile(resolve(root,'sitemap.xml'),urlset(paths));
  if(site!=='lonemade.cn'){
    const entries=[];
    for(const lang of sitemapLocales){
      const localized=paths.filter(path=>path.startsWith('/'+lang+'/'));
      if(!localized.length) throw Error('Missing sitemap URLs for '+site+'/'+lang);
      const name='sitemap-'+lang+'.xml';
      await writeFile(resolve(root,name),urlset(localized));
      entries.push('<sitemap><loc>https://'+site+'/'+name+'</loc></sitemap>');
    }
    await writeFile(resolve(root,'sitemap-index.xml'),header+'<sitemapindex '+namespace+'>\n'+entries.join('\n')+'\n</sitemapindex>\n');
  }
  if(secret) await writeFile(resolve(root,secret+'.txt'),secret);
  return pages;
}
