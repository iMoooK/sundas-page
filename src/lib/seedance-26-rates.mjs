import { quoteRules } from './pricing.mjs';
import { selectModels } from './model-selection.mjs';

// Public /api/pricing response observed on 2026-12-21T01:06:00Z. These are
// explicit L-route quotes, not a fallback to the older V/J routes. A live
// catalog entry is kept first when both sources contain the same L route.
export const seedance26ObservedAt = '2026-12-21T01:06:00.000Z';

const rows = [
  {
    model_name: 'seedance-2-6-flash-second-line-l',
    billing_mode: 'tiered_expr',
    enable_groups: ['default'],
    billing_expr: 'u("resolution") == "720p" ? tier("720p", u("seconds") * 0.026027397260273973) : tier("1080p", u("seconds") * 0.07671232876712329)',
  },
  {
    model_name: 'seedance-2-6-second-line-l',
    billing_mode: 'tiered_expr',
    enable_groups: ['default'],
    billing_expr: 'u("resolution") == "720p" ? tier("720p", u("seconds") * 0.07397260273972603) : u("resolution") == "1080p" ? tier("1080p", u("seconds") * 0.26986301369863014) : tier("4k", u("seconds") * 0.42054794520547945)',
  },
];

function route(row, name) {
  const rule = quoteRules(row, 1);
  if (!rule) throw Error('Observed Seedance 2.6 L quote could not be parsed: ' + row.model_name);
  return {
    id: row.model_name,
    kind: 'video',
    name,
    sizes: rule.tiers.map(tier => tier.size.toUpperCase()),
    duration: [rule.min, rule.max],
    url: 'https://www.eveapis.com/pricing/' + row.model_name,
    direct: true,
    group: 'default',
    rule,
    checkedAt: seedance26ObservedAt,
  };
}

export const seedance26ObservedRoutes = Object.freeze([
  route(rows[0], 'Seedance 2.6 Flash'),
  route(rows[1], 'Seedance 2.6'),
]);

// These observations back only the checked-in local seed. A supplied catalog
// is authoritative, including when its seed predates Seedance 2.6 or omits L.
export function selectCatalogModels(catalog, catalogFile) {
  const routes = catalogFile
    ? catalog.models
    : [...catalog.models, ...seedance26ObservedRoutes];
  return selectModels(routes);
}
