export const sites = ['lonemade.com', 't2do.cc', 'lonemade.cn'];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = 86400000;

export const definitions = {
  searchSourceSessions: 'First-touch sessions labelled as a search source. This is supplied attribution, not proof of a search ranking.',
  aiSourceSessions: 'First-touch sessions labelled as an AI source, including recognized UTM values. This is source attribution.',
  observedAiReferralPageSessions: 'Page sessions with an explicit AI referrer value on a view event. A session can visit more than one page; this records an observed referral marker, not a verified citation.',
  evaClickSessions: 'Sessions with at least one recorded outbound EVA click. It does not prove registration or payment.',
  googlebotPageSuccessHits: 'Formal Googlebot GET or HEAD requests for a page or the root resource that returned HTTP 200. InspectionTool, sitemap, 404 and other requests are excluded.',
  googlebotSitemapSuccessHits: 'Formal Googlebot GET or HEAD requests for a sitemap resource that returned HTTP 200. InspectionTool, 404 and other requests are excluded.',
  inspectionToolPageSuccessHits: 'Google-InspectionTool GET or HEAD requests for a page or the root resource that returned HTTP 200.',
  inspectionToolSitemapSuccessHits: 'Google-InspectionTool GET or HEAD requests for a sitemap resource that returned HTTP 200.',
  googleCrawlerNotFoundHits: 'Formal Googlebot or Google-InspectionTool requests that returned HTTP 404. These never enter a successful crawl count.',
  googleCrawlerOtherHits: 'Formal Googlebot or Google-InspectionTool requests that are neither 200 page/root or sitemap requests nor 404 responses.',
  otherCrawlerSitemapSuccessHits: 'Successful sitemap requests from recorded crawler user agents other than formal Googlebot and Google-InspectionTool.',
  sitemapCrawlHits: 'All recorded sitemap requests regardless of user agent or status. This total is not used as the formal Googlebot crawl count.',
  manualVerifiedCitations: 'Records explicitly marked verified in the optional manual file. These are manually checked citations, separate from analytics attribution.',
};

