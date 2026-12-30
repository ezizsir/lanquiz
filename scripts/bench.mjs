// Synthetic hot-path benchmark for lanquiz.
//
// Seeds 1 quiz, 20 questions x 4 choices, 30 players, 20 asks, 420 picks in
// an isolated LOCALAPPDATA database, then measures:
//   - dbSelect() ms/call
//   - GET /api/host/:pin, /api/play/:id and /api payload sizes + HTTP ms
//   - 31 SSE clients (1 host + 30 players) fanout after one Pick write:
//     wall ms and process CPU ms
// Cleans up every seeded row afterwards.
import { ok } from "node:assert/strict";
import { Agent, createServer, get as httpGet } from "node:http";
import { performance } from "node:perf_hooks";

import { api } from "../src/api.js";
import { db, dbSelect } from "../src/lib/db/index.js";

const now = Date.now();
const [quiz] = db.Quiz.upsert({
  createdAt: now,
  creatorUsername: "bench",
  description: "bench",
  slug: "bench-" + now + "-" + Math.floor(Math.random() * 1e6),
  title: "Bench quiz"
});
ok(quiz);

/** @type {string[]} */
const questionIds = [];
for (let q = 0; q < 20; q++) {
  const [question] = db.Question.upsert({
    priority: q,
    question: `Question number ${q + 1} with a typical length stem?`,
    quizId: quiz.id,
    time: 20e3
  });
  ok(question);
  questionIds.push(question.id);
  for (let c = 0; c < 4; c++) {
    db.Choice.upsert({
      answer: `Answer option ${c + 1} for question ${q + 1}`,
      correct: c === 0 ? 1 : 0,
      priority: c,
      questionId: question.id
    });
  }
}

let pin = 1_000_000 + Math.floor(Math.random() * 9_000_000);
while (db.Host.select({ pin }).length) {
  pin = 1_000_000 + Math.floor(Math.random() * 9_000_000);
}
db.Host.upsert({ createdAt: now, pin, quizId: quiz.id });

/** @type {{ play: { id: string }, user: { id: string } }[]} */
const players = [];
for (let p = 0; p < 30; p++) {
  const [user] = db.User.upsert({
    createdAt: now,
    emoji: "🐱",
    nick: `player-${p}`
  });
  ok(user);
  const [play] = db.Play.upsert({
    createdAt: now,
    hostPin: pin,
    userId: user.id
  });
  ok(play);
  players.push({ play, user });
}

const choices = db.Choice.select({ questionId: questionIds });
/** @type {{ id: string, createdAt: number }[]} */
const asks = [];
for (let q = 0; q < 20; q++) {
  const questionId = questionIds[q];
  ok(questionId);
  // The last question was asked 5 s ago and is still accepting picks.
  const createdAt = now - 5e3 - (19 - q) * 21e3;
  const [ask] = db.Ask.upsert({
    createdAt,
    hostPin: pin,
    questionId
  });
  ok(ask);
  asks.push(ask);
  const questionChoices = choices.filter(
    (choice) => choice.questionId == questionId
  );
  for (let p = 0; p < 30; p++) {
    if ((p * 7 + q * 3) % 10 < 7) {
      const choice = questionChoices[p % 4];
      const player = players[p];
      ok(choice);
      ok(player);
      db.Pick.upsert({
        choiceId: choice.id,
        createdAt: createdAt + 1000 + (p % 15) * 700,
        playId: player.play.id
      });
    }
  }
}

const counts = {
  Ask: db.Ask.select({ hostPin: pin }).length,
  Pick: db.Pick.select({ playId: players.map(({ play }) => play.id) }).length,
  Play: db.Play.select({ hostPin: pin }).length
};
console.log("seeded", counts);

const agent = new Agent({ keepAlive: true, maxSockets: 64 });
let sseConnected = 0;
const onRequest = api().onRequest;
const server = createServer((req, res) => {
  if (req.headers.accept == "text/event-stream") {
    sseConnected++;
  }
  onRequest(req, res);
});
await new Promise((resolve) => {
  server.listen(0, "127.0.0.1", () => resolve(undefined));
});
const address = server.address();
ok(address && typeof address != "string");
const origin = `http://127.0.0.1:${address.port}`;
const hostUrl = `${origin}/api/host/${pin}`;
const firstPlayer = players[0];
ok(firstPlayer);
const playUrl = `${origin}/api/play/${encodeURIComponent(firstPlayer.play.id)}`;

/**
 * @param {string} url
 * @returns {Promise<{ status: number | undefined, text: string }>}
 */
function fetchText(url) {
  return new Promise((resolve, reject) => {
    const req = httpGet(url, { agent }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        text += chunk;
      });
      res.on("end", () => resolve({ status: res.statusCode, text }));
    });
    req.on("error", reject);
  });
}

/**
 * @param {string} url
 * @returns {{ frames: number, req: import("node:http").ClientRequest }}
 */
