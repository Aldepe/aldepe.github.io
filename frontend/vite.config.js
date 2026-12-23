import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { siteFiles } from './scripts/site-files.js';

// Files written by the backend export (ADR-0012). Locally they are served as they are, so the site works
// without the backend running.
const exported = fileURLToPath(new URL('../build/site/', import.meta.url));

const serveExported = {
  name: 'serve-exported-api',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '');
      const file = exported + path;
      if (!path.startsWith('api/v1/') || path.includes('..') || !existsSync(file)) return next();
      res.setHeader('Content-Type', 'application/json');
      res.end(readFileSync(file));
    });
  },
};

export default defineConfig({
  // Relative paths, so the build works from any folder.
  base: './',
  plugins: [serveExported, siteFiles()],
  server: {
    proxy: {
      // Files not exported yet go to the backend: api/v1/resume.es.json becomes /api/v1/resume?lang=es.
      // BACKEND sets where it runs, if not on port 8080.
      '/api/v1': {
        target: process.env.BACKEND ?? 'http://localhost:8080',
        rewrite: (path) => path.replace(/\.(en|ca|es)\.json$/, '?lang=$1').replace(/\.json$/, ''),
      },
    },
  },
  // The preview serves the built site, which already has the exported files in dist/api.
  preview: {
    proxy: {},
  },
});
