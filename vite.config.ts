import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const httpsCert = process.env.HTTPS_CERT;
const httpsKey = process.env.HTTPS_KEY;
const httpsConfig =
  httpsCert && httpsKey && fs.existsSync(httpsCert) && fs.existsSync(httpsKey)
    ? {
        cert: fs.readFileSync(httpsCert),
        key: fs.readFileSync(httpsKey),
      }
    : undefined;

const allowedHosts = process.env.VITE_ALLOWED_HOSTS
  ? process.env.VITE_ALLOWED_HOSTS.split(',')
      .map((host) => host.trim())
      .filter(Boolean)
  : undefined;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    ...(allowedHosts?.length ? { allowedHosts } : {}),
    https: httpsConfig,
  },
  preview: {
    port: 4188,
    host: true,
    ...(allowedHosts?.length ? { allowedHosts } : {}),
    https: httpsConfig,
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
