import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// "preview" mode swaps on-device storage for in-memory storage (for sandboxed iframes).
export default defineConfig(({ mode }) => ({
  base: './',
  define: mode === 'preview' ? { 'window.localStorage': 'undefined' } : {},
  plugins: [react()],
  resolve: {
    alias: {
      '@storage': path.resolve(__dirname, mode === 'preview' ? 'src/lib/storage.memory.ts' : 'src/lib/storage.device.ts'),
    },
  },
}));
