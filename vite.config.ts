import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@shared':    resolve(__dirname, 'shared'),
      '@cacador':   resolve(__dirname, 'games/cacador-da-amazonia/src'),
      '@desenhe':   resolve(__dirname, 'games/desenhe-isso/src'),
      '@fluxo':     resolve(__dirname, 'games/fluxo-neon/src'),
      '@icehop':    resolve(__dirname, 'games/ice-hop/src'),
      '@minigartic': resolve(__dirname, 'games/mini-gartic/src'),
    },
  },
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        'desenhe-isso': resolve(__dirname, 'games/desenhe-isso/index.html'),
        'fluxo-neon':   resolve(__dirname, 'games/fluxo-neon/index.html'),
        'ice-hop':      resolve(__dirname, 'games/ice-hop/index.html'),
        'mini-gartic':  resolve(__dirname, 'games/mini-gartic/index.html'),
      },
      output: {
        manualChunks: {
          'vendor-pixi': ['pixi.js'],
          'vendor-storage': ['localforage', 'break_infinity.js'],
        },
      },
    },
  },
});
