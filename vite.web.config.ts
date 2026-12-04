import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Web demo build: the renderer plus the in-browser engine (src/web), as static files in dist/web. */
export default defineConfig({
  root: resolve(__dirname, 'src/web'),
  base: './', // works from any static host path, e.g. GitHub Pages
  plugins: [react()],
  resolve: { alias: { '@shared': resolve(__dirname, 'src/shared') } },
  server: { fs: { allow: [__dirname] } },
  build: { outDir: resolve(__dirname, 'dist/web'), emptyOutDir: true },
});
