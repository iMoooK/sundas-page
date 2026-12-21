import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {prepareDiscovery,sitemapLocales} from '../scripts/discovery.mjs';

test('bilingual sitemap indexes keep every language URL and emit only matching child URLs',async()=>{
  assert.deepEqual(sitemapLocales,['en','zh-cn','fr','ru','ja','vi','zh-tw']);
  const root=await mkdtemp(join(tmpdir(),'sundas-sitemap-'));
  try{
    const paths=sitemapLocales.map(lang=>'/'+lang+'/');
    await prepareDiscovery('t2do.cc',root,paths);
    const index=await readFile(join(root,'sitemap-index.xml'),'utf8');
    assert.deepEqual([...index.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]),
      sitemapLocales.map(lang=>'https://t2do.cc/sitemap-'+lang+'.xml'));
    for(const lang of sitemapLocales){
      const child=await readFile(join(root,'sitemap-'+lang+'.xml'),'utf8');
      assert(child.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
      assert.deepEqual([...child.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]),['https://t2do.cc/'+lang+'/']);
    }
    await assert.rejects(()=>prepareDiscovery('t2do.cc',root,paths.filter(path=>!path.startsWith('/vi/'))),/Missing sitemap URLs/);
    await assert.rejects(()=>prepareDiscovery('t2do.cc',root,[...paths,paths[0]]),/Duplicate sitemap path/);
  }finally{await rm(root,{recursive:true,force:true});}
});

test('single-language domains keep the committed sitemap.xml URL',async()=>{
  const root=await mkdtemp(join(tmpdir(),'sundas-sitemap-cn-'));
  try{
    await mkdir(root,{recursive:true});
    await prepareDiscovery('lonemade.cn',root,['/','/insights/seedance-2-6/']);
    const xml=await readFile(join(root,'sitemap.xml'),'utf8');
    assert(xml.includes('<loc>https://lonemade.cn/</loc>'));
    assert(xml.includes('<loc>https://lonemade.cn/insights/seedance-2-6/</loc>'));
    await assert.rejects(()=>readFile(join(root,'sitemap-index.xml')),/ENOENT/);
  }finally{await rm(root,{recursive:true,force:true});}
});
