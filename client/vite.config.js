import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Same origin in development, so the session cookie works without CORS.
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:5000' },
  },
  test: { environment: 'jsdom', include: ['tests/**/*.test.{js,jsx}'] },
});
