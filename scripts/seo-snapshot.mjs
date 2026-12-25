#!/usr/bin/env node
// Read-only SEO/SSR snapshot of a built static site. Used to prove visual work
// did not change titles, canonicals, alternates, robots, structured data, or
// remove indexable body copy.
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';

const decode = value => value
  .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const clean = value => decode(String(value || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag)?.slice(2).find(Boolean) ?? null;

function extract(html) {
  const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || '';
  const main = body.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] || body;
  const meta = {};
  for (const tag of head.matchAll(/<meta\b[^>]*>/gi)) {
    const key = attr(tag[0], 'name') || attr(tag[0], 'property');
    if (key) meta[key.toLowerCase()] = attr(tag[0], 'content');
  }
  const links = tag => [...head.matchAll(new RegExp(`<link\\b[^>]*rel="${tag}"[^>]*>`, 'gi'))].map(m => m[0]);
  const alternates = Object.fromEntries(links('alternate').map(tag => [attr(tag, 'hreflang') || 'rss', attr(tag, 'href')]));
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map(m => {
    try { return JSON.parse(m[1]); } catch { return { unparsed: m[1] }; }
  });
  const headings = ['h1', 'h2', 'h3'].map(level => [...main.matchAll(new RegExp(`<${level}\\b[^>]*>([\\s\\S]*?)<\\/${level}>`, 'gi'))].map(m => clean(m[1])));
  const anchors = [...main.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)].map(m => decode(m[1]));
  const internal = [...new Set(anchors.filter(href => href.startsWith('/') && !href.startsWith('//')))].sort();
  const external = [...new Set(anchors.filter(href => href.startsWith('http')))].sort();
  let text = clean(main
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' '));
  return {
    title: clean(head.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || ''),
    lang: attr(html.match(/<html\b[^>]*>/i)?.[0] || '', 'lang'),
    description: meta.description || null,
    robots: meta.robots || null,
    canonical: attr(links('canonical')[0] || '', 'href'),
    alternates,
    og: Object.fromEntries(Object.entries(meta).filter(([key]) => key.startsWith('og:'))),
    twitter: Object.fromEntries(Object.entries(meta).filter(([key]) => key.startsWith('twitter:'))),
    meta,
    jsonLd,
    h1: headings[0], h2: headings[1], h3: headings[2],
    internalLinks: internal,
    externalLinks: external,
    text,
    textLength: text.length,
    htmlLength: html.length,
  };
}

export async function snapshot(directory) {
  const root = resolve(directory);
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name === 'index.html')
    .map(entry => resolve(entry.parentPath, entry.name));
  const pages = {};
  for (const file of files.sort()) {
    const path = '/' + relative(root, dirname(file)).split(sep).join('/');
    const route = path === '/' ? '/' : path.replace(/\/?$/, '/');
    pages[route] = extract(await readFile(file, 'utf8'));
  }
  return { pages };
}

function tokenCounts(text) {
  const counts = new Map();
  const segments = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+|[\p{L}\p{N}]+(?:[.,][\p{N}]+)*/gu;
  for (const [word] of text.toLowerCase().matchAll(segments)) {
    const parts = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+$/u.test(word)
      ? [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(word)].map(part => part.segment).filter(part => /[\p{L}\p{N}]/u.test(part))
      : [word];
    for (const part of parts) counts.set(part, (counts.get(part) || 0) + 1);
  }
  return counts;
}

async function compare(beforeFile, afterFile) {
  const before = JSON.parse(await readFile(beforeFile, 'utf8')).pages;
  const after = JSON.parse(await readFile(afterFile, 'utf8')).pages;
  const issues = [];
  const removed = Object.keys(before).filter(route => !(route in after));
  const added = Object.keys(after).filter(route => !(route in before));
  if (removed.length) issues.push({ type: 'removed_routes', routes: removed });
  if (added.length) issues.push({ type: 'added_routes', routes: added });
  const fields = ['title', 'lang', 'description', 'robots', 'canonical', 'og', 'jsonLd'];
  const strip = value => value.replace(/[\s\u200b\u200c\u200d\ufeff]+/g, '');
  for (const route of Object.keys(before).filter(route => route in after)) {
    const a = before[route], b = after[route];
    for (const field of fields) {
      if (JSON.stringify(a[field]) !== JSON.stringify(b[field])) issues.push({ type: `changed_${field}`, route, before: a[field], after: b[field] });
    }
    const alternates = Object.keys(a.alternates).filter(key => key !== 'rss');
    for (const key of alternates) {
      if (a.alternates[key] !== b.alternates[key]) issues.push({ type: 'changed_hreflang', route, key, before: a.alternates[key], after: b.alternates[key] });
    }
    if (strip(a.h1.join('')) !== strip(b.h1.join(''))) issues.push({ type: 'changed_h1', route, before: a.h1, after: b.h1 });
    // Compare lexical content, not markup: every word/number in the baseline
    // must still appear at least as often. Additive UI labels are allowed.
    const beforeTokens = tokenCounts(a.text);
    const afterTokens = tokenCounts(b.text);
    const missing = [];
    for (const [token, count] of beforeTokens) {
      const remaining = afterTokens.get(token) || 0;
      if (remaining < count) missing.push({ token, before: count, after: remaining });
    }
    if (missing.length) issues.push({ type: 'missing_body_tokens', route, missing: missing.slice(0, 12), total: missing.length });
    const lostInternal = a.internalLinks.filter(href => !b.internalLinks.includes(href));
    if (lostInternal.length) issues.push({ type: 'removed_internal_links', route, links: lostInternal });
  }
  const count = (pages, key) => Object.values(pages).reduce((sum, page) => sum + (typeof page[key] === 'number' ? page[key] : page[key].length), 0);
  const summary = {
    pagesBefore: Object.keys(before).length, pagesAfter: Object.keys(after).length,
    bodyCharactersBefore: count(before, 'textLength'), bodyCharactersAfter: count(after, 'textLength'),
    internalLinksBefore: count(before, 'internalLinks'), internalLinksAfter: count(after, 'internalLinks'),
    issueCount: issues.length, issues,
  };
  return summary;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const [command, first, second] = process.argv.slice(2);
  if (command === 'snapshot') {
    const result = await snapshot(first);
    await mkdir(dirname(resolve(second)), { recursive: true });
    await writeFile(second, JSON.stringify(result, null, 2));
    console.log(`Snapshotted ${Object.keys(result.pages).length} pages to ${second}`);
  } else if (command === 'compare') {
    const result = await compare(first, second);
    console.log(JSON.stringify(result, null, 2));
    if (result.issueCount) process.exitCode = 1;
  } else {
    console.error('Usage: seo-snapshot.mjs snapshot <dir> <out.json> | compare <before.json> <after.json>');
    process.exitCode = 2;
  }
}
