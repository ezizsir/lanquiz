import { route, ssr } from "evikit";

import { acceptLanguages } from "./lib/index.js";
import { CreatePage } from "./routes/create/page.js";
import { DetailsSlugIdPage } from "./routes/details/[slug]/[id]/page.js";
import { ErrorPage } from "./routes/error.js";
import { HostPinPage } from "./routes/host/[pin]/page.js";
import { ImportPage } from "./routes/import/page.js";
import { HomePage } from "./routes/page.js";
import { PlayIdPage } from "./routes/play/[id]/page.js";

acceptLanguages();

export const prerender = ssr(
  { ErrorPage },
  route("/", HomePage),
  route("/create", CreatePage),
  route("/details/:slug/:id", DetailsSlugIdPage),
  route("/host/:pin", HostPinPage),
  route("/import", ImportPage),
  route("/play/:id", PlayIdPage)
);
