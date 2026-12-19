import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// In development, /api calls are proxied to the Express server, so no CORS setup is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.js' },
});
