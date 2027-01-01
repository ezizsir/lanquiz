import "urlpattern-polyfill";
import { route, router } from "evikit/server";

import pkg from "../package.json" with { type: "json" };
import { db } from "./lib/db/index.js";
import { acceptLanguages } from "./lib/index.js";
import { CreateServer } from "./routes/api/create/server.js";
import { DetailsSlugIdDeleteServer } from "./routes/api/details/[slug]/[id]/delete/server.js";
import { DetailsSlugIdHostServer } from "./routes/api/details/[slug]/[id]/host/server.js";
import { DetailsSlugIdServer } from "./routes/api/details/[slug]/[id]/server.js";
import { HostPinAskServer } from "./routes/api/host/[pin]/ask/server.js";
import { HostPinKickServer } from "./routes/api/host/[pin]/kick/server.js";
import { HostPinRevealServer } from "./routes/api/host/[pin]/reveal/server.js";
import { HostPinServer } from "./routes/api/host/[pin]/server.js";
import { ImportJsonServer } from "./routes/api/import/json/server.js";
import { ImportServer } from "./routes/api/import/server.js";
import { JoinPinServer } from "./routes/api/join/[pin]/server.js";
import { PlayIdPickServer } from "./routes/api/play/[id]/pick/server.js";
import { PlayIdServer } from "./routes/api/play/[id]/server.js";
import { PlayIdUserServer } from "./routes/api/play/[id]/user/server.js";
import { PlayServer } from "./routes/api/play/server.js";
import { QuestionIdAfterServer } from "./routes/api/question/[id]/after/server.js";
import { QuestionIdDeleteServer } from "./routes/api/question/[id]/delete/server.js";
import { QuestionIdServer } from "./routes/api/question/[id]/server.js";
import { QuestionServer } from "./routes/api/question/server.js";
import { HomeServer } from "./routes/api/server.js";

acceptLanguages();

export function api() {
  return router(
    { db, pkg },
    route("/api", HomeServer),
    route("/api/create", CreateServer),
    route("/api/details/:slug/:id", DetailsSlugIdServer),
    route("/api/details/:slug/:id/delete", DetailsSlugIdDeleteServer),
    route("/api/details/:slug/:id/host", DetailsSlugIdHostServer),
    route("/api/host/:pin", HostPinServer),
    route("/api/host/:pin/ask", HostPinAskServer),
    route("/api/host/:pin/kick", HostPinKickServer),
    route("/api/host/:pin/reveal", HostPinRevealServer),
    route("/api/import", ImportServer),
    route("/api/import/json", ImportJsonServer),
    route("/api/play", PlayServer),
    route("/api/play/:id", PlayIdServer),
    route("/api/play/:id/pick", PlayIdPickServer),
    route("/api/play/:id/user", PlayIdUserServer),
    route("/api/question", QuestionServer),
    route("/api/question/:id", QuestionIdServer),
    route("/api/question/:id/after", QuestionIdAfterServer),
    route("/api/question/:id/delete", QuestionIdDeleteServer),
    route("/join/:pin", JoinPinServer)
  );
}
