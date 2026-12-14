import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: '../..',
  server: {
    port: 5173,
    // Même origine en dev qu'en production : cookies de session sans souci de CORS.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
