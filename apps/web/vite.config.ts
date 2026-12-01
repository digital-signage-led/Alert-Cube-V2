import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(rootDir, '../..');

// GitHub Pages project site: set VITE_BASE_PATH=/repo-name/ when deploying.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  resolve: {
    alias: {
      '@domain': path.resolve(repoRoot, 'packages/domain'),
      '@fixtures': path.resolve(repoRoot, 'fixtures'),
    },
  },
  server: {
    fs: {
      allow: [repoRoot],
    },
  },
});
