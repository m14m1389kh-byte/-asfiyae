import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { generateSeoFiles } from './scripts/seo-plugin.ts';

/**
 * مسیر پایه سایت (base path):
 * - برای دامنه اختصاصی:  VITE_BASE_PATH=/
 * - برای صفحه پروژه:     VITE_BASE_PATH=/repository-name/
 * در GitHub Actions به‌صورت خودکار تنظیم می‌شود؛ برای اجرای محلی قابل تغییر است.
 */
const base = process.env.VITE_BASE_PATH || '/';

const seoPlugin = (): Plugin => ({
  name: 'asfiyae-seo-files',
  apply: 'build',
  closeBundle() {
    generateSeoFiles({ base, siteUrl: process.env.VITE_SITE_URL || '' });
  },
});

export default defineConfig({
  base,
  plugins: [react(), seoPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    assetsInlineLimit: 4096,
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
});