export function utcDay(value) {
  if (!datePattern.test(value)) throw Error('Expected a UTC date in YYYY-MM-DD form');
  const date = new Date(value + 'T00:00:00.000Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw Error('Invalid UTC date ' + value);
  return date;
}

function shift(value, days) {
  return new Date(utcDay(value).getTime() + days * dayMs).toISOString().slice(0, 10);
}

function daysEnding(value, count = 7) {
  return Array.from({ length: count }, (_, index) => shift(value, index - count + 1));
}

export function comparisonWindows(through) {
  const end = through || new Date(Date.now() - dayMs).toISOString().slice(0, 10);
  utcDay(end);
  const previousEnd = shift(end, -7);
  return {
    current: { start: shift(end, -6), end, days: daysEnding(end) },
    previous: { start: shift(previousEnd, -6), end: previousEnd, days: daysEnding(previousEnd) },
  };
}

function numbersInWindow(rows, site, window, match, field = 'views') {
  return rows
    .filter(row => row.site === site && row.day >= window.start && row.day <= window.end && match(row))
    .reduce((total, row) => total + (Number.isFinite(row[field]) ? row[field] : 0), 0);
}

function metric(current, previous, unit, comparable = true) {
  const available = value => value !== null && value !== undefined && Number.isFinite(value);
  const both = available(current) && available(previous);
  return {
    current: available(current) ? current : null,
    previous: available(previous) ? previous : null,
    delta: comparable && both ? Number((current - previous).toFixed(4)) : null,
    comparable: Boolean(comparable),
    unit,
  };
}

function normalizeSource(value, fallbackSite = null) {
  if (!value || typeof value !== 'object') throw Error('Monitor input must be an object or array');
  if (Array.isArray(value) && value.some(item => item && typeof item === 'object' && Array.isArray(item.rows))) {
    return value.flatMap(item => normalizeSource(item));
  }
  if (Array.isArray(value)) {
    const rows = value;
    const inferred = [...new Set(rows.map(row => row?.site).filter(Boolean))];
    return [{ sites: fallbackSite ? [fallbackSite] : inferred, rows, error: false, coverage: {}, discovery: [], history: null }];
  }
  if (Array.isArray(value.sources)) return value.sources.flatMap(item => normalizeSource(item));
  if (!Array.isArray(value.rows)) throw Error('Monitor input needs a rows array');
  const inferred = [...new Set(value.rows.map(row => row?.site).filter(Boolean))];
  return [{
    sites: Array.isArray(value.sites) && value.sites.length ? value.sites : fallbackSite ? [fallbackSite] : inferred,
    rows: value.rows,
    error: Boolean(value.error),
    coverage: value.coverage || {},
    history: value.history || null,
    discovery: Array.isArray(value.discovery) ? value.discovery : [],
    maps: value.maps || null,
  }];
}

function crawlerFacts(label) {
  const match = /^(.+?) \/ (.+?) \/ (\d+)$/.exec(String(label || ''));
  if (!match) return null;
  return { agent: match[1], resource: match[2], status: Number(match[3]) };
}

function formalGooglebot(agent) {
  return agent === 'Googlebot' || agent.startsWith('Googlebot-');
}

function inspectionTool(agent) {
  return agent === 'Google-InspectionTool';
}

function googleCrawler(agent) {
  return formalGooglebot(agent) || inspectionTool(agent);
}

function sitemapResource(resource) {
  return resource === '/sitemap.xml' || resource === '/sitemap-index.xml' || /^\/sitemap-[a-z-]+\.xml$/.test(resource);
}

function pageOrRoot(resource) {
  return resource === 'page' || resource === 'root';
}

function crawlerKind(fact) {
  if (!fact || !fact.agent || !fact.resource || !Number.isFinite(fact.status)) return 'invalid';
  const {agent, resource, status} = fact;
  const google = googleCrawler(agent);
  if (google && status === 404) return 'google404';
  if (formalGooglebot(agent) && status === 200 && pageOrRoot(resource)) return 'googlebotPage';
  if (formalGooglebot(agent) && status === 200 && sitemapResource(resource)) return 'googlebotSitemap';
  if (inspectionTool(agent) && status === 200 && pageOrRoot(resource)) return 'inspectionPage';
  if (inspectionTool(agent) && status === 200 && sitemapResource(resource)) return 'inspectionSitemap';
  if (!google && status === 200 && sitemapResource(resource)) return 'otherCrawlerSitemap';
  if (google) return 'googleOther';
  return 'otherCrawler';
}

function coverageFlag(value, site, kind) {
  const entry = value?.coverage?.[kind];
  if (entry === true) return true;
  if (entry && typeof entry === 'object') return entry[site] === true;
  return false;
}

function currentSitemapCount(groups, site) {
  for (const group of groups) {
    if (group.maps && Number.isFinite(group.maps[site])) return group.maps[site];
    for (const item of group.discovery || []) {
      if (item.site !== site) continue;
      for (const key of ['local', 'global', 'cn']) if (Number.isFinite(item[key])) return item[key];
    }
  }
  return null;
}

function citationState(manual, site, window) {
  if (!manual) return null;
  if (!manual.through || manual.through < window.end) return null;
  return manual.records.filter(record => record.site === site && record.date >= window.start && record.date <= window.end && record.verified === true).length;
}

export function parseCitations(value) {
  const source = Array.isArray(value) ? { records: value, through: null } : value;
  if (!source || typeof source !== 'object' || !Array.isArray(source.records)) throw Error('Citation input needs a records array');
  let through = null;
  if (source.through) {
    utcDay(source.through);
    through = source.through;
  }
  const records = source.records.map((record, index) => {
    if (!record || !datePattern.test(record.date || '')) throw Error('Citation record ' + index + ' has an invalid date');
    utcDay(record.date);
    if (!sites.includes(record.site)) throw Error('Citation record ' + index + ' has an unknown site');
    if (record.verified !== undefined && typeof record.verified !== 'boolean') throw Error('Citation record ' + index + ' has an invalid verified value');
    return { ...record };
  });
  return { through, records };
}

function historyEntry(groups, site, kind) {
  for (const group of groups) {
    let value = group.history;
    if (!value) continue;
    if (Array.isArray(value)) value = value.find(item => item?.site === site) || null;
    else if (value.sites && typeof value.sites === 'object') value = value.sites[site] || null;
    else if (value[site] && typeof value[site] === 'object') value = value[site];
    if (!value) continue;
    if (typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, kind)) value = value[kind];
    if (value === true || value === false || typeof value === 'object') return value;
  }
  return null;
}

