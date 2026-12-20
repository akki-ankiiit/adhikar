import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'local-quotation-api',
    async configureServer(server) { (await import('./server/dev.js')).install(server); },
    async configurePreviewServer(server) { (await import('./server/dev.js')).install(server); },
  }],
  build: { rollupOptions: { input: { app: 'index.html', calculator: 'calculator.html' } } },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
});
