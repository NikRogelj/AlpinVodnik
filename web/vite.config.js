import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // ne preklopi na drug port — mora se ujemati s CORS_ORIGINS v backendu
  },
});
