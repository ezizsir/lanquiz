LANQUIZ - TEACHER QUICK START
=============================

Lanquiz turns your laptop into a classroom quiz game. Students join from
their phones or tablets over the school Wi-Fi. Nothing to install, no account.

BEFORE THE LESSON
-----------------
1. Unzip the whole "lanquiz-teacher" folder anywhere on your laptop
   (the Desktop is fine). Keep all the files together in one folder.
2. Open the folder and double-click "Start Lanquiz".
   - If Windows shows a blue "Windows protected your PC" box, click
     "More info", then "Run anyway".
   - The first time, Windows Firewall may ask for permission. Tick
     "Private networks" and click "Allow access". This lets students on
     the school Wi-Fi reach your laptop.
3. A black window opens and, after a few seconds, your web browser opens
   the Lanquiz home page by itself.
4. Import a quiz (a JSON quiz file, or paste JSON) or create a new quiz
   in the browser. Open the quiz and click "Host quiz".

DURING THE LESSON
-----------------
5. The host screen shows a Game PIN and a QR code.
   - Students on the same Wi-Fi scan the QR code with their phone camera,
     or type the address shown on the host screen into their browser and
     then enter the Game PIN.
6. Keep the black Lanquiz window open for the whole lesson. Closing it
   stops the game for everyone. You can minimise it.

YOUR QUIZZES AND PHOTOS
-----------------------
- Everything is saved on this laptop, inside the folder you unzipped:
  - the "data" folder holds your quizzes and game results;
  - the "storage" folder holds question photos and cover images.
- To move to another laptop, copy the whole "lanquiz-teacher" folder
  (including "data" and "storage") to the new computer.

IF SOMETHING GOES WRONG
-----------------------
- Students cannot connect:
  * Are they on the SAME Wi-Fi as your laptop (not mobile data)?
  * Did you click "Allow" when Windows Firewall asked? If not, allow
    "node.exe" in Windows Security > Firewall & network protection >
    Allow an app through firewall (tick Private), or simply start
    Lanquiz again and allow it.
  * Did your laptop change Wi-Fi networks or restart? Close the window,
    start Lanquiz again and use the new address on the host screen.
- The host screen shows the wrong address (for example a VPN or a
  tethered phone is connected): turn off the VPN, keep only the school
  Wi-Fi connected, then restart Lanquiz.
- "Port 8000 is already in use": nothing to do. Lanquiz automatically
  picks the next free port and opens the right address.
- Nothing happens when you double-click "Start Lanquiz": make sure you
  unzipped the whole folder first (do not run it from inside the zip),
  and that "node.exe" sits in the same folder as "Start Lanquiz".
- The browser did not open by itself: open your browser and go to the
  address shown in the black window after "On this laptop:".
- Start fresh: close Lanquiz, delete the "data" and "storage" folders,
  then start Lanquiz again. A new, empty database is created.

LINUX / MACOS
-------------
Run ./start-lanquiz.sh in a terminal inside the folder (first time only:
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
