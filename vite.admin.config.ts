import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// The admin panel: a separate app in admin/, deployed as its own Vercel
// project. It shares components, styles and translations with the website.
export default defineConfig({
  root: path.resolve(import.meta.dirname, 'admin'),
  publicDir: path.resolve(import.meta.dirname, 'public'),
  envDir: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  server: { port: 5174 },
  preview: { port: 4174 },
  build: {
    outDir: path.resolve(import.meta.dirname, process.env.ADMIN_OUT_DIR ?? 'dist-admin'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 30,
            },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
});
