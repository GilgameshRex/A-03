import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: '/A-03/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // 自動將打包後的 "/src/assets/" 路徑替換為 "/A-03/src/assets/"
          const fixAssetPaths = (dir: string) => {
            if (!fs.existsSync(dir)) return;
            for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
              const fullPath = path.join(dir, entry.name);
              if (entry.isDirectory()) {
                fixAssetPaths(fullPath);
              } else if (/\.(js|html|css)$/.test(entry.name)) {
                const content = fs.readFileSync(fullPath, 'utf-8');
                const updated = content
                  .replace(/(["'`])\/src\/assets\//g, '$1/A-03/src/assets/')
                  .replace(/url\(\/src\/assets\//g, 'url(/A-03/src/assets/');
                if (content !== updated) {
                  fs.writeFileSync(fullPath, updated, 'utf-8');
                }
              }
            }
          };
          fixAssetPaths(distDir);
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
