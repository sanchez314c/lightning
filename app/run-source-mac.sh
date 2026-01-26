#!/bin/bash
# Lightning — Run from source (macOS)
# Usage: ./run-source-mac.sh [--dev]

set -e
cd "$(dirname "$0")"

APP_NAME="Lightning"
echo "[$APP_NAME] Starting from source..."

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "[$APP_NAME] ERROR: Node.js not found. Install Node.js 24+ via nvm or homebrew."
  exit 1
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "[$APP_NAME] Installing dependencies..."
  npm install
fi

# Launch
if [ "$1" = "--dev" ]; then
  echo "[$APP_NAME] Launching in development mode..."
  npx electron . --dev --remote-debugging-port=58619
else
  echo "[$APP_NAME] Launching..."
  npx electron .
fi
