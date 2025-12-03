import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

const kioskChunkPattern = /client[\\/](?:pages[\\/]Kiosk|src[\\/]features[\\/]kiosk)/i;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "client") },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("react")) return "react-vendors";
            if (id.includes("@radix-ui")) return "radix-ui";
            if (id.includes("lucide-react")) return "icons";
            if (id.includes("date-fns")) return "date-utils";
          }
          if (kioskChunkPattern.test(id)) {
            return "kiosk-flow";
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
});
