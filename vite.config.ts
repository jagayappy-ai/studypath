import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  server: {
    proxy: {
      // Hipolabs serves plain HTTP only, so we proxy it (Vercel does the same via vercel.json).
      '/api/hipolabs': {
        target: 'http://universities.hipolabs.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/hipolabs/, ''),
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks so app updates don't invalidate library caches.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'motion',
              test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
              priority: 20,
            },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
});
