import { defineConfig } from 'astro/config';
export default defineConfig({
  output: 'static',
  outDir: process.env.OUT_DIR || './dist/local',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { format: 'directory' },
  server: { host: '127.0.0.1' },
});
