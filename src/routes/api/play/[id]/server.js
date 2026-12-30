import { getI18n } from "evikit";
import { endpoint, json, text } from "evikit/server";

import { playGameResponse } from "../../../../lib/db/index.js";
import { PlayIdGet } from "./types.js";

export const PlayIdServer = {
  get: endpoint(PlayIdGet, async ({ input }) => {
    const i18n = await getI18n(input.lang);
    const response = playGameResponse(input.id);
    if (!response) {
      return text(i18n.gettext("Quiz not found"), 404);
    }
    return json(response);
  })
};
