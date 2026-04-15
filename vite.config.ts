import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/revelacion/",
  server: {
    host: true,
    port: 2020,
  },
});
