import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Riusa il layer shared di flow-manager — nessuna duplicazione
      '@shared': path.resolve(__dirname, '../flow-manager/src/shared'),
    },
  },
  server: {
    allowedHosts: true,
  },
});
