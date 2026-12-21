import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('incremental Docker overlay replaces source without installing dependencies or running commands',()=>{
  const dockerfile=readFileSync('ops/Dockerfile.overlay','utf8');
  assert.match(dockerfile,/^ARG BASE_IMAGE$/m);
  assert.match(dockerfile,/^FROM \$\{BASE_IMAGE\}$/m);
  for(const folder of ['src','content','public','data','scripts']) {
    assert(dockerfile.includes(`COPY --chown=node:node ${folder} /app/${folder}`),folder+' must keep its /app path');
  }
  assert(dockerfile.includes('COPY --chown=node:node astro.config.mjs /app/astro.config.mjs'));
  const instructions=dockerfile.split('\n').filter(line=>!line.startsWith('#')).join('\n');
  assert(!/package(?:-lock)?\.json|node_modules|npm |RUN |ADD /i.test(instructions));
});
