import {featured} from '../../content/features.mjs';
import { readFileSync } from 'node:fs';
import seed from '../../data/seed.json';
import { selectCatalogModels } from './seedance-26-rates.mjs';
import { migrateStoredStories, prepareStories } from './story-routes.mjs';
const source = process.env.CATALOG_FILE;
const drafts = process.env.STORIES_FILE;
const catalog = source ? JSON.parse(readFileSync(source, 'utf8')) : seed;
// The dated L-route observation fills a gap in the bundled local seed only.
// CATALOG_FILE remains authoritative, so production cannot silently add it.
export const data = { ...catalog, models:selectCatalogModels(catalog, source) };
const rawStories = drafts && process.env.SITE_DOMAIN
  ? JSON.parse(readFileSync(drafts, 'utf8'))
  : [];
const migratedStories = migrateStoredStories(rawStories);
const loaded = process.env.SITE_DOMAIN ? prepareStories(process.env.SITE_DOMAIN, migratedStories) : [];

const lead=featured(process.env.SITE_DOMAIN);
const original=migratedStories.find(s=>s.site===process.env.SITE_DOMAIN&&s.slug===lead.slug);
export const stories=[...loaded,{...lead,published:original?.published||lead.published,modified:lead.modified<original?.published?original.published:lead.modified}]
  .sort((a,b)=>a.published.localeCompare(b.published));
