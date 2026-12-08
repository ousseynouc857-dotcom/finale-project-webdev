import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, Vite forwards /api/... to the Express server (Lecture 10, section 28).
// Online, Render does the same job (see the rewrite in render.yaml).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
});
