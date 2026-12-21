#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { selectModels } from '../../src/lib/model-selection.mjs';
import { CNY_PER_USD_CREDIT, estimate, MAX_AGE_MS } from '../../src/lib/pricing.mjs';

const bundled = new URL('./rates.snapshot.json', import.meta.url);
const routes = {
  standard: {
    canonical: 'seedance-2-6',
    route: 'seedance-2-6-second-line-l',
    source: 'https://www.eveapis.com/pricing/seedance-2-6-second-line-l',
    sizes: ['720p', '1080p', '4k'],
    name: 'Seedance 2.6',
  },
  flash: {
    canonical: 'seedance-2-6-flash',
    route: 'seedance-2-6-flash-second-line-l',
    source: 'https://www.eveapis.com/pricing/seedance-2-6-flash-second-line-l',
    sizes: ['720p', '1080p'],
    name: 'Seedance 2.6 Flash',
  },
};

function integer(value, name, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw Error(name + ' must be an integer from ' + min + ' to ' + max);
  return number;
}

function number(value, name) {
  const result = Number(value);
  if (!Number.isFinite(result) || result < 0) throw Error(name + ' must be a non-negative number');
  return result;
}

function pricingModel(catalog, variant) {
  const config = routes[variant];
  if (!['CNY', 'USD'].includes(catalog.currency)) throw Error('pricing.json currency must be CNY or USD');
  if (!Number.isFinite(Date.parse(catalog.checkedAt))) throw Error('pricing.json checkedAt must be a valid date');
  const rows = catalog.rates.filter(row => row?.id === config.canonical);
  if (rows.length === 0) return null;
  const allowedSizes = new Set(config.sizes);
  const bySize = new Map();
  let minSeconds;
  let maxSeconds;
  for (const row of rows) {
    if (row.kind !== 'video') throw Error(config.name + ' pricing.json kind must be video');
    if (row.unit !== 'second' || row.outputs !== 1) {
      throw Error(config.name + ' pricing.json rows must bill one output by second');
    }
    if (row.source !== config.source) {
      throw Error(config.name + ' pricing.json source must be exactly ' + config.source);
    }
    const field=catalog.currency==='USD'?'usd':'cny';
    if (typeof row[field] !== 'number' || !Number.isFinite(row[field]) || row[field] <= 0) {
      throw Error(config.name + ' pricing.json '+field+' must be a finite positive number');
    }
    const cny=catalog.currency==='USD'?Number((row.usd*CNY_PER_USD_CREDIT).toFixed(7)):row.cny;
    const size = typeof row.size === 'string' ? row.size.toLowerCase() : '';
    if (!allowedSizes.has(size)) throw Error(config.name + ' pricing.json has an unsupported size: ' + row.size);
    if (bySize.has(size)) throw Error(config.name + ' pricing.json repeats the ' + size + ' rate');
    if (!Number.isInteger(row.minSeconds) || !Number.isInteger(row.maxSeconds) ||
        row.minSeconds < 0 || row.maxSeconds <= row.minSeconds) {
      throw Error(config.name + ' pricing.json needs valid minSeconds and maxSeconds');
    }
    minSeconds ??= row.minSeconds;
    maxSeconds ??= row.maxSeconds;
    if (row.minSeconds !== minSeconds || row.maxSeconds !== maxSeconds) {
      throw Error(config.name + ' pricing.json rows use different duration limits');
    }
    bySize.set(size, { size, rate: cny, input: 0, meter: 'seconds' });
  }
  const sizes = config.sizes.filter(size => bySize.has(size));
  return {
    id: config.canonical,
    kind: 'video',
    name: config.name,
    sizes,
    duration: [minSeconds, maxSeconds],
    direct: true,
    group: 'default',
    url: config.source,
    checkedAt: catalog.checkedAt,
    rule: {
      kind: 'video',
      sizes,
      unit: 'second',
      min: minSeconds,
      max: maxSeconds,
      reference: 'included',
      ignoreReferenceSeconds: true,
      tiers: sizes.map(size => bySize.get(size)),
    },
  };
}

