import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  buildDashboardReport,
  compareMonitor,
  comparisonWindows,
  formatText,
  lastCompleteUtcDay,
  parseCitations,
} from '../monitor/compare.mjs';

const row = (day, site, dimension, label, views, clicks = 0) => ({ day, site, dimension, label, views, clicks });
const windows = comparisonWindows('2026-12-20');
const sevenDays = [...windows.previous.days, ...windows.current.days];

const rows = [
  row('2026-12-08', 't2do.cc', 'total', '', 10, 1),
  row('2026-12-18', 't2do.cc', 'total', '', 20, 3),
  row('2026-12-08', 't2do.cc', 'source', '搜索 / google.com', 1),
  row('2026-12-18', 't2do.cc', 'source', '搜索 / google.com', 4),
  row('2026-12-08', 't2do.cc', 'source', 'AI / chatgpt.com', 1),
  row('2026-12-18', 't2do.cc', 'source', 'AI / chatgpt.com', 2),
  row('2026-12-08', 't2do.cc', 'ai', 'chatgpt.com / en / home', 2),
  row('2026-12-18', 't2do.cc', 'ai', 'chatgpt.com / en / home', 3),
  row('2026-12-18', 't2do.cc', 'ai', 'chatgpt.com / en / tools', 2),
  row('2026-12-08', 't2do.cc', 'crawler', 'Googlebot / page / 200', 1),
  row('2026-12-18', 't2do.cc', 'crawler', 'Googlebot / page / 200', 4),
  row('2026-12-18', 't2do.cc', 'crawler', 'Googlebot / root / 200', 1),
  row('2026-12-08', 't2do.cc', 'crawler', 'Googlebot / /sitemap-index.xml / 200', 1),
  row('2026-12-18', 't2do.cc', 'crawler', 'Googlebot / /sitemap-index.xml / 200', 2),
  row('2026-12-18', 't2do.cc', 'crawler', 'Googlebot / other / 200', 7),
  row('2026-12-18', 't2do.cc', 'crawler', 'Googlebot / page / 404', 3),
  row('2026-12-18', 't2do.cc', 'crawler', 'Google-InspectionTool / page / 200', 4),
  row('2026-12-18', 't2do.cc', 'crawler', 'Google-InspectionTool / root / 404', 2),
  row('2026-12-18', 't2do.cc', 'crawler', 'Google-InspectionTool / /sitemap-en.xml / 200', 6),
  row('2026-12-18', 't2do.cc', 'crawler', 'Google-InspectionTool / other / 200', 8),
  row('2026-12-18', 't2do.cc', 'crawler', 'Bingbot / /sitemap-en.xml / 200', 1),
  row('2026-12-18', 't2do.cc', 'crawler', 'Bingbot / /sitemap-en.xml / 404', 4),
  row('2026-12-18', 'lonemade.com', 'total', '', 3, 0),
  row('2026-12-18', 'lonemade.com', 'source', '直接或未知', 3),
  row('2026-12-18', 'lonemade.cn', 'total', '', 100, 100),
];
for(const day of sevenDays) {
  if(day!=='2026-12-08' && day!=='2026-12-18') rows.push(row(day,'t2do.cc','total','',0,0));
  if(!rows.some(item=>item.site==='t2do.cc'&&item.dimension==='crawler'&&item.day===day)) {
    rows.push(row(day,'t2do.cc','crawler','Bingbot / other / 204',0));
  }
}

const snapshot = [{
  sites: ['t2do.cc', 'lonemade.com', 'lonemade.cn'],
  rows,
  error: false,
  maps: { 't2do.cc': 12, 'lonemade.com': 20, 'lonemade.cn': 8 },
  time: Date.now(),
  health: { 't2do.cc': '200', 'lonemade.com': '200', 'lonemade.cn': '200' },
  discovery: [],
}];

test('comparison uses the last complete seven UTC days and the seven dates before them', () => {
  assert.deepEqual(windows.current, {
    start: '2026-12-14', end: '2026-12-20',
    days: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'],
  });
  assert.equal(windows.previous.start, '2026-12-07');
  assert.equal(windows.previous.end, '2026-12-13');
  assert.throws(() => comparisonWindows('2026-02-30'), /Invalid UTC date/);
  assert.equal(lastCompleteUtcDay(new Date('2026-12-21T02:00:00Z')),'2026-12-20');
});

