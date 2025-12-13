import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

import { apiRouter } from "./src/routes/api/router.js";

export default defineConfig({
  build: { emptyOutDir: false },
  plugins: [
    preact({ prerender: { enabled: true, renderTarget: "#app" } }),
    (() => ({
      configureServer(server) {
        server.middlewares.use(apiRouter());
      },
      name: "configure-server",
    }))(),
  ],
});
