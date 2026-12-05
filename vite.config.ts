import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function fixAssetPaths(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      fixAssetPaths(fullPath);
    } else if (entry.name.endsWith('.js') || entry.name.endsWith('.css') || entry.name.endsWith('.html')) {
      let content = fs.readFileSync(fullPath, 'utf-8');
      if (content.includes('/src/assets/') || content.includes('/assets/aistudio/')) {
        content = content
          .replace(/(?<!\/hbj)\/src\/assets\//g, '/hbj/src/assets/')
          .replace(/(?<!\/hbj)\/assets\/aistudio\//g, '/hbj/assets/aistudio/');
        fs.writeFileSync(fullPath, content, 'utf-8');
      }
    }
  }
}

export default defineConfig({
  base: '/hbj/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-and-fix-unbundled-assets',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) return;
        const distDir = path.resolve(__dirname, 'dist');
        const srcAssets = path.resolve(__dirname, 'src/assets');
        const distAssets = path.resolve(distDir, 'src/assets');
        if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
        }
        if (fs.existsSync(distDir)) {
          fixAssetPaths(distDir);
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true as const,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
