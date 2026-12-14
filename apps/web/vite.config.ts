import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Version du build : le commit sur Vercel, l'heure du build ailleurs.
const version =
  (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7) ||
  new Date().toISOString().slice(0, 16).replace('T', ' ');

/** Écrit dist/version.json : l'appli ouverte le relit pour savoir qu'une mise à jour existe. */
const versionFile: Plugin = {
  name: 'learn-version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), versionFile],
  define: { __APP_VERSION__: JSON.stringify(version) },
  envDir: '../..',
  server: {
    port: 5173,
    // Même origine en dev qu'en production : cookies de session sans souci de CORS.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
