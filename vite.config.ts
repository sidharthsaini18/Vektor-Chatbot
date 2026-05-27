import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    preact({
      devtoolsInProd: false,
    })
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'apps/widget/index.html'),
        loader: resolve(__dirname, 'apps/widget/src/widget/loader.js'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'loader') {
            return 'loader.js';
          }
          return 'assets/[name]-[hash].js';
        },
      },
    },
  },
  server: {
    port: 3000,
    cors: true,
  },
});
