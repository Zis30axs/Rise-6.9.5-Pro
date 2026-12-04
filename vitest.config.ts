import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { unreadCityOfflinePackPlugin } from './offline-pack-plugin';

export default defineConfig({
  assetsInclude: ['**/*.glb'],
  plugins: [unreadCityOfflinePackPlugin(), vue()],
  // Model decoding and page mounts share the CPU when every file runs in parallel.
  test: { environment: 'jsdom', testTimeout: 30_000, include: ['tests/**/*.test.ts', 'tests/**/*.test.js'] },
});
