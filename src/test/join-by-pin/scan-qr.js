import { render, waitFor } from "@testing-library/preact";
import { getI18n, Router } from "evikit";
import { equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import test, { after } from "node:test";
import { h } from "preact";
import { Route } from "preact-iso";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { lanOrigin } from "../../lib/lan-url.js";
import { jsdom, temporary } from "../../lib/testing.js";
import { HostPinPage } from "../../routes/host/[pin]/page.js";

test("Scanning the QR code on the Game PIN page connects a player to the quiz.", async () => {
  const [quiz] = db.Quiz.upsert({
    createdAt: Date.now(),
    creatorUsername: randomBytes(8).toString("hex"),
    description: randomBytes(8).toString("hex"),
    slug: randomBytes(8).toString("hex"),
    title: randomBytes(8).toString("hex")
  });
  ok(quiz);
  after(() => {
    db.Quiz.delete({ id: quiz.id });
  });

  const [host] = db.Host.upsert({
    createdAt: Date.now(),
    pin: randomInt(0, 1e7),
    quizId: quiz.id
  });
  ok(host);
  after(() => {
    db.Host.delete({ pin: host.pin });
  });

  const { origin } = await temporary({ api });
  const i18n = await getI18n();
  const joinUrl = `${lanOrigin()}/join/${encodeURIComponent(host.pin)}`;

  await jsdom(`${origin}/host/${encodeURIComponent(host.pin)}`);
  const hostPinPage = render(
    h(
      Router,
      { i18n, origin },
      h(Route, { component: HostPinPage, path: "/host/:pin" })
    )
  );
  await waitFor(() => hostPinPage.getByText(host.pin));

  const link = [...hostPinPage.container.querySelectorAll("a")].find(
    (node) => node.getAttribute("href") == joinUrl
  );
  ok(link);
  const qr = [...hostPinPage.container.querySelectorAll("svg")].find(
    (node) => node.getAttribute("aria-label") == joinUrl
  );
  ok(qr?.querySelector("path")?.getAttribute("d"));

  // Scan the QR code on a phone: the join link creates a play and redirects
  // to it.
  const scanned = await fetch(
    `${origin}/join/${encodeURIComponent(host.pin)}`,
    {
      redirect: "manual"
    }
  );
  equal(scanned.status, 302);
  const location = scanned.headers.get("location");
  ok(location);
  const play = db.Play.select().find(({ hostPin }) => hostPin == host.pin);
  ok(play);
  equal(location, `/play/${encodeURIComponent(play.id)}`);
  equal(scanned.headers.getSetCookie().join(), `playId=${play.id}; path=/`);

  // Opening the same link again, with the cookie set, continues the same play.
  const reopened = await fetch(
    `${origin}/join/${encodeURIComponent(host.pin)}`,
    {
      headers: { cookie: `playId=${play.id}` },
      redirect: "manual"
    }
  );
  equal(reopened.status, 302);
  equal(reopened.headers.get("location"), location);
  equal(
    db.Play.select().filter(({ hostPin }) => hostPin == host.pin).length,
    1
  );

  // A link with an unknown PIN is not found.
  let unknownPin = 0;
  while (db.Host.select().some(({ pin }) => pin == unknownPin)) {
    unknownPin++;
  }
  const unknown = await fetch(`${origin}/join/${unknownPin}`, {
    redirect: "manual"
  });
  equal(unknown.status, 404);

  after(() => {
    db.Play.delete({ id: play.id });
  });
});
