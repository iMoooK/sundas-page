import {datasets} from './prices.mjs';
import {feeds} from "./feeds.mjs";
import {prepareDiscovery} from './discovery.mjs';
import {siteCurrency} from '../src/lib/currency.mjs';
import { cp, mkdir, mkdtemp, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const domains = ['lonemade.com','t2do.cc','lonemade.cn'];
export const languageCodes = { en:'en','zh-cn':'zh-Hans',fr:'fr',ru:'ru',ja:'ja',vi:'vi','zh-tw':'zh-Hant' };
const executable = fileURLToPath(new URL('../node_modules/.bin/astro',import.meta.url));


export async function htmlPaths(directory) {
  return (await readdir(directory, {recursive:true,withFileTypes:true}))
    .filter(file=>file.isFile()&&file.name==='index.html')
    .map(file=>{
      const path=file.parentPath.slice(directory.length).replaceAll('\\','/');
      return path ? path+'/' : '/';
    }).sort();
}

async function render(site, root, config) {
  await new Promise((ok, fail) => {
    const job=spawn(executable,['build'],{
      env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1',SITE_DOMAIN:site,OUT_DIR:root,...config},
      stdio:['ignore','pipe','pipe'],
    });
    let output='';
    job.stdout.on('data',chunk=>{output+=chunk});
    job.stderr.on('data',chunk=>{output+=chunk});
    job.on('error',fail);
    job.on('close',code=>code===0?ok():fail(new Error(output)));
  });
}

async function addSearchFiles(site,root) {
  const paths=(await htmlPaths(root)).filter(path=>!path.endsWith('/404/'));
  const origin='https://'+site;
  const isLocal=site==='lonemade.cn';
  await prepareDiscovery(site,root,paths);
  await feeds(site,root,paths);
  const sitemap=isLocal?'sitemap.xml':'sitemap-index.xml';
  await writeFile(resolve(root,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /_events/\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\n\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /_events/\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\n\nSitemap: '+origin+'/'+sitemap+'\n');
  if (!isLocal) {
    await writeFile(resolve(root,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/en/"><link rel="canonical" href="'+origin+'/en/"><title>'+site+'</title></head><body><a href="/en/">Continue to English</a></body></html>\n');
  }
  return paths;
}

export async function build(site, output, config = {}) {
  if(!domains.includes(site)) throw Error('Unsupported site '+site);
  const root=resolve(output);
  // Astro moves its generated assets using rename. Build next to its cache
  // before copying the completed output onto the server's persistent volume.
  const local=await mkdtemp(resolve('.eva-build-'));
  let stage;
  try{
    await render(site,local,config);
    await datasets(local,config,siteCurrency({domain:site}));
    const paths=await addSearchFiles(site,local);
    await mkdir(dirname(root),{recursive:true});
    stage=await mkdtemp(resolve(dirname(root),'.'+basename(root)+'-'));
    await cp(local,stage,{recursive:true});
    await rm(root,{recursive:true,force:true});
    await rename(stage,root);
    console.log(site+': '+paths.length+' localized content pages');
    return paths;
  }finally{
    await rm(local,{recursive:true,force:true});
    if(stage) await rm(stage,{recursive:true,force:true});
  }
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  for (const domain of domains) await build(domain, resolve(process.env.DIST_DIR||'dist',domain));
}
