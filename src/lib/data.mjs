import {featured} from '../../content/features.mjs';
import { readFileSync } from 'node:fs';
import seed from '../../data/seed.json';
import { selectModels } from './model-selection.mjs';
const source = process.env.CATALOG_FILE;
const drafts = process.env.STORIES_FILE;
const catalog = source ? JSON.parse(readFileSync(source, 'utf8')) : seed;
export const data = { ...catalog, models:selectModels(catalog.models) };
const loaded = drafts && process.env.SITE_DOMAIN
  ? JSON.parse(readFileSync(drafts, 'utf8')).filter(story => story.site === process.env.SITE_DOMAIN)
  : [];

const lead=featured(process.env.SITE_DOMAIN);
const original=loaded.find(s=>s.slug===lead.slug);
export const stories=[...loaded.filter(s=>s.slug!==lead.slug),{...lead,published:original?.published||lead.published,modified:lead.modified<original?.published?original.published:lead.modified}]
  .sort((a,b)=>a.published.localeCompare(b.published));
