import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {
  URL_ENV_DEFAULTS,
  readAdminViteProxyApiOriginFromEnv,
} from '@apartments/shared';

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'automatic',
    }),
  ],
  build: {
    chunkSizeWarningLimit: 1200,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@apartments/shared': path.resolve(__dirname, '../../packages/shared/dist'),
    },
  },
  server: {
    port: parseInt(process.env.ADMIN_PORT || '9000'),
    proxy: {
      '/api': {
        target:
          readAdminViteProxyApiOriginFromEnv(process.env) ??
          URL_ENV_DEFAULTS.devApiOrigin,
        changeOrigin: true,
        secure: false,
        ws: true,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Sending Request to the Target:', req.method, req.url);
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            console.log('Received Response from the Target:', proxyRes.statusCode, req.url);
          });
        },
      },
    },
  },
});