function observedDays(groups, site, window, dimension) {
  const days = new Set();
  for (const group of groups) {
    for (const row of group.rows) {
      if (row.site === site && row.dimension === dimension && Number.isFinite(row.views) && window.days.includes(row.day)) days.add(row.day);
    }
  }
  return window.days.filter(day => days.has(day));
}

function historyCoverage(groups, site, window, kind = 'traffic') {
  const dimension = kind === 'crawlers' ? 'crawler' : 'total';
  const observed = observedDays(groups, site, window, dimension);
  const missing = window.days.filter(day => !observed.includes(day));
  const entry = historyEntry(groups, site, kind);
  if (entry === true) return { complete: true, observedDays: observed.length, missingDays: missing, source: 'annotation' };
  if (entry === false || (entry && entry.complete === false)) {
    return { complete: false, observedDays: observed.length, missingDays: missing, source: 'annotation' };
  }
  if (entry && typeof entry === 'object') {
    const from = entry.from || entry.start;
    const through = entry.through || entry.end;
    if (from && through) {
      utcDay(from);
      utcDay(through);
      const covered = from <= window.start && through >= window.end && entry.complete !== false;
      return { complete: covered, observedDays: observed.length, missingDays: covered ? [] : missing, source: 'annotation' };
    }
  }
  return { complete: missing.length === 0, observedDays: observed.length, missingDays: missing, source: 'rows' };
}

