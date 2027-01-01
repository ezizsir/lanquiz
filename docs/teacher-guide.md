# Lanquiz — teacher guide (no technical setup)

Lanquiz turns a laptop into a classroom quiz game. Students join from their
phones or tablets over the school Wi-Fi. Nothing to install on the students'
devices and no account is needed.

This guide is also shipped as `README-teacher.txt` inside the installer and
the portable package.

## Before the lesson

If you installed Lanquiz with `LanquizSetup`:

1. **Double-click the Lanquiz icon** on the Desktop (or open it from the
   Start Menu).
   - Windows may ask for permission to install or for network access. Click
     **Yes** / tick **Private networks** and click **Allow access**.
2. A small **Lanquiz icon appears in the tray** next to the clock and your
   browser opens the app automatically. Right-click the tray icon to
   **Open Lanquiz**, **Open quizzes folder** or **Quit Lanquiz**.
3. **Import a quiz** (a JSON quiz file, or paste JSON) or create a new quiz
   in the browser. Open the quiz and click **Host quiz**.

If you have the portable zip instead:

1. **Unzip** the whole `lanquiz-teacher` folder anywhere on the laptop (the
   Desktop is fine). Keep all files together in one folder.
2. **Open the folder and double-click `Start Lanquiz`**
   (`Start Lanquiz.bat` on Windows).
   - If Windows shows a blue "Windows protected your PC" box, click
     **More info**, then **Run anyway**.
   - The first time, Windows Firewall may ask for permission. Tick
     **Private networks** and click **Allow access**. This lets students on
     the school Wi-Fi reach the laptop.
3. A black window opens and, after a few seconds, **the browser opens the
   Lanquiz home page automatically**.
4. **Import a quiz** (a JSON quiz file, or paste JSON) or create a new quiz
   in the browser. Open the quiz and click **Host quiz**.

## During the lesson

5. The host screen shows a **Game PIN** and a **large QR code** that takes up
   half the screen.
   - Students on the same Wi-Fi scan the QR code with their phone camera, or
     type the address shown on the host screen into their browser and then
     enter the Game PIN.
   - A **small QR code** stays on the host screen while questions are running,
     so students who arrive late can still join in the middle of the quiz.
6. Students answer on their own phones. The answers are colour- and
   shape-coded so everyone can tell them apart easily.
7. After each question the host screen shows a **review**: who answered
   correctly, who was wrong, who did not answer, and which wrong answer each
   student picked. Use it to explain the right answer before moving on.
8. If a student joins with the wrong name (or a second phone), click **Kick**
   next to that player to remove them during the quiz.
9. When the quiz ends, the host screen shows **statistics**: overall results,
   results for each player and a per-question breakdown. Leave them on screen
   for the class or copy the final scores.
10. For the portable zip, **keep the black Lanquiz window open** for the whole
    lesson. Closing it stops the game for everyone. You can minimise it. For
    the installed app, leave the tray icon running; quit it from the tray menu
    when the lesson is over.

## Where your quizzes and photos live

Everything is saved on the laptop, so quizzes stay after you close Lanquiz or
turn the laptop off.

- Installed app: `C:\Users\<you>\AppData\Local\lanquiz-nodejs\Data` — the
  SQLite database plus a `storage` folder for photos. Right-click the tray
  icon and choose **Open quizzes folder**.
- Portable zip: `data/` (quizzes and game results) and `storage/` (question
  photos and cover images), inside the unzipped folder.

To move to another laptop, copy that folder. Installing a newer version of
Lanquiz keeps your quizzes.

## Troubleshooting

| Problem                             | What to check                                                                                                                                                                                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Students cannot connect             | Same Wi-Fi as the laptop (not mobile data)? Did you click **Allow** when Windows Firewall asked? If not, allow `node.exe` in **Windows Security → Firewall & network protection → Allow an app through firewall** (tick Private), or start Lanquiz again and allow it. |
| Laptop changed Wi-Fi or restarted   | Open the tray menu and choose **Open Lanquiz** (portable: start Lanquiz again) and use the new address on the host screen.                                                                                                                                             |
| Host screen shows the wrong address | A VPN or tethered phone may be connected. Turn off the VPN, keep only the school Wi-Fi, then quit and restart Lanquiz.                                                                                                                                                 |
| "Port 8000 is already in use"       | Nothing to do — Lanquiz automatically picks the next free port.                                                                                                                                                                                                        |
| Double-click does nothing           | Portable zip only: unzip the whole folder first (do not run from inside the zip); `node.exe` must sit next to `Start Lanquiz`.                                                                                                                                         |
| Browser did not open                | Installed app: right-click the tray icon → **Open Lanquiz**. Portable: open the browser yourself and go to the address shown after "On this laptop:".                                                                                                                  |
| Start fresh                         | Quit Lanquiz, delete the quizzes folder shown above (portable: `data` and `storage` folders), start Lanquiz again. A new empty database is created.                                                                                                                    |

## Linux and macOS

The installer is Windows-only. Run `./start-lanquiz.sh` in a terminal inside
the portable folder (first time only: `chmod +x node start-lanquiz.sh`). Use
the "Students join on the same Wi-Fi" address shown in the window.

## About this version

Modified version of Lanquiz (https://codeberg.org/nykula/lanquiz).
Changes by Eziz, 2026: kid-friendly achromatic UI redesign, faster live game
API, host skip-question and per-question review breakdown, kick players during
the quiz, end-of-quiz statistics, "Name saved" confirmation, question photos,
JSON quiz import and this portable teacher package.

Source code: https://github.com/ezizsir/lanquiz
