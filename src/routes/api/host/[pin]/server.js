import { getI18n } from "evikit";
import { endpoint, json, text } from "evikit/server";

import { hostGameResponse } from "../../../../lib/db/index.js";
import { lanOrigin } from "../../../../lib/lan-url.js";
import { HostPinGet } from "./types.js";

export const HostPinServer = {
  get: endpoint(HostPinGet, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const response = hostGameResponse(Number(input.pin));
    if (!response) {
      return text(i18n.gettext("Quiz not found"), 404);
    }
    return json({ ...response, origin: lanOrigin() });
  })
};
