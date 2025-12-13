import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

export default defineConfig({
  build: { emptyOutDir: false },
  plugins: [preact({ prerender: { enabled: true, renderTarget: "#app" } })],
});
