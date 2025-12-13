import express from "express";
import { attachRouting, createConfig } from "express-zod-api";
import ViteExpress from "vite-express";

import { apiServer } from "./src/routes/api/+server.js";
import { apiAllHostsServer } from "./src/routes/api/all-hosts/+server.js";
import { apiDetailsSlugIdServer } from "./src/routes/api/details/[slug]/[id]/+server.js";
import { apiDetailsSlugIdHostServer } from "./src/routes/api/details/[slug]/[id]/host/+server.js";
import { apiHostPinServer } from "./src/routes/api/host/[pin]/+server.js";
import { apiHostPinAskServer } from "./src/routes/api/host/[pin]/ask/+server.js";
import { apiImportServer } from "./src/routes/api/import/+server.js";
import { apiPlayServer } from "./src/routes/api/play/+server.js";
import { apiPlayIdServer } from "./src/routes/api/play/[id]/+server.js";
import { apiPlayIdPickServer } from "./src/routes/api/play/[id]/pick/+server.js";
import { apiPlayIdUserServer } from "./src/routes/api/play/[id]/user/+server.js";

const app = express();
app.use(express.urlencoded());

const config = createConfig({ app, cors: false });
const routing = /**@type{import("express-zod-api").Routing}*/ ({
  "/:lang/api": apiServer,
  "/:lang/api/all-hosts": apiAllHostsServer,
  "/:lang/api/details/:slug/:id": apiDetailsSlugIdServer,
  "/:lang/api/details/:slug/:id/host": apiDetailsSlugIdHostServer,
  "/:lang/api/host/:pin": apiHostPinServer,
  "/:lang/api/host/:pin/ask": apiHostPinAskServer,
  "/:lang/api/import": apiImportServer,
  "/:lang/api/play": apiPlayServer,
  "/:lang/api/play/:id": apiPlayIdServer,
  "/:lang/api/play/:id/pick": apiPlayIdPickServer,
  "/:lang/api/play/:id/user": apiPlayIdUserServer,
});
attachRouting(config, routing);

const port = Number(process.env.PORT) || 3000;
ViteExpress.listen(app, port, () => console.log(`Listening on ${port}...`));
