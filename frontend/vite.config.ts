import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "/assets/uwm_hrms_mobile/frontend/",
  build: {
    manifest: true,
    outDir: "../uwm_hrms_mobile/public/frontend",
    emptyOutDir: true,
    sourcemap: false
  }
});