function pickModel(catalog, variant) {
  if (Array.isArray(catalog?.rates)) return pricingModel(catalog, variant);
  if (!Array.isArray(catalog?.models)) return null;
  const config = routes[variant];
  const onLRoute = model => model.url === config.source;
  const alreadySelected = catalog.models.find(model => model.id === config.canonical && model.rule && onLRoute(model));
  if (alreadySelected) return alreadySelected;
  const selected = selectModels(catalog.models).find(model => model.id === config.canonical);
  return selected?.rule && onLRoute(selected) ? selected : null;
}

function validateRates(model, variant) {
  const tiers = model.rule?.tiers;
  if (!Array.isArray(tiers) || tiers.length === 0 || tiers.some(tier => {
    const input = tier.input ?? 0;
    return typeof tier.rate !== 'number' || !Number.isFinite(tier.rate) || tier.rate <= 0 ||
      typeof input !== 'number' || !Number.isFinite(input) || input < 0 ||
      (tier.refRate !== undefined && (typeof tier.refRate !== 'number' || !Number.isFinite(tier.refRate) || tier.refRate <= 0));
  })) throw Error('Verified Seedance 2.6 ' + variant + ' rates must be finite positive numbers');
}

export function calculateSeedance26(options = {}, catalog) {
  const variant = options.model || 'standard';
  if (!routes[variant]) throw Error('model must be standard or flash');
  const data = catalog || JSON.parse(readFileSync(bundled, 'utf8'));
  const model = pickModel(data, variant);
  if (!model) throw Error('The supplied rates file has no verified Seedance 2.6 ' + variant + ' rule');
  validateRates(model, variant);
  const inputs = {
    size: String(options.resolution || '720p').toLowerCase(),
    seconds: integer(options.seconds ?? 5, 'seconds', 4, 30),
    referenceSeconds: number(options.referenceSeconds ?? 0, 'referenceSeconds'),
    count: integer(options.count ?? 1, 'count', 1, 100000),
    attempts: integer(options.attempts ?? 1, 'attempts', 1, 20),
  };
  const estimateCny = estimate(model.rule, inputs);
  if (estimateCny === null) throw Error('These inputs are not supported by the selected route');
  const checked = Date.parse(model.checkedAt || data.checkedAt);
  const fresh = Number.isFinite(checked) && Date.now() - checked >= 0 && Date.now() - checked <= MAX_AGE_MS;
  const historical = data.source && typeof data.source === 'object' && typeof data.source.note === 'string';
  const estimateUsd = Number((estimateCny / CNY_PER_USD_CREDIT).toFixed(7));
  const currency = data.currency === 'USD' ? 'USD' : 'CNY';
  return {
    model: model.name || routes[variant].name,
    routeId: routes[variant].route,
    ...inputs,
    currency,
    estimate: currency === 'USD' ? estimateUsd : estimateCny,
    estimateCny,
    estimateUsd,
    checkedAt: model.checkedAt || data.checkedAt || null,
    fresh,
    quoteStatus: historical ? 'dated-offline-snapshot' : 'calculated-from-supplied-rates',
    note: historical
      ? data.source.note
      : 'Provided rates were read locally. Historical snapshots are examples only; verify freshness before using the estimate.',
  };
}

function parse(args) {
  const values = {};
  const names = { '--model':'model', '--seconds':'seconds', '--resolution':'resolution', '--reference-seconds':'referenceSeconds', '--count':'count', '--attempts':'attempts', '--rates':'rates' };
  for (let index = 0; index < args.length; index += 2) {
    const key = names[args[index]];
    if (!key || args[index + 1] === undefined) throw Error('Use --model, --seconds, --resolution, --reference-seconds, --count, --attempts or --rates followed by a value');
    values[key] = args[index + 1];
  }
  return values;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const options = parse(process.argv.slice(2));
    const file = options.rates ? resolve(options.rates) : bundled;
    const catalog = JSON.parse(readFileSync(file, 'utf8'));
    const result = calculateSeedance26(options, catalog);
    if (options.rates) result.ratesFile = basename(file);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