function openSse(url) {
  let frames = 0;
  const req = httpGet(
    url,
    { headers: { Accept: "text/event-stream" } },
    (res) => {
      ok(res.statusCode == 200);
      res.setEncoding("utf8");
      let buffer = "";
      res.on("data", (chunk) => {
        buffer += chunk;
        let index;
        while ((index = buffer.indexOf("\n\n")) >= 0) {
          const frame = buffer.slice(0, index);
          buffer = buffer.slice(index + 2);
          if (frame.startsWith("data: ")) {
            frames++;
          }
        }
      });
    }
  );
  req.on("error", () => undefined);
  return {
    get frames() {
      return frames;
    },
    req
  };
}

let closed = false;
function shutdown() {
  if (closed) return Promise.resolve();
  closed = true;
  for (const client of clients) {
    client.req.destroy();
  }
  agent.destroy();
  server.closeAllConnections?.();
  return new Promise((resolve) => server.close(() => resolve(undefined)));
}
/** @type {{ frames: number, req: import("node:http").ClientRequest }[]} */
let clients = [];

try {
  // 1. dbSelect() cost.
  for (let i = 0; i < 3; i++) dbSelect();
  const dbStart = performance.now();
  const dbRuns = 15;
  for (let i = 0; i < dbRuns; i++) dbSelect();
  const dbMs = (performance.now() - dbStart) / dbRuns;
  console.log(`dbSelect: ${dbMs.toFixed(2)} ms/call`);

  // 2. Payload sizes.
  const hostText = (await fetchText(hostUrl)).text;
  const playText = (await fetchText(playUrl)).text;
  const homeText = (await fetchText(`${origin}/api`)).text;
  console.log(
    `payloads: host ${(Buffer.byteLength(hostText) / 1024).toFixed(1)} KiB, play ${(Buffer.byteLength(playText) / 1024).toFixed(1)} KiB, home ${(Buffer.byteLength(homeText) / 1024).toFixed(1)} KiB`
  );
  console.log(
    `host payload picks=${(hostText.match(/"choiceId"/g) || []).length} scores=${(hostText.match(/"streak"/g) || []).length}`
  );

  // 3. Real HTTP GET timings (100 sequential requests each, warm 5).
  /** @type {[string, string][]} */
  const targets = [
    ["host", hostUrl],
    ["play", playUrl]
  ];
  for (const [label, url] of targets) {
    for (let i = 0; i < 5; i++) {
      await fetchText(url);
    }
    const start = performance.now();
    const runs = 100;
    for (let i = 0; i < runs; i++) {
      await fetchText(url);
    }
    const ms = (performance.now() - start) / runs;
    console.log(`GET ${label}: ${ms.toFixed(2)} ms/request (${runs} requests)`);
  }

  // 4. 31 SSE clients (1 host + 30 players) after one Pick write.
  clients = [
    openSse(hostUrl),
    ...players.map(({ play }) =>
      openSse(`${origin}/api/play/${encodeURIComponent(play.id)}`)
    )
  ];
  const connectDeadline = Date.now() + 5000;
  while (sseConnected < clients.length) {
    if (Date.now() > connectDeadline) {
      throw new Error(`SSE connect timeout: ${sseConnected}/31`);
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  const lastQuestionId = questionIds[19];
  ok(lastQuestionId);
  const lastQuestionChoices = choices.filter(
    (choice) => choice.questionId == lastQuestionId
  );
  const pickChoice = lastQuestionChoices[0];
  const lastAsk = asks[19];
  ok(pickChoice);
  ok(lastAsk);
  // players[0] has not picked the current question.
  const startedAt = performance.now();
  const cpuStart = process.cpuUsage();
  db.Pick.upsert({
    choiceId: pickChoice.id,
    createdAt: lastAsk.createdAt + 1500,
    playId: firstPlayer.play.id
  });
  const deadline = Date.now() + 15_000;
  while (clients.some(({ frames }) => frames < 1)) {
    if (Date.now() > deadline) {
      throw new Error(
        `SSE fanout timeout: ${clients.filter(({ frames }) => frames < 1).length}/31 without a frame`
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  const fanoutWall = performance.now() - startedAt;
  const cpu = process.cpuUsage(cpuStart);
  const fanoutCpu = (cpu.user + cpu.system) / 1000;
  console.log(
    `31-client SSE fanout on 1 pick: wall ${fanoutWall.toFixed(0)} ms, cpu ${fanoutCpu.toFixed(0)} ms`
  );
  await shutdown();
} finally {
  await shutdown();
  for (const { play, user } of players) {
    db.Pick.delete({ playId: play.id });
    db.Play.delete({ id: play.id });
    db.User.delete({ id: user.id });
  }
  for (const ask of asks) db.Ask.delete({ id: ask.id });
  for (const questionId of questionIds) {
    db.Choice.delete({ questionId });
    db.Question.delete({ id: questionId });
  }
  db.Host.delete({ pin });
  db.Quiz.delete({ id: quiz.id });
  console.log("cleaned up");
}
