import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relativne putanje: potrebno i za Capacitor
  server: { host: true, port: 5173 },
  build: { chunkSizeWarningLimit: 1800 },
});
