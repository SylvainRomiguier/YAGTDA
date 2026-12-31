import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  test: {
    environment: 'happy-dom',
    server: {
      // vuetify ships .css imports that node's loader can't handle untransformed
      deps: { inline: ['vuetify'] },
    },
  },
});
