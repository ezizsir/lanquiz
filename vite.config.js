import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

import { apiRouter } from "./src/routes/api/router.js";

export default defineConfig({
  build: { emptyOutDir: false },
  plugins: [
    {
      configureServer(server) {
        server.middlewares.use(apiRouter());
      },
      name: "configure-server"
    },
    preact({ prerender: { enabled: true, renderTarget: "#app" } }),
    tailwindcss()
  ]
});
