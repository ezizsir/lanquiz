LANQUIZ - TEACHER QUICK START
=============================

Lanquiz turns your laptop into a classroom quiz game. Students join from
their phones or tablets over the school Wi-Fi. Nothing to install, no account.

STARTING LANQUIZ
----------------
If you installed Lanquiz with LanquizSetup:
1. Double-click the Lanquiz icon on the Desktop (or open it from the
   Start Menu).
2. A small Lanquiz icon appears in the tray next to the clock. Right-click
   it to "Open Lanquiz", "Open quizzes folder" or "Quit Lanquiz".
3. Your web browser opens the Lanquiz page automatically. If it does not,
   right-click the tray icon and choose "Open Lanquiz".
4. To stop Lanquiz, right-click the tray icon and choose "Quit Lanquiz".

(Windows Firewall may ask once for permission. Tick "Private networks" and
click "Allow access". This lets students on the school Wi-Fi reach the laptop.)

If you have the portable zip instead:
1. Unzip the whole "lanquiz-teacher" folder anywhere on your laptop
   (the Desktop is fine). Keep all the files together in one folder.
2. Open the folder and double-click "Start Lanquiz".
   - If Windows shows a blue "Windows protected your PC" box, click
     "More info", then "Run anyway".
3. Keep the black Lanquiz window open for the whole lesson. Closing it
   stops the game for everyone. You can minimise it.

DURING THE LESSON
-----------------
5. Import a quiz (a JSON quiz file, or paste JSON) or create a new quiz
   in the browser. Open the quiz and click "Host quiz".
6. The host screen shows a Game PIN and a QR code.
   - Students on the same Wi-Fi scan the QR code with their phone camera,
     or type the address shown on the host screen into their browser and
     then enter the Game PIN.

YOUR QUIZZES AND PHOTOS
-----------------------
Everything is saved on this laptop, so quizzes stay after you close
Lanquiz or turn the laptop off.

- Installed Lanquiz: your quizzes and photos are in
  C:\Users\<you>\AppData\Local\lanquiz-nodejs\Data
  (right-click the tray icon and choose "Open quizzes folder").
- Portable zip: the "data" folder holds quizzes and game results, and the
  "storage" folder holds question photos and cover images, both inside the
  folder you unzipped.

To move everything to another laptop, copy that Data folder (or the whole
portable "lanquiz-teacher" folder). Installing a newer version of Lanquiz
does not remove your quizzes.

IF SOMETHING GOES WRONG
-----------------------
- Students cannot connect:
  * Are they on the SAME Wi-Fi as your laptop (not mobile data)?
  * Did you click "Allow" when Windows Firewall asked? If not, allow
    "node.exe" in Windows Security > Firewall & network protection >
    Allow an app through firewall (tick Private), or simply start
    Lanquiz again and allow it.
  * Did your laptop change Wi-Fi networks or restart? Open the tray menu
    and choose "Open Lanquiz" to see the new address on the host screen.
- The host screen shows the wrong address (for example a VPN or a
  tethered phone is connected): turn off the VPN, keep only the school
  Wi-Fi connected, then choose "Quit Lanquiz" from the tray and start
  Lanquiz again.
- "Port 8000 is already in use": nothing to do. Lanquiz automatically
  picks the next free port.
- Nothing happens when you double-click "Start Lanquiz" (portable zip):
  make sure you unzipped the whole folder first (do not run it from
  inside the zip), and that "node.exe" sits in the same folder.
- Start fresh: quit Lanquiz, delete the quizzes folder shown above
  (or the portable "data" and "storage" folders), then start Lanquiz
  again. A new, empty database is created.

LINUX / MACOS
-------------
The installer is Windows-only. On Linux or macOS use the portable zip and
run ./start-lanquiz.sh in a terminal inside the folder (first time only:
chmod +x node start-lanquiz.sh). Use the "Students join on the same
Wi-Fi" address shown in the window.

The app is free software (see COPYING). The bundled Node.js runtime is
distributed under its own license (see NODE-LICENSE.txt).

ABOUT THIS VERSION
------------------
Modified version of Lanquiz (https://codeberg.org/nykula/lanquiz).
Changes by Eziz, 2026: editorial UI redesign, faster live game API, host
skip-question, "Name saved" confirmation, question photos, JSON quiz import
and this portable teacher package.

Source code: https://github.com/ezizsir/lanquiz