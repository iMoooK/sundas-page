import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertStoriesPublishable,
  canonicalStorySlug,
  editorialStorySlug,
  migrateStoredStories,
  prepareStories,
  protectedStoryRoutes,
} from '../src/lib/story-routes.mjs';

const sites = ['lonemade.com', 't2do.cc', 'lonemade.cn'];

function story(site, slug, marker = slug) {
  const translation = {
    title: 'Seedance ' + marker,
    summary: 'A retained article for ' + marker + '.',
    headings: ['Check the original task'],
    paragraphs: ['Keep this body for ' + marker + ' unchanged before opening another task.'],
  };
  return {
    site,
    slug,
    modelId: 'seedance-2-6',
    kind: 'video',
    published: '2026-12-18T00:00:00.000Z',
    modified: '2026-12-18T00:00:00.000Z',
    translations: site === 'lonemade.cn' ? { 'zh-cn': translation } : { en: translation },
  };
}

test('all static tools, offers, guides and curated features reserve their routes on all three sites', () => {
  for (const site of sites) {
    const routes = protectedStoryRoutes(site);
    assert(routes.has('insights/seedance-2-6'));
    assert(routes.has('insights/seedance-2-5'));
  }
  assert(protectedStoryRoutes('t2do.cc').has('tools/video-cost'));
  assert(protectedStoryRoutes('t2do.cc').has('tools/prompts'));
  assert(protectedStoryRoutes('lonemade.com').has('pricing/seedance'));
  assert(protectedStoryRoutes('lonemade.cn').has('guides/seedance-python'));
});

test('legacy Seedance 2.6 drafts keep every field at the stable timeout route', () => {
  for (const site of sites) {
    const stored = story(site, 'insights/seedance-2-6', 'timeout-draft');
    const before = structuredClone(stored);
    const [normalized] = migrateStoredStories([stored]);
    assert.equal(normalized.slug, 'insights/seedance-2-6-submit-timeout');
    assert.deepEqual({ ...normalized, slug: before.slug }, before);
    assert.deepEqual(prepareStories(site, [stored]), [normalized]);
    assert.equal(canonicalStorySlug(site, 'insights/seedance-2-6'), 'insights/seedance-2-6-submit-timeout');
  }
});

test('the established Seedance 2.5 curated feature still replaces a stored row at its route', () => {
  const curated = story('lonemade.cn', 'insights/seedance-2-5', 'old-curated');
  const auto = story('lonemade.cn', 'insights/seedance-2-6', 'timeout-draft');
  assert.deepEqual(prepareStories('lonemade.cn', [curated, auto]).map(item => item.slug), [
    'insights/seedance-2-6-submit-timeout',
  ]);
});

test('new editorial slugs move away from reserved static and existing routes', () => {
  assert.equal(editorialStorySlug('lonemade.com', 'seedance-2-6'), 'insights/seedance-2-6-production-guide');
  assert.equal(editorialStorySlug('t2do.cc', 'seedance-2-6'), 'insights/seedance-2-6-cost-guide');
  assert.equal(editorialStorySlug('lonemade.cn', 'seedance-2-6'), 'insights/seedance-2-6-api-guide');
  const occupied = [{ site: 't2do.cc', slug: 'insights/seedance-2-6-cost-guide' }];
  assert.equal(editorialStorySlug('t2do.cc', 'seedance-2-6', occupied), 'insights/seedance-2-6-cost-guide-2');
  assert.equal(editorialStorySlug('t2do.cc', 'future-model'), 'insights/future-model');
});

test('publication guards reject static, duplicate-slug and duplicate-body records before a build', () => {
  assert.throws(() => assertStoriesPublishable('t2do.cc', [story('t2do.cc', 'tools/video-cost')]),
    /collides with a static page/);
  assert.throws(() => assertStoriesPublishable('t2do.cc', [
    story('t2do.cc', 'insights/one', 'same'),
    { ...story('t2do.cc', 'insights/two', 'same'), translations: { en: {
      title: 'Different title', summary: 'Different summary', paragraphs: ['Keep this body for same unchanged before opening another task.'] } } },
  ]), /Duplicate story body/);
  assert.throws(() => assertStoriesPublishable('t2do.cc', [
    story('t2do.cc', 'insights/seedance-2-6', 'one'),
    story('t2do.cc', 'insights/seedance-2-6-submit-timeout', 'two'),
  ]), /Duplicate story slug/);
});
