import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/react-app/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': '/src/react-app',
    },
  },
});
