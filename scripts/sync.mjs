import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { EVA, links } from '../src/lib/catalog.mjs';
import { displayQuote, quoteRules } from '../src/lib/pricing.mjs';

const validId = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,140}$/;

const category = (row) => {
  const types = row.supported_endpoint_types ?? [];
  if (types.some(type => /video/.test(type)) || /(?:^|,)视频(?:按次|按秒)?(?:,|$)/.test(row.tags || '')) return 'video';
  if (types.some(type => /image|midjourney/.test(type)) || /(?:^|,)图片(?:,|$)/.test(row.tags || '')) return 'image';
  return null;
};

function checkSource(payload) {
  if (payload.success !== true || !Array.isArray(payload.data)) throw Error('Invalid EVA response');
  if (typeof payload.group_ratio?.default !== 'number') throw Error('Default-group multiplier unavailable');
}

export function normalize(payload, officialUrls, date = new Date()) {
  checkSource(payload);
  const listed = new Set(officialUrls);
  const vendors = new Map((payload.vendors || []).map(v => [v.id, v.name]));
  const seen = new Set();
  const models = [];
  for (const row of payload.data) {
    const kind = category(row);
    const id = row.model_name;
    if (!kind || !validId.test(id) || !row.enable_groups?.length || seen.has(id)) continue;
    seen.add(id);
    const modelUrl = EVA + '/pricing/' + encodeURIComponent(id);
    const sizes = row.billing_usage_schema?.resolution?.enum || [];
    const displaySizes = Array.from(new Set([
      ...sizes.filter(x => /^(?:\d{3,4}p|\d(?:\.\d)?k|480|512)$/i.test(String(x))),
      ...(row.description || '').match(/\b(?:[4-9]\d\dP|1[012]\d\dP|[1248]K)\b/gi) || [],
    ].map(x=>String(x).toUpperCase())));
    const description = row.description || '';
    const duration = /\b(\d+)\s*[–—~～-]\s*(\d+)\s*(?:整数)?秒/.exec(description);
    const modelTitle = (row.tags || '').split(',').find(t => t.startsWith('catalog-name='))?.slice(13);
    const name = modelTitle?.split(' · ')[0]?.trim();
    models.push({
      id, kind, name: name && !/\p{Script=Han}/u.test(name) ? name : id,
      vendor: vendors.get(row.vendor_id) || null,
      sizes: displaySizes,
      duration: duration ? duration.slice(1).map(Number) : null,
      preview: /首尾帧/.test(description),
      url: listed.has(modelUrl) ? modelUrl : links[kind],
      direct: listed.has(modelUrl),
      group: row.enable_groups.includes('default') ? 'default' : null,
      rule: quoteRules(row, payload.group_ratio.default),
      quote: displayQuote(row, payload.group_ratio.default),
      checkedAt: date.toISOString(),
    });
  }
  if (!models.some(x => x.kind === 'image') || !models.some(x => x.kind === 'video')) {
    throw Error('EVA response lacks one of the generation categories');
  }
  return { checkedAt: date.toISOString(), schema: 1, currency: 'CNY', models: models.sort((a,b)=>a.id.localeCompare(b.id)) };
}

async function getText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(18000), redirect:'error', headers:{ accept:'application/json, application/xml' } });
  if (!response.ok) throw Error('EVA source returned HTTP ' + response.status);
  return response.text();
}

export async function sync(destination = 'data/seed.json', inputs = {}) {
  const [pricingText, sitemapText] = await Promise.all([
    inputs.pricing ? readFile(inputs.pricing, 'utf8') : getText(links.source),
    inputs.sitemap ? readFile(inputs.sitemap, 'utf8') : getText(EVA + '/sitemap.xml'),
  ]);
  const urlList = [...sitemapText.matchAll(/<loc>(https:\/\/www\.eveapis\.com\/pricing\/[A-Za-z0-9_.-]+)<\/loc>/g)].map(x => x[1]);
  if (urlList.length < 20) throw Error('Unexpectedly small public pricing sitemap');
  const next = normalize(JSON.parse(pricingText), urlList, inputs.date ? new Date(inputs.date) : new Date());
  const previous = await readFile(destination, 'utf8').then(JSON.parse, error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (previous?.models?.length && ['image','video'].some(kind =>
    next.models.filter(m => m.kind === kind).length < previous.models.filter(m => m.kind === kind).length * 0.7)) {
    throw Error('Large catalog reduction. Published data retained');
  }
  await mkdir(dirname(destination), { recursive:true });
  await writeFile(destination + '.next', JSON.stringify(next, null, 2) + '\n');
  await rename(destination + '.next', destination);
  return next;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [destination, pricing, sitemap] = process.argv.slice(2);
  const next = await sync(destination, { pricing, sitemap });
  console.log('Verified', next.models.length, 'model and route entries.', next.models.filter(m=>m.rule).length, 'calculator rules.', next.models.filter(m=>m.quote).length, 'directory quotes.');
}
