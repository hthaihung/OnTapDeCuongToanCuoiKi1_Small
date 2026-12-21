import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const MIME_MAP: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

/**
 * Local-only middleware serving private extracted bank assets from `.local-bank/`.
 * NEVER placed under `public/`, so `vite build` NEVER copies private files into `dist/`.
 */
function localPrivateBankPlugin() {
  const bankRoot = path.resolve(process.cwd(), '.local-bank');

  const attach = (middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void }) => {
    middlewares.use((req, res, next) => {
      const urlPath = (req.url || '').split('?')[0];
      if (!urlPath.startsWith('/bank-data/') && !urlPath.startsWith('/bank-media/')) {
        return next();
      }
      const rel = path.normalize(urlPath.replace(/^\/+/, ''));
      const abs = path.resolve(bankRoot, rel);
      if (!abs.startsWith(bankRoot) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const ext = path.extname(abs).toLowerCase();
      res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream');
      fs.createReadStream(abs).pipe(res);
    });
  };

  return {
    name: 'local-private-bank-middleware',
    configureServer(server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }) {
      attach(server.middlewares);
    },
    configurePreviewServer(server: { middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => void } }) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), localPrivateBankPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          katex: ['katex'],
        },
      },
    },
  },
});
