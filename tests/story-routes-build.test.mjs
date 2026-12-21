import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { build } from '../scripts/build.mjs';
import { verifySite } from '../scripts/verify.mjs';

test('production build keeps the static tutorial and publishes the legacy timeout draft at its stable route', async () => {
  const root = await mkdtemp(resolve(tmpdir(), 'sundas-story-routes-'));
  try {
    const stories = resolve(root, 'stories.json');
    const output = resolve(root, 'dist');
    await writeFile(stories, JSON.stringify([{
      site: 'lonemade.cn',
      slug: 'insights/seedance-2-6',
      modelId: 'seedance-2-6',
      kind: 'video',
      published: '2026-12-18T00:00:00.000Z',
      modified: '2026-12-18T00:00:00.000Z',
      translations: {
        'zh-cn': {
          title: 'Seedance 2.6 提交超时后怎么排查原任务',
          summary: '从原提交记录找出任务编号，再查询任务并下载，避免重复提交。',
          headings: ['先核对原请求'],
          paragraphs: ['保留稿件校验标记：先核对原请求，不要立即重新提交同一个任务。'],
        },
      },
    }]));

    const paths = await build('lonemade.cn', output, { STORIES_FILE: stories });
    await verifySite('lonemade.cn', output);
    assert(paths.includes('/insights/seedance-2-6/'));
    assert(paths.includes('/insights/seedance-2-6-submit-timeout/'));

    const tutorial = await readFile(resolve(output, 'insights/seedance-2-6/index.html'), 'utf8');
    assert(tutorial.includes('Seedance 2.6 API 接入教程'));
    assert(!tutorial.includes('保留稿件校验标记'));
    assert(tutorial.includes('href="/insights/seedance-2-6-submit-timeout/"'));

    const retained = await readFile(resolve(output, 'insights/seedance-2-6-submit-timeout/index.html'), 'utf8');
    assert(retained.includes('Seedance 2.6 提交超时后怎么排查原任务'));
    assert(retained.includes('先核对原请求，不要立即重新提交同一个任务'));

    const home = await readFile(resolve(output, 'index.html'), 'utf8');
    assert(home.includes('href="/insights/seedance-2-6-submit-timeout/"'));
    const sitemap = await readFile(resolve(output, 'sitemap.xml'), 'utf8');
    assert(sitemap.includes('<loc>https://lonemade.cn/insights/seedance-2-6/</loc>'));
    assert(sitemap.includes('<loc>https://lonemade.cn/insights/seedance-2-6-submit-timeout/</loc>'));
    const rss = await readFile(resolve(output, 'rss.xml'), 'utf8');
    assert(rss.includes('<link>https://lonemade.cn/insights/seedance-2-6-submit-timeout/</link>'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('t2do production output exposes the Seedance 2.6 guide from every language home and the indexed sitemap', async () => {
  const root = await mkdtemp(resolve(tmpdir(), 'sundas-t2do-discovery-'));
  try {
    const output = resolve(root, 'dist');
    await build('t2do.cc', output);
    await verifySite('t2do.cc', output);
    const languages = ['en', 'zh-cn', 'fr', 'ru', 'ja', 'vi', 'zh-tw'];
    for (const language of languages) {
      const home = await readFile(resolve(output, language, 'index.html'), 'utf8');
      assert(home.includes(`href="/${language}/insights/seedance-2-6/"`), language + ' home has no Seedance 2.6 link');
    }

    const sitemap = await readFile(resolve(output, 'sitemap.xml'), 'utf8');
    for (const language of languages) {
      assert(sitemap.includes('<loc>https://t2do.cc/' + language + '/insights/seedance-2-6/</loc>'));
    }
    const index = await readFile(resolve(output, 'sitemap-index.xml'), 'utf8');
    for (const language of languages) assert(index.includes('https://t2do.cc/sitemap-' + language + '.xml'));
    const robots = await readFile(resolve(output, 'robots.txt'), 'utf8');
    assert(robots.includes('Allow: /\n'));
    assert(robots.includes('Sitemap: https://t2do.cc/sitemap-index.xml'));
    assert(!robots.includes('Disallow: /tools/') && !robots.includes('Disallow: /insights/'));
    const rootPage = await readFile(resolve(output, 'index.html'), 'utf8');
    assert(rootPage.includes('href="/en/"'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
