import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

/**
 * Injects Vite's built JS/CSS/WOFF2 asset paths into dist/sw.js PRECACHE_ASSETS
 * so even first-visit offline reloads work 100% reliably on root & subpaths.
 */
function pwaPrecacheAssetsPlugin(): Plugin {
  return {
    name: 'tadabbur-pwa-precache-assets',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath) || !fs.existsSync(assetsDir)) return;

      const builtAssets = fs
        .readdirSync(assetsDir)
        .filter((f) => /\.(js|css|woff2|svg|png|webp)$/i.test(f) && !f.endsWith('.map'))
        .map((f) => `./assets/${f}`);

      const swSrc = fs.readFileSync(swPath, 'utf-8');
      const marker = "'./fonts/cairo.woff2'";
      if (!swSrc.includes(marker) || builtAssets.length === 0) return;

      const injectedList = [marker, ...builtAssets.map((a) => `'${a}'`)].join(',\n  ');
      const updated = swSrc.replace(marker, injectedList);
      fs.writeFileSync(swPath, updated, 'utf-8');
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), pwaPrecacheAssetsPlugin()],
  base: './', // Ensures static deployment compatibility (e.g. GitHub Pages subpaths)
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
