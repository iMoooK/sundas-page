import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { domains, languageCodes, htmlPaths } from './build.mjs';
const minimum = { 'lonemade.com':105,'t2do.cc':49,'lonemade.cn':11 };

export async function verifySite(site, folder) {
  const root=resolve(folder);
  const bilingual=site!=='lonemade.cn';
  const routes=(await htmlPaths(root)).filter(x=>(!bilingual||x!=='/')&&!x.endsWith('/404/'));
  assert(routes.length>=minimum[site], 'Incomplete page list for '+site);
  const routeSet=new Set(routes);
  const origin='https://'+site;
  const sitemap=await readFile(resolve(root,'sitemap.xml'),'utf8');
  const robots=await readFile(resolve(root,'robots.txt'),'utf8');
  assert(robots.includes('OAI-SearchBot'));
  assert.deepEqual([...robots.matchAll(/^Sitemap:\s+(\S+)$/gm)].map(m=>m[1]),[
    origin+(bilingual?'/sitemap-index.xml':'/sitemap.xml'),
  ]);
  const listed=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(listed.length,routes.length);
  if(bilingual){
    const index=await readFile(resolve(root,'sitemap-index.xml'),'utf8');
    const childMaps=[...index.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
    assert.deepEqual(childMaps.sort(),Object.keys(languageCodes).map(lang=>origin+'/sitemap-'+lang+'.xml').sort());
    for(const lang of Object.keys(languageCodes)){
      const file='sitemap-'+lang+'.xml';
      const xml=await readFile(resolve(root,file),'utf8');
      assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),listed.filter(url=>url.startsWith(origin+'/'+lang+'/')));
    }
  }
  // Validate that every published page can be reached through real HTML links.
  const graph=new Map();
  const assetChecks=new Set();
  for(const route of routes) {
    const content=await readFile(resolve(root,'.'+route,'index.html'),'utf8');
    assert(content.includes('<h1'),route+' needs an H1');
    assert(content.includes('rel="canonical" href="'+origin+route+'"'), 'Wrong canonical '+route);
    assert(listed.includes(origin+route),route+' missing from sitemap');
    assert(!/name="robots"[^>]*noindex/i.test(content),'Noindex on '+route);
    const [,locale,...suffix]=route.split('/');
    assert(content.includes('<html lang="'+(bilingual?languageCodes[locale]:'zh-Hans')+'"'), 'Wrong document language '+route);
    const alternates = [...content.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
    assert.equal(alternates.length,bilingual?8:0,'Incorrect language alternates '+route);
    if(bilingual) for(const [key,code] of Object.entries(languageCodes)){
      const alternate='/'+key+'/'+suffix.join('/');
      assert(routeSet.has(alternate),'Missing translation '+alternate);
      assert(alternates.some(x=>x[1]===code&&x[2]===origin+alternate),'Incorrect alternate '+alternate);
    }
    const references=[...content.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
    graph.set(route,[]);
    for(const ref of references) {
      if(ref.startsWith('/')) {
        const path=new URL(ref,origin).pathname;
        if(site==='t2do.cc' && /^\/datasets\/(?:video-pricing\.csv|image-pricing\.csv|pricing\.json|history\.json)$/.test(path)){
          assetChecks.add(path);
          continue;
        }
        graph.get(route).push(path);
        assert(routeSet.has(path),'Missing internal link '+path+' from '+route);
      }
      if(ref.includes('utm_campaign=eva_generation')) {
        const url=new URL(ref);
        assert.equal(url.origin,'https://www.eveapis.com');
        assert.equal(url.searchParams.get('utm_source'),site);
      }
    }
    const brandAssets='/brand/'+site+'/';
    const brandReferences=[...content.matchAll(/(?:src|href)="(\/brand\/[^"]+)"/g)].map(m=>m[1]);
    for(const file of ['logo.svg','favicon.svg','favicon.ico','apple-touch-icon.png']) {
      assert(brandReferences.includes(brandAssets+file), 'Missing brand asset '+file+' on '+route);
    }
    assert(brandReferences.every(asset=>asset.startsWith(brandAssets)), 'Cross-site brand asset on '+route);
    assert(!content.includes('href="/mark.svg"'), 'Old favicon on '+route);
    for(const m of content.matchAll(/(?:src|href)="(\/(?:brand|media|_astro)\/[^"]+)"/g)) assetChecks.add(m[1]);
  }
  const reachable=new Set([bilingual?'/en/':'/']);
  for(const route of reachable)for(const link of graph.get(route)||[])reachable.add(link);
  const orphans=routes.filter(route=>!reachable.has(route));
  assert(!orphans.length,'Unlinked pages on '+site+' '+orphans.slice(0,10).join(', '));
  for(const asset of assetChecks) await access(resolve(root,'.'+asset));
  await access(resolve(root,'404.html'));
  if(bilingual) for(const [locale,lang] of Object.entries(languageCodes)){
    const errorPage=await readFile(resolve(root,locale,'404','index.html'),'utf8');
    assert(errorPage.includes('<html lang="'+lang+'"')&&errorPage.includes('name="robots" content="noindex"'));
  }
  console.log('Verified',site,routes.length,'pages and their navigation, alternates, canonicals and assets');
  return routes.length;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  for (const site of domains) await verifySite(site,resolve(process.env.DIST_DIR||'dist',site));
}
