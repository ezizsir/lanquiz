# lanquiz

Host quizzes in LAN from a laptop. Meant to be used over tethered Wi-Fi in a Kyiv school during blackouts. Powered by SQLite, Express, Valibot, Preact, DaisyUI and Vite.

Highly inspired by [ClassQuiz](https://classquiz.de/). I needed something lighter and easier to set up on different computers, GNU/Linux and Windows alike.

## Features

### Multiple-choice quizzes

- Import quizzes from [Kahoot](https://kahoot.com/) by URL, or by title plus author nickname.
- Import quizzes from a JSON quiz file written by an AI assistant — see [docs/quiz-format.md](docs/quiz-format.md) for the format and prompt, and [docs/sample-quiz.json](docs/sample-quiz.json) for a sample.
- A quiz can have multiple-choice questions with up to four answers, multiple can be correct.
- Answers are color-coded and shape-coded. System setting for dark theme is respected.
- A question can have simple HTML formatting, sanitized on server during import.
- True/false questions are supported.

### Join by PIN

- The host selects a quiz and starts it by generating a PIN. Users join by entering the PIN to play.
- The host's Game PIN screen also shows a QR code that connects players on the same Wi-Fi in one scan.
- If player closes tab, they can continue to play by entering the same PIN without losing progress.
- Every user starts with a random emoji and a new editable nickname for each play.
- Players can edit nicknames until the first question is asked.
- The host waits until all users have joined, and asks the first question.

### Time limit

- Questions must be answered in time, usually below 1 minute.
- The host and players see how much time is left.

### Score with multipliers

- After answering each question, players see the top-3 score and their current score.
- Players don't see what place they're on unless they're in top-3.
- The host's screen shows the whole leaderboard after each question.
- The faster the player picks the correct answer, the more points they get: half the max for the slowest correct pick, the full max for an instant one.
- Also a small bonus (up to 15%) for multiple correct answers in a row.
- When all questions have been answered, users can enter their real names if they want.

### Live refresh

- New questions appear live, without manually refreshing the page.
- When a new question appears, mobile screen scrolls to top.

### Learning from mistakes

- Players don't learn right or wrong until the question ends: time runs out or everyone has answered.
- Each player then sees the correct answer, and the host can explain the answer and ask the next question.

### Themes and images

- A quiz can have a background and a cover. A question can have an image with alt text.
- The host can upload a photo for a question from the computer in the editor, with alt text, and replace or remove it later.
- Fallback is the Lanquiz logo: [network-blue by Michal Konstantynowicz](static/favicon.svg).
- Giphy sticker in question is imported as an image.
- Clicking a small image opens a dialog with big image.
- _TODO:_ Question image can be cropped.
- Slides with one image and no answers are supported, they end after 10 seconds.

### Editor

Note: Import remains my main usage route.

- The host can edit quiz titles, descriptions, questions, times and answers.
- The host can move a question after another one.
- Setting an answer to empty delete it.
- The host can create or delete local quizes without a corresponding import.

### Contributions welcome

Note: correct answers appear in JSON inside the source code. Changing this is not a goal because my quiz sources are public anyway. The point of playing the quizzes is to learn and have fun through timed competition, not to be evaluated.

Testing has been manual so far, using a laptop and a tethered phone. Each feature in the lists above should ideally be covered with an automated test using a one-off API server, Vitest and JSDOM.

I don't think I'll have the spoons to implement mini-game modes, but I'm slightly curious about them because students really enjoy them when playing in Kahoot.

Originally I wanted to implement Lanquiz using cargo-leptos or Dioxus, but setting them up on Windows is much more complicated than I need. I might revisit this in a few months. Or not.

If you'd like to contribute, let's discuss in an issue what we're going to implement, whom it will help and how to maintain it. If you open an issue to ask for a feature, I encourage you to try implementing it yourself; I can answer your questions about app structure.

## For teachers (no technical setup)

A teacher does not need Node.js, a terminal, `.env` or Docker. Build a portable package once on a computer that has Node.js 22+ installed, then hand the zip to the teacher:

```sh
npm install
npm run package
```

This builds the app and writes `release/lanquiz-teacher/` and `release/lanquiz-teacher.zip` (~150 MB). The zip contains everything needed to run offline:

- the app (`index.js`, `src/`, `dist/`, `po/`, `static/`) and its production-only `node_modules`;
- a bundled Node.js runtime (`node.exe` on Windows, `node` on Linux, with `NODE-LICENSE.txt`);
- `launcher.mjs`: picks a free port starting at 8000 (8001..8010 if busy), keeps the database and images inside the package (`data/` and `storage/` folders beside the launcher), detects the LAN address, prints a friendly start banner and opens the default browser;
- `Start Lanquiz.bat` (Windows: unzip, open the folder, double-click) and `start-lanquiz.sh` (Linux/macOS: `chmod +x node start-lanquiz.sh` once, then `./start-lanquiz.sh`);
- `README-teacher.txt`, the plain-language guide (also here: [docs/teacher-guide.md](docs/teacher-guide.md)).

The package bundles the Node binary of the machine that ran `npm run package` (Windows builds produce a Windows package, Linux builds a Linux package). `npm run package -- --no-build` reuses an existing `dist/` build. `release/` is git-ignored.

## Install

Don't run Lanquiz on a server with a public IP address. It is only meant for local, trusted networks.

Download the code:

```sh
git clone https://codeberg.org/nykula/lanquiz
cd lanquiz
```

Configure it, changing `192.168.1.2` to your server address in the current LAN:

```sh
cp .env.example .env
echo PORT=8000 >>.env
echo ORIGIN=http://192.168.1.2:8000 >>.env
```

**Option 1: Container.** Download and run a prebuilt container (~150 MB) using the configuration above:

```sh
podman compose --env-file=.env up --detach
```

If you want to use the container without `compose`, the latest version is available as [docker.io/nykula/lanquiz:latest](https://hub.docker.com/r/nykula/lanquiz). It exposes port 8000. Set environment variable `ORIGIN=http://192.168.1.2:8000` using your IP address.

**Option 2: Own Node.js.** Download dependencies (~300 MB), then build and run Lanquiz using your own Node.js (tested with v24):

```sh
npm install
npm run build
npm start
```

If you use Termux, instead of `npm install`, try:

```sh
pkg install -y binutils-is-llvm build-essential
GYP_DEFINES=android_ndk_path= npm install
```

### Imports through a proxy

Kahoot and quiz file imports use the Node.js environment proxy when it is enabled
(`NODE_USE_ENV_PROXY=1`). The server adds its own LAN addresses to `NO_PROXY` at
startup, so pages, players and the server's own LAN renders stay direct while
only external requests go through the proxy. On Windows PowerShell:

```powershell
$env:NODE_USE_ENV_PROXY="1"; $env:HTTP_PROXY="http://127.0.0.1:10808"; $env:HTTPS_PROXY="http://127.0.0.1:10808"; $env:NO_PROXY="localhost,127.0.0.1"
npm start
```

## Development

You **MUST** make the source code of your changes available to your users.

Start a server with hot reload:

```sh
npm run dev -- --open
```

Lint the code and make sure it builds:

```sh
npm run format && npm run build
```

Analyze bundle size in `dist/stats.html`.

Run tests:

```sh
npm test
```

(Reminder for myself) Publish the latest container for amd64 and arm64:

```sh
apt install -y qemu-user-static
podman manifest create docker.io/nykula/lanquiz
podman build --platform linux/amd64,linux/arm64 --manifest docker.io/nykula/lanquiz .
podman login docker.io
podman manifest push docker.io/nykula/lanquiz
```

## Translation

Create an empty file `po/LANGUAGE.po` (find your [two-letter language code](https://en.wikipedia.org/wiki/List_of_ISO_639_language_codes) first) and run:

```sh
npm run extract
```

Then translate `po/LANGUAGE.po` using [Poedit](https://poedit.net/). Add your language to `acceptLanguages` in `src/lib/index.js`. Send your translation as a merge request.

## License

SPDX-License-Identifier: AGPL-3.0-or-later

Copyright (C) 2025-2026 Denys Nykula

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License along with this program. If not, see <https://www.gnu.org/licenses/>.

### EviKit

[Framework parts](https://codeberg.org/nykula/evikit) that have been extracted from this codebase are under a more permissive MIT license.
