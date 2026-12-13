import {readdir,readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const domains=['lonemade.com','t2do.cc','lonemade.cn'];
const run=promisify(execFile);
const folder=new URL('../.runtime/review/',import.meta.url);

export async function indexStats(dir=folder){
 const names=(await readdir(dir).catch(()=>[])).filter(n=>/^google-index-\d{4}-\d\d-\d\d\.csv$/.test(n)).sort().reverse();
 const results={};
 for(const file of names.slice(0,2)){
   const lines=(await readFile(new URL(file,dir),'utf8').catch(()=>'')).split(/\r?\n/);
   for(const site of domains){
     const rows=lines.filter(line=>line.startsWith('"https://'+site+'/'));
     if(!rows.length)continue;
     const indexed=rows.filter(r=>/,"(?:Submitted and indexed|Indexed, not submitted in sitemap|Indexed|PASS)",/i.test(r)).length;
     if(results[site])results[site].delta=results[site].indexed-indexed;
     else results[site]={total:rows.length,indexed,date:file.slice(13,23),unknown:rows.filter(r=>r.includes(',"URL is unknown to Google",')).length};
   }
 }
 return results;
}

async function probe(site,host){
 const url='https://'+site+'/sitemap.xml';
 const args=['-fsS','--max-time','15',url];
 try{
   const {stdout}=host?await run('/usr/bin/ssh',['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=6','root@'+host,'curl',...args],{timeout:24000}):
     await run('/usr/bin/curl',args,{timeout:18000});
   const count=stdout.split('<loc>https://'+site+'/').length-1;
   return count||'地图异常';
 }catch(e){return ({6:'DNS',7:'连接失败',22:'HTTP 错误',28:'超时',35:'TLS',60:'证书',255:'探测机离线'})[e.code]||'探测失败'}
}
export async function runProbes(hosts){
 return Object.fromEntries(await Promise.all(domains.map(async site=>{
   const [local,global,cn]=await Promise.all([undefined,...hosts].map(h=>probe(site,h)));
   return [site,{local,global,cn,time:Date.now()}];
 })));
}
