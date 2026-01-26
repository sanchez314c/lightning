#!/bin/bash
# Lightning — Run from source (Linux)
# Usage: ./run-source-linux.sh [--dev]

set -e
cd "$(dirname "$0")"

APP_NAME="Lightning"
echo "[$APP_NAME] Starting from source..."

# Kill any zombie Electron processes for this app
pkill -f "electron.*lightning" 2>/dev/null || true
sleep 0.5

# Fix Electron sandbox on Linux
if [ "$(sysctl -n kernel.unprivileged_userns_clone 2>/dev/null)" != "1" ]; then
  echo "[$APP_NAME] Fixing Electron sandbox permissions..."
  sudo sysctl -w kernel.unprivileged_userns_clone=1 2>/dev/null || true
fi

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "[$APP_NAME] ERROR: Node.js not found. Install Node.js 18+."
  exit 1
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "[$APP_NAME] Installing dependencies..."
  npm install
fi

# Set environment
export ELECTRON_TRASH=gio
export ELECTRON_FORCE_WINDOW_MENU_BAR=false

# Launch
if [ "$1" = "--dev" ]; then
  echo "[$APP_NAME] Launching in development mode..."
  npx electron . --dev --no-sandbox --remote-debugging-port=9222
else
  echo "[$APP_NAME] Launching..."
  npx electron . --no-sandbox
fi
