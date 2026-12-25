import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Each domain is rendered in its own process with SITE_DOMAIN set. Resolve the
// site-specific visual layer through a virtual stylesheet so t2do never ships
// the Lonemade or docs CSS (and vice versa).
const siteType = { 'lonemade.com': 'studio', 't2do.cc': 'tool', 'lonemade.cn': 'docs' }[process.env.SITE_DOMAIN || 'lonemade.com'] || 'studio';
const siteStylesheet = { studio: 'studio.css', tool: 'tool.css', docs: 'docs.css' }[siteType];
const siteStyles = {
  name: 'sundas-site-styles',
  resolveId(id) {
    if (id === 'virtual:sundas-site.css') return '\0virtual:sundas-site.css';
  },
  load(id) {
    if (id === '\0virtual:sundas-site.css') return readFileSync(resolve('src', siteStylesheet), 'utf8');
  },
};

export default defineConfig({
  output: 'static',
  outDir: process.env.OUT_DIR || './dist/local',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { format: 'directory' },
  server: { host: '127.0.0.1' },
  vite: { plugins: [siteStyles] },
});
