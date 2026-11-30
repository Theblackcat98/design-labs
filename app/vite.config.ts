import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// base './' keeps the build portable: GitHub Pages sub-paths, file previews, any static host.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'jsdom', globals: true, include: ['src/test/**/*.test.{ts,tsx}'] },
});