test('source attribution, observed AI referrals and EVA clicks remain separate metrics', () => {
  const report = compareMonitor(snapshot, null, '2026-12-20');
  const site = report.sites['t2do.cc'];
  assert.equal(site.coverage.comparison.complete,true);
  assert.deepEqual(site.metrics.searchSourceSessions, { current: 4, previous: 1, delta: 3, comparable: true, unit: 'sessions' });
  assert.deepEqual(site.metrics.aiSourceSessions, { current: 2, previous: 1, delta: 1, comparable: true, unit: 'sessions' });
  assert.deepEqual(site.metrics.observedAiReferralPageSessions, { current: 5, previous: 2, delta: 3, comparable: true, unit: 'page sessions' });
  assert.deepEqual(site.metrics.evaClickSessions, { current: 3, previous: 1, delta: 2, comparable: true, unit: 'sessions' });
  assert.equal(site.metrics.manualVerifiedCitations.current, null);
  assert.equal(report.sites['lonemade.com'].metrics.searchSourceSessions.current, 0);
  assert.equal(report.sites['lonemade.com'].metrics.searchSourceSessions.delta,null);
});

test('formal Googlebot successes exclude InspectionTool, 404, other requests and other crawlers', () => {
  const metrics = compareMonitor(snapshot, null, '2026-12-20').sites['t2do.cc'].metrics;
  assert.deepEqual(metrics.googlebotPageSuccessHits, { current: 5, previous: 1, delta: 4, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.googlebotSitemapSuccessHits, { current: 2, previous: 1, delta: 1, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.inspectionToolPageSuccessHits, { current: 4, previous: 0, delta: 4, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.inspectionToolSitemapSuccessHits, { current: 6, previous: 0, delta: 6, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.googleCrawlerNotFoundHits, { current: 5, previous: 0, delta: 5, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.googleCrawlerOtherHits, { current: 15, previous: 0, delta: 15, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.otherCrawlerSitemapSuccessHits, { current: 1, previous: 0, delta: 1, comparable: true, unit: 'requests' });
  assert.deepEqual(metrics.sitemapCrawlHits, { current: 13, previous: 1, delta: 12, comparable: true, unit: 'requests' });
  const report = compareMonitor(snapshot, null, '2026-12-20');
  assert.equal(report.sites['t2do.cc'].sitemapLocations, 12);
  assert.equal(report.sites['lonemade.com'].metrics.googlebotPageSuccessHits.current, null,
    'an absent crawler source is unavailable instead of zero');
});

test('short or unannotated histories keep observed counts but never produce week growth', () => {
  const shortRows=rows.filter(item=>!(item.site==='t2do.cc'&&item.dimension==='total'&&item.day==='2026-12-16'));
  const short=compareMonitor([{...snapshot[0],rows:shortRows}],null,'2026-12-20').sites['t2do.cc'];
  assert.equal(short.coverage.current.complete,false);
  assert.equal(short.coverage.current.observedDays,6);
  assert.deepEqual(short.coverage.current.missingDays,['2026-12-16']);
  assert.equal(short.metrics.evaClickSessions.current,3);
  assert.equal(short.metrics.evaClickSessions.previous,1);
  assert.equal(short.metrics.evaClickSessions.delta,null);
  assert.equal(short.metrics.evaClickSessions.comparable,false);

  const missingCrawlerDay=compareMonitor([{
    ...snapshot[0],
    rows:rows.filter(item=>!(item.site==='t2do.cc'&&item.dimension==='crawler'&&item.day==='2026-12-16')),
  }],null,'2026-12-20').sites['t2do.cc'];
  assert.equal(missingCrawlerDay.coverage.comparison.traffic,true);
  assert.equal(missingCrawlerDay.coverage.comparison.crawlers,false);
  assert.equal(missingCrawlerDay.coverage.crawlerHistory.current.observedDays,6);
  assert.equal(missingCrawlerDay.metrics.evaClickSessions.delta,2);
  assert.equal(missingCrawlerDay.metrics.googlebotPageSuccessHits.current,5);
  assert.equal(missingCrawlerDay.metrics.googlebotPageSuccessHits.delta,null);
  assert.equal(missingCrawlerDay.metrics.googlebotPageSuccessHits.comparable,false);

  const annotated=compareMonitor([{
    ...snapshot[0],
    rows:shortRows,
    history:{'t2do.cc':{from:'2026-12-07',through:'2026-12-20',complete:true}},
  }],null,'2026-12-20').sites['t2do.cc'];
  assert.equal(annotated.coverage.current.complete,true);
  assert.equal(annotated.coverage.current.source,'annotation');
  assert.equal(annotated.metrics.evaClickSessions.delta,2);

  const missingPrevious=compareMonitor([{
    ...snapshot[0],
    rows:rows.filter(item=>!(item.site==='lonemade.com'&&item.day==='2026-12-18')),
  }],null,'2026-12-20').sites['lonemade.com'];
  assert.equal(missingPrevious.coverage.previous.observedDays,0);
  assert.equal(missingPrevious.metrics.evaClickSessions.previous,null);
  assert.equal(missingPrevious.metrics.evaClickSessions.delta,null);
});

test('missing and failed sources stay null, while observed source gaps can be zero', () => {
  const failed = [{ sites: ['lonemade.cn'], rows, error: true }];
  const report = compareMonitor(failed, null, '2026-12-20');
  for (const value of Object.values(report.sites['lonemade.cn'].metrics)) {
    assert.equal(value.current, null);
    assert.equal(value.delta, null);
  }
  assert.equal(report.sites['t2do.cc'].metrics.evaClickSessions.current, null, 'no input for this site is missing, not zero');
  const withoutSourceRows = compareMonitor([{
    ...snapshot[0],
    rows:rows.filter(item=>item.site!=='t2do.cc'||item.dimension!=='source'),
  }], null, '2026-12-20');
  assert.equal(withoutSourceRows.sites['t2do.cc'].metrics.searchSourceSessions.current, null,
    'a missing source dimension is unavailable even when total rows exist');
});

test('optional manual citations require verified records and complete window coverage', () => {
  const citations = parseCitations({
    through: '2026-12-20',
    records: [
      { date: '2026-12-08', site: 't2do.cc', verified: true },
      { date: '2026-12-15', site: 't2do.cc', verified: true },
      { date: '2026-12-18', site: 't2do.cc', verified: false },
    ],
  });
  const metrics = compareMonitor(snapshot, citations, '2026-12-20').sites['t2do.cc'].metrics;
  assert.deepEqual(metrics.manualVerifiedCitations, { current: 1, previous: 1, delta: 0, comparable: true, unit: 'records' });

  const incomplete = parseCitations({ through: '2026-12-18', records: citations.records });
  const partial = compareMonitor(snapshot, incomplete, '2026-12-20').sites['t2do.cc'].metrics;
  assert.equal(partial.manualVerifiedCitations.current, null);
  assert.equal(partial.manualVerifiedCitations.previous, 1);
  assert.equal(partial.manualVerifiedCitations.delta, null);
  assert.equal(partial.manualVerifiedCitations.comparable, false);
});

test('the browser report and CLI use the same complete-week comparison without collecting data', async () => {
  const browser=buildDashboardReport(snapshot,new Date('2026-12-21T02:00:00Z'));
  assert.equal(browser.sites['t2do.cc'].metrics.googlebotPageSuccessHits.delta,4);
  const root = await mkdtemp(join(tmpdir(), 'sundas-compare-'));
  try {
    const input = join(root, 'rows.json');
    const citations = join(root, 'citations.json');
    await writeFile(input, JSON.stringify(snapshot));
    await writeFile(citations, JSON.stringify({ through: '2026-12-20', records: [] }));
    const report = JSON.parse(execFileSync(process.execPath, [
      'monitor/compare.mjs', '--input', input, '--citations', citations, '--through', '2026-12-20',
    ], { encoding: 'utf8' }));
    assert.equal(report.sites['t2do.cc'].metrics.googlebotPageSuccessHits.current, 5);
    assert.match(formatText(report), /googlebotPageSuccessHits: 5 vs 1/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
  const source = ['monitor/compare.mjs','monitor/compare-core.mjs']
    .map(file=>readFileSync(file,'utf8')).join('\n');
  assert(!/\bfetch\(|from ['"]node:(?:http|https|net|dns)|require\(['"](?:http|https|net|dns)/.test(source));
});

test('production rendering inlines browser comparison without adding an endpoint or login change', () => {
  const html=execFileSync('python3',['monitor/deploy/render.py'],{encoding:'utf8'});
  assert(html.includes('window.MonitorCompare=Object.freeze({buildDashboardReport})'));
  assert(html.includes("fetch('/data')"));
  assert(!html.includes('<!--MONITOR_COMPARE_INLINE-->'));
  assert(!/fetch\(['"](?!\/data['"])/.test(html));
  assert(html.includes('完整周对比') && html.includes('不计算'));
  const inline=html.match(/<script>(\(\(\)=>\{[\s\S]*?window\.MonitorCompare=Object\.freeze\(\{buildDashboardReport\}\);\}\)\(\);)<\/script>/)?.[1];
  assert(inline,'rendered comparison script is missing');
  const browser={};
  new Function('window',inline)(browser);
  const report=browser.MonitorCompare.buildDashboardReport(snapshot,new Date('2026-12-21T02:00:00Z'));
  assert.equal(report.sites['t2do.cc'].metrics.googlebotPageSuccessHits.current,5);
  const login=readFileSync('monitor/deploy/auth.py','utf8');
  assert(login.includes("if path == '/data':") && login.includes('self.reply(404)'));
});
