import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Generates an accurate offline precache list inside dist/sw.js from all
 * emitted build artifacts so the PWA works completely offline.
 */
function pwaPrecachePlugin(): Plugin {
  return {
    name: 'exam-center-pwa-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const collectFiles = (dir: string, base = ''): string[] => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        const files: string[] = [];
        for (const entry of entries) {
          const rel = base ? `${base}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            files.push(...collectFiles(path.join(dir, entry.name), rel));
          } else if (entry.name !== 'sw.js') {
            files.push(`./${rel}`);
          }
        }
        return files;
      };

      const precacheUrls = Array.from(new Set(['./', ...collectFiles(distDir)]));
      const buildCacheName = `exam-command-center-${Date.now().toString(36)}`;
      const swTemplate = fs.readFileSync(swPath, 'utf8');
      const updated = swTemplate
        .replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = '${buildCacheName}';`)
        .replace(
          'const PRECACHE_URLS = [\'./\', \'./index.html\', \'./manifest.webmanifest\', \'./icon.png\', \'./avatar.jpg\', \'./backdrop.jpg\'];',
          `const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};`
        );
      fs.writeFileSync(swPath, updated, 'utf8');
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), pwaPrecachePlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
