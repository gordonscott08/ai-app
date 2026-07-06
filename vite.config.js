import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

const page = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: page('index.html'),
        neurons: page('neurons.html'),
        training: page('training.html'),
        tokens: page('tokens.html'),
        attention: page('attention.html'),
        inference: page('inference.html'),
      },
    },
  },
});
