import { equal, ok } from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import { get as httpGet } from "node:http";
import test, { after } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { api } from "../../api.js";
import { db } from "../../lib/db/index.js";
import { temporary } from "../../lib/testing.js";

/**
 * @typedef {{ emoji?: string | undefined, id: string, name?: string | undefined, nick?: string | undefined }} LiveUser
 * @typedef {{ Choice: { answer: string, id: string }[], id: string, image?: { alt?: string | undefined } | undefined, question: string, unanswered: boolean }} LiveQuestion
 * @typedef {{ createdAt?: number, Play: { Pick: { choiceId: string }[], score: { streak: number }, user: LiveUser }[], question?: LiveQuestion | undefined }} LiveHost
 * @typedef {{ host: LiveHost, quiz: { title: string }, user: LiveUser }} SseData
 */

/**
 * @param {string} url
 */
function openSse(url) {
  /** @type {SseData[]} */
  const frames = [];
  const req = httpGet(
    url,
    { headers: { Accept: "text/event-stream" } },
    (res) => {
      res.setEncoding("utf8");
      let buffer = "";
      res.on("data", (chunk) => {
        buffer += chunk;
        let index;
        while ((index = buffer.indexOf("\n\n")) >= 0) {
          const raw = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);
          if (!raw.startsWith("data: ")) {
            continue;
          }
          const payload = JSON.parse(raw.slice(6));
          if (payload.statusCode == 200) {
            frames.push(JSON.parse(payload.body));
          }
        }
      });
    }
  );
  req.on("error", () => undefined);
  return { frames, req };
}

/**
 * @param {{ frames: SseData[] }} client
 * @param {string} label
 * @param {(data: SseData) => boolean} predicate
 */
