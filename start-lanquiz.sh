#!/bin/sh
# Lanquiz launcher for Linux and macOS (the Windows package uses
# "Start Lanquiz.bat" instead).
cd "$(dirname "$0")" || exit 1

if [ ! -x ./node ]; then
  echo "The bundled Node runtime (./node) was not found or is not executable."
  echo "If you just unzipped the package, try: chmod +x node start-lanquiz.sh"
  echo "and run ./start-lanquiz.sh again."
  printf "Press Enter to close..."
  read -r _ 2>/dev/null || true
  exit 1
fi

echo "Starting Lanquiz... A browser window will open in a few seconds."
echo "Keep this window open during the lesson - closing it stops the game."

# Hide Node's harmless "experimental" notices so the window stays readable.
NODE_OPTIONS="--disable-warning=ExperimentalWarning --disable-warning=UNDICI-EHPA${NODE_OPTIONS:+ $NODE_OPTIONS}"
export NODE_OPTIONS

exec ./node launcher.mjs

