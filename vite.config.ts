import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" keeps the built site working from any static host path,
// including GitHub Pages project sites (https://user.github.io/repo/).
export default defineConfig({
  plugins: [react()],
  base: "./",
});