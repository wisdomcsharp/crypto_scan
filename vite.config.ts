import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The web app only ever talks to our own /api server (which holds the
// Alchemy key). In dev, Vite proxies /api to the Express server so the
// key never reaches the browser.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 6173,
    proxy: {
      "/api": "http://localhost:8787",
    },
  },
  build: {
    outDir: "dist/web",
    emptyOutDir: true,
  },
});
