import "urlpattern-polyfill";
import compression from "compression";
import { listen, production } from "evikit/server";
import express from "express";
import cluster from "node:cluster";
import { readFile } from "node:fs/promises";
import swaggerUi from "swagger-ui-express";

import { api } from "./src/api.js";
import { lanOrigin, syncOrigin } from "./src/lib/lan-url.js";
import { bypassProxyForLan } from "./src/lib/proxy.js";
import { ensureStorage, storageDir } from "./src/lib/storage.js";
import { prerender } from "./src/prerender.js";

syncOrigin();
bypassProxyForLan();
ensureStorage();

const app = express();
app.use(compression());
app.use(api().onRequest);
app.use("/openapi", swaggerUi.serve, swaggerUi.setup(api().openapi));
app.use("/", express.static("./dist", { index: false, redirect: false }));
app.use("/static", express.static("./static"));
app.get("/robots.txt", (_req, res) => {
  res.sendFile("static/robots.txt", { root: process.cwd() });
});
app.use("/storage", express.static(storageDir));
app.use(
  production({
    html: await readFile("./dist/index.html", "utf-8"),
    prerender
  })
);
await listen(app);
if (process.env["LANQUIZ_TEACHER_MODE"] && !cluster.isWorker) {
  printTeacherBanner();
}

/**
 * Friendly start screen for the portable teacher package (launcher.mjs sets
 * LANQUIZ_TEACHER_MODE). Plain `npm start`, dev and tests never see it.
 */
function printTeacherBanner() {
  const port = Number(process.env["PORT"]) || 5173;
  const firewall =
    process.platform == "win32"
      ? "If Windows Firewall asks to allow network access, click Allow."
      : "If a firewall asks to allow network access, click Allow.";
  console.log(
    [
      "",
      "------------------------------------------------------------",
      " Lanquiz is running.",
      ` On this laptop: http://localhost:${port}`,
      ` Students join on the same Wi-Fi: ${lanOrigin()}`,
      "   (the QR code is on the host screen)",
      process.env["LANQUIZ_INSTALLED"]
        ? " Use the Lanquiz tray icon to open or quit."
        : " Keep this window open during the lesson. Close it to stop the game.",
      ` ${firewall}`,
      "------------------------------------------------------------",
      ""
    ].join("\n")
  );
}
