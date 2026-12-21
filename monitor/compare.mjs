#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  buildDashboardReport,
  compareMonitor,
  comparisonWindows,
  definitions,
  formatText,
  lastCompleteUtcDay,
  parseCitations,
  sites,
} from './compare-core.mjs';

export {
  buildDashboardReport,
  compareMonitor,
  comparisonWindows,
  definitions,
  formatText,
  lastCompleteUtcDay,
  parseCitations,
  sites,
};

function readJson(path) {
  return JSON.parse(readFileSync(path === '-' ? 0 : path, 'utf8'));
}

function main() {
  const { values } = parseArgs({
    options: {
      input: { type: 'string', multiple: true },
      citations: { type: 'string' },
      through: { type: 'string' },
      format: { type: 'string', default: 'json' },
    },
    strict: true,
  });
  if (!values.input?.length) throw Error('Provide at least one --input JSON file from query.mjs or the monitor snapshot');
  if (!['json', 'text'].includes(values.format)) throw Error('--format must be json or text');
  const inputs = values.input.map(readJson);
  const citations = values.citations ? parseCitations(readJson(values.citations)) : null;
  const report = compareMonitor(inputs, citations, values.through || null);
  console.log(values.format === 'text' ? formatText(report) : JSON.stringify(report, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
