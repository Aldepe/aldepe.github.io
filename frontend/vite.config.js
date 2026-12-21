import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the build works from any folder.
  base: './',
  server: {
    proxy: {
      // The site reads api/v1/resume.json. Locally the same request goes to the backend as /api/v1/resume.
      '/api/v1': {
        target: 'http://localhost:8080',
        rewrite: (path) => path.replace(/\.json$/, ''),
      },
    },
  },
  // The preview serves the built site, which already has the exported files in dist/api.
  preview: {
    proxy: {},
  },
});
