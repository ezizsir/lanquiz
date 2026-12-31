# Lanquiz — teacher guide (no technical setup)

Lanquiz turns a laptop into a classroom quiz game. Students join from their
phones or tablets over the school Wi-Fi. Nothing to install on the students'
devices and no account is needed.

This guide is also shipped as `README-teacher.txt` inside the portable
package.

## Before the lesson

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

5. The host screen shows a **Game PIN** and a **QR code**.
   - Students on the same Wi-Fi scan the QR code with their phone camera, or
     type the address shown on the host screen into their browser and then
     enter the Game PIN.
6. **Keep the black Lanquiz window open** for the whole lesson. Closing it
   stops the game for everyone. You can minimise it.

## Where your quizzes and photos live

Everything is saved on the laptop, inside the unzipped folder:

- `data/` — quizzes and game results (a single SQLite database).
- `storage/` — question photos and cover images.

To move to another laptop, copy the whole `lanquiz-teacher` folder (including
`data/` and `storage/`) to the new computer.

## Troubleshooting

| Problem                             | What to check                                                                                                                                                                                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Students cannot connect             | Same Wi-Fi as the laptop (not mobile data)? Did you click **Allow** when Windows Firewall asked? If not, allow `node.exe` in **Windows Security → Firewall & network protection → Allow an app through firewall** (tick Private), or start Lanquiz again and allow it. |
| Laptop changed Wi-Fi or restarted   | Close the window, start Lanquiz again, and use the new address on the host screen.                                                                                                                                                                                     |
| Host screen shows the wrong address | A VPN or tethered phone may be connected. Turn off the VPN, keep only the school Wi-Fi, then restart Lanquiz.                                                                                                                                                          |
| "Port 8000 is already in use"       | Nothing to do — Lanquiz automatically picks the next free port and opens the right address.                                                                                                                                                                            |
| Double-click does nothing           | Unzip the whole folder first (do not run from inside the zip); `node.exe` must sit next to `Start Lanquiz`.                                                                                                                                                            |
| Browser did not open                | Open the browser yourself and go to the address shown after "On this laptop:" in the black window.                                                                                                                                                                     |
| Start fresh                         | Close Lanquiz, delete the `data` and `storage` folders, start Lanquiz again. A new empty database is created.                                                                                                                                                          |

## Linux and macOS

Run `./start-lanquiz.sh` in a terminal inside the folder (first time only:
`chmod +x node start-lanquiz.sh`). Use the "Students join on the same Wi-Fi"
address shown in the window.

## About this version

Modified version of Lanquiz (https://codeberg.org/nykula/lanquiz).
Changes by Eziz, 2026: editorial UI redesign, faster live game API, host
skip-question, "Name saved" confirmation, question photos, JSON quiz import
and this portable teacher package.

Source code: https://github.com/ezizsir/lanquiz
