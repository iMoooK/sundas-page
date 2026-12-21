import { featured } from '../../content/features.mjs';
import { sites, topics } from './pages.mjs';

const legalSlug = /^[a-z0-9][a-z0-9-/]{1,140}$/;

const legacyCollisions = {
  'insights/seedance-2-6': 'insights/seedance-2-6-submit-timeout',
};

const editorialSuffix = {
  studio: 'production-guide',
  tool: 'cost-guide',
  docs: 'api-guide',
};

function cleanSlug(value) {
  return String(value || '').replace(/^\/+|\/+$/g, '');
}

function siteFor(domain) {
  const site = sites[domain];
  if (!site) throw Error('Unknown story site ' + domain);
  return site;
}

export function protectedStoryRoutes(domain) {
  const site = siteFor(domain);
  // topics() is the build's single source of truth for offers, tools, topics,
  // guides and model pages. Add the curated feature because data.mjs appends it.
  return new Set([
    ...topics(site).map(page => cleanSlug(page.slug)).filter(Boolean),
    cleanSlug(featured(domain).slug),
    '404',
  ]);
}

export function canonicalStorySlug(domain, value, reserved = protectedStoryRoutes(domain)) {
  const slug = cleanSlug(value);
  if (!legalSlug.test(slug)) throw Error('Invalid story slug: ' + slug);
  const target = reserved.has(slug) ? legacyCollisions[slug] : null;
  return target && !reserved.has(target) ? target : slug;
}

// Keep the existing stories.json shape. Legacy rows are normalized in memory
// (and before the next write), without adding fields or rewriting article text.
export function migrateStoredStories(stories) {
  if (!Array.isArray(stories)) throw Error('stories.json must contain an array');
  const reserved = new Map();
  return stories.map(story => {
    if (!story || typeof story.site !== 'string' || typeof story.slug !== 'string') {
      throw Error('stories.json contains an incomplete story');
    }
    if (!sites[story.site]) return { ...story };
    const routeSet = reserved.get(story.site) || protectedStoryRoutes(story.site);
    reserved.set(story.site, routeSet);
    return { ...story, slug: canonicalStorySlug(story.site, story.slug, routeSet) };
  });
}

function normalizedBody(value) {
  const paragraphs = value?.paragraphs;
  if (!Array.isArray(paragraphs)) return '';
  return paragraphs.join('').normalize('NFKC').replace(/\s+/gu, '').toLocaleLowerCase();
}

export function assertStoriesPublishable(domain, stories) {
  const site = siteFor(domain);
  const lead = cleanSlug(featured(domain).slug);
  const reserved = protectedStoryRoutes(domain);
  const slugs = new Set();
  const bodies = new Map();

  for (const story of stories) {
    if (!story || story.site !== domain) continue;
    const slug = canonicalStorySlug(domain, story.slug, reserved);
    // The curated feature intentionally replaces an older generated record at
    // its fixed URL. This preserves the established Seedance 2.5 behavior.
    if (slug === lead) continue;
    if (reserved.has(slug)) {
      throw Error(`Story route collides with a static page on ${domain}: ${slug}`);
    }
    if (slugs.has(slug)) throw Error(`Duplicate story slug on ${domain}: ${slug}`);
    slugs.add(slug);

    // Generated tutorials are single-language on lonemade.cn and multilingual
    // elsewhere. Compare every present locale so identical translations cannot
    // silently create duplicate pages or bodies.
    const translations = story.translations && typeof story.translations === 'object'
      ? story.translations : {};
    for (const [lang, translation] of Object.entries(translations)) {
      if (!site.locales.includes(lang)) continue;
      const body = normalizedBody(translation);
      if (!body) continue;
      const key = body;
      const prior = bodies.get(key);
      if (prior) {
        throw Error(`Duplicate story body on ${domain}: ${prior} and ${slug} (${lang})`);
      }
      bodies.set(key, slug);
    }
  }
}

export function prepareStories(domain, loaded = []) {
  if (!Array.isArray(loaded)) throw Error('Story data must be an array');
  const migrated = migrateStoredStories(loaded);
  const lead = cleanSlug(featured(domain).slug);
  const published = migrated.filter(story => story.site === domain && cleanSlug(story.slug) !== lead);
  assertStoriesPublishable(domain, published);
  return published;
}

export function editorialStorySlug(domain, modelId, existing = []) {
  const site = siteFor(domain);
  const reserved = protectedStoryRoutes(domain);
  const base = 'insights/' + cleanSlug(modelId).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const taken = new Set(existing
    .filter(story => story?.site === domain)
    .map(story => canonicalStorySlug(domain, story.slug, reserved)));

  if (!reserved.has(base) && !taken.has(base)) return base;
  const stem = base + '-' + (editorialSuffix[site.type] || 'guide');
  let candidate = stem;
  for (let index = 2; taken.has(candidate) || reserved.has(candidate); index++) candidate = stem + '-' + index;
  return candidate;
}
