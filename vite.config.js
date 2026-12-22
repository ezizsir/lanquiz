import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { analyzer } from "vite-bundle-analyzer";

import { api } from "./src/api.js";
import { bypassProxyForLan } from "./src/lib/proxy.js";

bypassProxyForLan();

export default defineConfig({
  plugins: [
    analyzer({ analyzerMode: "static" }),
    {
      configureServer(server) {
        server.middlewares.use(api().onRequest);
      },
      name: "configure-server"
    },
    preact({ prerender: { enabled: true, renderTarget: "#app" } }),
    tailwindcss()
  ]
});
