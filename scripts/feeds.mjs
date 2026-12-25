import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const clean=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
 .replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');

export async function feeds(site,root,paths){
 const base='https://'+site, cn=site==='lonemade.cn';
 const currency=cn?'CNY':'USD';
 const groups=new Map();
 for(const path of paths){
   const html=await readFile(resolve(root,'.'+path,'index.html'),'utf8');
   const lang=cn?'zh-cn':path.split('/')[1];
   if(!groups.has(lang))groups.set(lang,[]);
   const title=clean(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1]);
   const desc=clean(html.match(/<meta name="description" content="([^"]*)"/)[1]);
   const body=html.split('<main id="content">')[1].split('</main>')[0].replace(/<section class="shell (?:section|method)"[^>]*>[\s\S]*?<\/section>/g,'');
   const facts=[...body.matchAll(/<(h2|p|tr|li|pre)\b[^>]*>([\s\S]*?)<\/\1>/g)]
    .map(m=>clean(m[2].replace(/<\/(?:td|th)>/g,' | '))).filter(s=>s.length>8);
   const date=html.match(/property="article:published_time" content="([^"]+)"/)?.[1];
   groups.get(lang).push({url:base+path,title,desc,date,facts:[...new Set(facts)].filter(x=>x!==desc)});
 }
 const intro={
  'lonemade.com':'Compare AI video and image generation APIs by input, resolution, pricing, and workflow, with verified EVA API quotes.',
  't2do.cc':'Free cost calculators and public pricing datasets for AI video and image generation APIs, using verified EVA API quotes.',
  'lonemade.cn':'简体中文 AI 生视频与生图 API 接入教程与实战指南，示例基于 EVA API 公开目录与报价。'
 }[site];
 const brief=['# '+site,'',...(intro?['> '+intro,'']:[]),'- [Sitemap]('+base+'/sitemap.xml)','- [Full index]('+base+'/llms-full.txt)','- [Pricing snapshot]('+base+'/pricing.md)'];
 const full=['# '+site,'',...(intro?['> '+intro,'']:[]),'Source: '+base+' · EVA API prices are dated estimates in '+currency+'. Check current terms before use.'];
 if(!cn) for(const list of [brief,full]){
   list.push('- [Default rates, no reference inputs](https://t2do.cc/datasets/pricing.json)',
     '- [Daily rates in '+currency+'](https://t2do.cc/datasets/history.json)');
 }
 for(const [lang,pages] of groups){
   pages.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.url.localeCompare(b.url));
   const feed=base+(cn?'/':'/'+lang+'/')+'rss.xml';
   const heading='\n## '+lang+' · [RSS]('+feed+')\n';
   brief.push(heading);full.push(heading);
   for(const p of pages){
     const link='['+p.title+']('+p.url+')';
     if(cn||lang==='en'||p.url.endsWith('/'+lang+'/'))brief.push('- '+link+' — '+p.desc);
     full.push('### '+link,p.desc,...p.facts.map(x=>'- '+x),'');
   }
   const items=pages.filter(p=>p.date).map(p=>'<item><title>'+escape(p.title)+'</title><link>'+p.url+'</link><guid>'+p.url+'</guid><pubDate>'+new Date(p.date).toUTCString()+'</pubDate><description>'+escape(p.desc)+'</description></item>');
   const rss='<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>'+site+' · '+lang+'</title><link>'+base+(cn?'/':'/'+lang+'/')+'</link><language>'+lang+'</language><description>'+escape(pages.find(p=>p.url===base+(cn?'/':'/'+lang+'/')).desc)+'</description>'+items.join('\n')+'</channel></rss>';
   if(!cn)await writeFile(resolve(root,lang,'rss.xml'),rss);
   if(cn||lang==='en')await writeFile(resolve(root,'rss.xml'),rss);
 }
 await writeFile(resolve(root,'llms.txt'),brief.join('\n')+'\n');
 await writeFile(resolve(root,'llms-full.txt'),full.join('\n')+'\n');
}