async function waitForFrame(client, label, predicate) {
  const deadline = Date.now() + 5000;
  for (;;) {
    const found = client.frames.find(predicate);
    if (found) {
      return found;
    }
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for SSE frame: ${label}`);
    }
    await sleep(25);
  }
}

test("Pick, User, Ask and every rendered table change pushes SSE updates to host and play.", async () => {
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

  const [question] = db.Question.upsert({
    priority: 0,
    question: randomBytes(8).toString("hex"),
    quizId: quiz.id,
    time: 60e3
  });
  ok(question);
  after(() => {
    db.Question.delete({ id: question.id });
  });

  const choices = db.Choice.upsert(
    ...[0, 1, 2, 3].map((priority) => ({
      answer: randomBytes(8).toString("hex"),
      correct: priority == 0 ? 1 : 0,
      priority,
      questionId: question.id
    }))
  );
  ok(choices.length == 4);
  const choice0 = choices[0];
  const choice1 = choices[1];
  ok(choice0);
  ok(choice1);
  after(() => {
    db.Choice.delete({ id: choices.map(({ id }) => id) });
  });

  let pin = randomInt(1_000_000, 10_000_000);
  while (db.Host.select({ pin }).length) {
    pin = randomInt(1_000_000, 10_000_000);
  }
  db.Host.upsert({ createdAt: 0, pin, quizId: quiz.id });
  after(() => {
    db.Host.delete({ pin });
  });

  const [user] = db.User.upsert({
    createdAt: Date.now(),
    emoji: "🙂",
    nick: "sse-" + randomBytes(3).toString("hex")
  });
  ok(user);
  after(() => {
    db.User.delete({ id: user.id });
  });

  const [play] = db.Play.upsert({
    createdAt: Date.now(),
    hostPin: pin,
    userId: user.id
  });
  ok(play);
  after(() => {
    db.Pick.delete({ playId: play.id });
    db.Play.delete({ id: play.id });
  });
  after(() => {
    db.Ask.delete({ hostPin: pin });
  });

  const imageId = "sse-image-" + randomBytes(4).toString("hex");
  after(() => {
    db.Image.delete({ id: imageId });
  });

  const { origin } = await temporary({ api });
  const hostSse = openSse(`${origin}/api/host/${pin}`);
  const playSse = openSse(`${origin}/api/play/${encodeURIComponent(play.id)}`);

  try {
    // Wait for the SSE requests to reach the server and subscribe.
    await sleep(250);
    // Handshake: both SSE connections are subscribed once a User update arrives.
    const handshakeNick = "handshake-" + randomBytes(3).toString("hex");
    db.User.update({ id: user.id, set: { nick: handshakeNick } });
    await waitForFrame(
      hostSse,
      "host handshake user nick",
      (data) => data.host.Play[0]?.user.nick == handshakeNick
    );
    await waitForFrame(
      playSse,
      "play handshake user nick",
      (data) => data.user.nick == handshakeNick
    );

    // Ask table: asking a question updates both pages.
    const ask = db.Ask.upsert({
      createdAt: Date.now(),
      hostPin: pin,
      questionId: question.id
    })[0];
    ok(ask);
    await waitForFrame(
      hostSse,
      "host asked question",
      (data) => data.host.question?.id == question.id
    );
    await waitForFrame(
      playSse,
      "play asked question",
      (data) => data.host.question?.id == question.id
    );

    // Pick table: a pick updates revealed state and score.
    const pickAt = Date.now();
    db.Pick.upsert({
      choiceId: choice0.id,
      createdAt: pickAt,
      playId: play.id
    });
    await waitForFrame(
      hostSse,
      "host pick revealed",
      (data) =>
        data.host.question?.unanswered == false &&
        data.host.Play[0]?.score.streak == 1
    );
    await waitForFrame(
      playSse,
      "play own pick",
      (data) =>
        !!data.host.Play[0]?.Pick.some(
          ({ choiceId }) => choiceId == choice0.id
        ) && data.host.question?.unanswered == false
    );

    // User table: renaming shows up on the leaderboard.
    const renamedNick = "renamed-" + randomBytes(3).toString("hex");
    db.User.update({ id: user.id, set: { nick: renamedNick } });
    await waitForFrame(
      hostSse,
      "host renamed player",
      (data) => data.host.Play[0]?.user.nick == renamedNick
    );
    await waitForFrame(
      playSse,
      "play renamed user",
      (data) => data.user.nick == renamedNick
    );

    // Play table: a new join appears in the leaderboard.
    const [user2] = db.User.upsert({
      createdAt: Date.now(),
      emoji: "😎",
      nick: "sse2-" + randomBytes(3).toString("hex")
    });
    ok(user2);
    after(() => {
      db.Play.delete({ userId: user2.id });
      db.User.delete({ id: user2.id });
    });
    // Let the User-only event settle (it does not change the payload).
    await sleep(250);
    db.Play.upsert({ createdAt: Date.now(), hostPin: pin, userId: user2.id });
    await waitForFrame(
      hostSse,
      "host new play",
      (data) => data.host.Play.length == 2
    );
    await waitForFrame(
      playSse,
      "play new leaderboard entry",
      (data) => data.host.Play.length == 2
    );

    // Question table: editing the active question text updates both pages.
    const changedQuestion =
      "changed question " + randomBytes(4).toString("hex");
    db.Question.update({
      id: question.id,
      set: { question: changedQuestion }
    });
    await waitForFrame(
      hostSse,
      "host question edit",
      (data) => data.host.question?.question == changedQuestion
    );
    await waitForFrame(
      playSse,
      "play question edit",
      (data) => data.host.question?.question == changedQuestion
    );

    // Choice table: editing an answer updates both pages.
    const changedAnswer = "changed answer " + randomBytes(4).toString("hex");
    db.Choice.update({ id: choice1.id, set: { answer: changedAnswer } });
    await waitForFrame(hostSse, "host choice edit", (data) =>
      Boolean(
        data.host.question?.Choice.some(
          ({ answer, id }) => id == choice1.id && answer == changedAnswer
        )
      )
    );
    await waitForFrame(playSse, "play choice edit", (data) =>
      Boolean(
        data.host.question?.Choice.some(
          ({ answer, id }) => id == choice1.id && answer == changedAnswer
        )
      )
    );

    // Image table: attaching a photo and then editing its alt text.
    db.Image.upsert({
      alt: "before",
      createdAt: Date.now(),
      height: 10,
      id: imageId,
      storageId: "sse.png",
      width: 10
    });
    db.Question.update({ id: question.id, set: { imageId } });
    await waitForFrame(
      hostSse,
      "host question image",
      (data) => data.host.question?.image?.alt == "before"
    );
    db.Image.update({ id: imageId, set: { alt: "after" } });
    await waitForFrame(
      hostSse,
      "host image edit",
      (data) => data.host.question?.image?.alt == "after"
    );
    await waitForFrame(
      playSse,
      "play image edit",
      (data) => data.host.question?.image?.alt == "after"
    );

    // Quiz table: renaming the quiz updates the page title data.
    const changedTitle = "changed quiz " + randomBytes(4).toString("hex");
    db.Quiz.update({ id: quiz.id, set: { title: changedTitle } });
    await waitForFrame(
      hostSse,
      "host quiz title",
      (data) => data.quiz.title == changedTitle
    );
    await waitForFrame(
      playSse,
      "play quiz title",
      (data) => data.quiz.title == changedTitle
    );

    // Host table: the host row itself is represented too.
    db.Host.update({ pin, set: { createdAt: 1234567890 } });
    await waitForFrame(
      hostSse,
      "host row update",
      (data) => data.host.createdAt == 1234567890
    );
    await waitForFrame(
      playSse,
      "play host row update",
      (data) => data.host.createdAt == 1234567890
    );

    equal(hostSse.req.destroyed, false);
  } finally {
    hostSse.req.destroy();
    playSse.req.destroy();
  }
});
