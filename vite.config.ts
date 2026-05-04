import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/** Apenas para `npm run dev`: onde está o Spring Boot (por defeito 8080). */
const backendTarget = process.env.BACKEND_URL ?? "http://127.0.0.1:8080";

export default defineConfig({
  // sockjs-client assume Node (`global`); no browser/Vite isso quebra o arranque da app.
  define: {
    global: "globalThis",
  },
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: backendTarget, changeOrigin: true },
      "/ws": { target: backendTarget, ws: true, changeOrigin: true },
    },
  },
  test: {
    environment: "jsdom",
    globals: false,
  },
});
