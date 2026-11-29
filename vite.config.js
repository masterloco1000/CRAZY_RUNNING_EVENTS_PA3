import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import api from './server/api.js';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'crazy-running-api',
      configureServer(server) {
        server.middlewares.use('/api', api);
      },
      configurePreviewServer(server) {
        server.middlewares.use('/api', api);
      },
    },
  ],
});