export function compareMonitor(inputs, manualCitations = null, through = null) {
  const groups = inputs.flatMap(value => normalizeSource(value));
  const windows = comparisonWindows(through);
  const result = {};

  for (const site of sites) {
    const siteGroups = groups.filter(group => group.sites.includes(site) || group.rows.some(row => row.site === site));
    const usable = siteGroups.filter(group => !group.error);
    const rows = usable.flatMap(group => group.rows).filter(row => row.site === site);
    const trafficAvailable = usable.some(group => coverageFlag(group, site, 'traffic') ||
      group.rows.some(row => row.site === site && row.dimension === 'total'));
    const sourceAvailable = usable.some(group => coverageFlag(group, site, 'sources') ||
      group.rows.some(row => row.site === site && row.dimension === 'source'));
    const crawlerAvailable = usable.some(group => coverageFlag(group, site, 'crawlers') ||
      group.rows.some(row => row.site === site && row.dimension === 'crawler'));

    const inWindow = (window, match, field = 'views') => trafficAvailable
      ? numbersInWindow(rows, site, window, match, field) : null;
    const sourceWindow = (window, match) => trafficAvailable && sourceAvailable
      ? numbersInWindow(rows, site, window, match, 'views') : null;
    const crawlerWindow = (window, kind) => crawlerAvailable
      ? numbersInWindow(rows, site, window, row => row.dimension === 'crawler' && crawlerKind(crawlerFacts(row.label)) === kind, 'views') : null;
    const sitemapWindow = window => crawlerAvailable
      ? numbersInWindow(rows, site, window, row => row.dimension === 'crawler' && sitemapResource(crawlerFacts(row.label)?.resource || '')) : null;

    const current = windows.current;
    const previous = windows.previous;
    const currentHistory = historyCoverage(usable, site, current, 'traffic');
    const previousHistory = historyCoverage(usable, site, previous, 'traffic');
    const currentCrawlerHistory = historyCoverage(usable, site, current, 'crawlers');
    const previousCrawlerHistory = historyCoverage(usable, site, previous, 'crawlers');
    const trafficComplete = currentHistory.complete && previousHistory.complete;
    const crawlerComplete = currentCrawlerHistory.complete && previousCrawlerHistory.complete;
    const citationComparable = !manualCitations || Boolean(manualCitations.through && manualCitations.through >= current.end);
    const observedMetric = (read, unit, currentCoverage = currentHistory, previousCoverage = previousHistory) => metric(
      currentCoverage.observedDays ? read(current) : null,
      previousCoverage.observedDays ? read(previous) : null,
      unit,
      currentCoverage.complete && previousCoverage.complete,
    );
    const metrics = {
      searchSourceSessions: observedMetric(window => sourceWindow(window, row => row.dimension === 'source' && String(row.label).startsWith('搜索 /')), 'sessions'),
      aiSourceSessions: observedMetric(window => sourceWindow(window, row => row.dimension === 'source' && String(row.label).startsWith('AI /')), 'sessions'),
      observedAiReferralPageSessions: observedMetric(window => inWindow(window, row => row.dimension === 'ai'), 'page sessions'),
      evaClickSessions: observedMetric(window => inWindow(window, row => row.dimension === 'total', 'clicks'), 'sessions'),
      googlebotPageSuccessHits: observedMetric(window => crawlerWindow(window, 'googlebotPage'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      googlebotSitemapSuccessHits: observedMetric(window => crawlerWindow(window, 'googlebotSitemap'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      inspectionToolPageSuccessHits: observedMetric(window => crawlerWindow(window, 'inspectionPage'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      inspectionToolSitemapSuccessHits: observedMetric(window => crawlerWindow(window, 'inspectionSitemap'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      googleCrawlerNotFoundHits: observedMetric(window => crawlerWindow(window, 'google404'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      googleCrawlerOtherHits: observedMetric(window => crawlerWindow(window, 'googleOther'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      otherCrawlerSitemapSuccessHits: observedMetric(window => crawlerWindow(window, 'otherCrawlerSitemap'), 'requests', currentCrawlerHistory, previousCrawlerHistory),
      sitemapCrawlHits: observedMetric(sitemapWindow, 'requests', currentCrawlerHistory, previousCrawlerHistory),
      manualVerifiedCitations: metric(
        citationState(manualCitations, site, current),
        citationState(manualCitations, site, previous), 'records', citationComparable),
    };

    result[site] = {
      metrics,
      coverage: {
        traffic: trafficAvailable,
        sources: sourceAvailable,
        crawlers: crawlerAvailable,
        current: currentHistory,
        previous: previousHistory,
        crawlerHistory: { current: currentCrawlerHistory, previous: previousCrawlerHistory },
        comparison: { complete: trafficComplete && crawlerComplete, traffic: trafficComplete, crawlers: crawlerComplete, growthAvailable: trafficComplete && crawlerComplete },
      },
      sitemapLocations: currentSitemapCount(usable, site),
    };
  }
  return {
    generatedAt: new Date().toISOString(),
    windows,
    timezone: 'UTC',
    definitions,
    sites: result,
  };
}

export function lastCompleteUtcDay(now = new Date()) {
  return new Date(now.getTime() - dayMs).toISOString().slice(0, 10);
}

export function buildDashboardReport(sources, now = new Date()) {
  return compareMonitor(sources, null, lastCompleteUtcDay(now));
}

function display(value) {
  return value === null ? '—' : String(value);
}

export function formatText(report) {
  const lines = [
    `UTC comparison windows (seven dates each; growth requires complete history): ${report.windows.current.start}..${report.windows.current.end} vs ${report.windows.previous.start}..${report.windows.previous.end}`,
    '',
  ];
  for (const site of sites) {
    const coverage = report.sites[site].coverage;
    lines.push(site);
    lines.push(`  traffic history: current ${coverage.current.complete ? 'complete' : 'incomplete'} (${coverage.current.observedDays}/7), previous ${coverage.previous.complete ? 'complete' : 'incomplete'} (${coverage.previous.observedDays}/7)`);
    const crawlers=coverage.crawlerHistory;
    lines.push(`  crawler history: current ${crawlers.current.complete ? 'complete' : 'incomplete'} (${crawlers.current.observedDays}/7), previous ${crawlers.previous.complete ? 'complete' : 'incomplete'} (${crawlers.previous.observedDays}/7)`);
    for (const [name, value] of Object.entries(report.sites[site].metrics)) {
      lines.push(`  ${name}: ${display(value.current)} vs ${display(value.previous)}; delta ${display(value.delta)} ${value.unit}`);
    }
    lines.push(`  sitemapLocations (current observation): ${display(report.sites[site].sitemapLocations)}`, '');
  }
  lines.push('Formal Googlebot successes exclude InspectionTool, 404 and other responses. Source attribution, referral markers and manually verified citations remain separate. Missing data is shown as —.');
  return lines.join('\n');
}
