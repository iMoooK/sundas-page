#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

const routes = {
  standard: 'seedance-2-6-second-line-l',
  flash: 'seedance-2-6-flash-second-line-l',
};

function integer(value, name, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw Error(name + ' must be an integer from ' + min + ' to ' + max);
  }
  return number;
}

export function seedance26Request(options = {}) {
  const variant = options.model || 'standard';
  const model = routes[variant] || routes[variant === 'seedance-2-6-flash' ? 'flash' : variant === 'seedance-2-6' ? 'standard' : ''];
  if (!model) throw Error('model must be standard, flash, seedance-2-6 or seedance-2-6-flash');
  const seconds = integer(options.seconds ?? 5, 'seconds', 4, 30);
  const resolution = String(options.resolution || '720p').toLowerCase();
  const sizes = model === routes.flash ? ['720p', '1080p'] : ['720p', '1080p', '4k'];
  if (!sizes.includes(resolution)) throw Error('resolution for this variant must be one of ' + sizes.join(', '));
  const aspect = String(options.aspect || '16:9');
  if (!['16:9', '9:16', '1:1'].includes(aspect)) throw Error('aspect must be 16:9, 9:16 or 1:1');
  const prompt = String(options.prompt ?? 'A slow push-in on a celadon cup beside a window. Keep the handle on the right. No cuts.').trim();
  if (!prompt || prompt.length > 1500) throw Error('prompt must contain 1 to 1500 characters');
  return { model, prompt, seconds, resolution, aspect_ratio: aspect };
}

function parse(args) {
  const values = {};
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index];
    const value = args[index + 1];
    if (!flag?.startsWith('--') || value === undefined) throw Error('Use --model, --seconds, --resolution, --aspect or --prompt followed by a value');
    values[flag.slice(2)] = value;
  }
  return values;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(seedance26Request(parse(process.argv.slice(2))), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
