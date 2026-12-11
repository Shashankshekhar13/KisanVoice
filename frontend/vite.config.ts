import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api/v1/auth": "http://localhost:5000",
      "/api/v1/crops": "http://localhost:5000",
      "/api/v1/farms": "http://localhost:5000",
      "/api/v1/plots": "http://localhost:5000",
      "/api/v1/cycles": "http://localhost:5000",
      "/api": "http://localhost:8000",
    },
  },
});
