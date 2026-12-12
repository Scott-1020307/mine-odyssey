
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  resolve: {
    // Babylon materials, meshes and Scene must resolve to one runtime instance.
    dedupe: ['@babylonjs/core'],
  },
  server: {
    host: true
  },
  build: {
    target: 'esnext'
  }
});
