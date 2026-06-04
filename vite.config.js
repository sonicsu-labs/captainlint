import { defineConfig } from 'vite';

export default defineConfig({
  // Use relative paths so the app works when deployed to GitHub Pages subpath
  base: './',
  server: {
    // SECURITY: Only listen on localhost during development
    host: '127.0.0.1',
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
});
