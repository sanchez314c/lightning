# INSTALLATION.md — Lightning

## Prerequisites

**Required:**
- Node.js 18 or later (`node --version`)
- npm (comes with Node.js)
- At least one AI backend (see below)

**Optional backends — need at least one:**

| Backend | What to install | Check |
|---------|----------------|-------|
| Claude CLI | Install from [claude.ai/code](https://claude.ai/code), authenticate | `claude --version` |
| Ollama | Install from [ollama.com](https://ollama.com), pull a model | `ollama list` |
| OpenCode | Install from [opencode.ai](https://opencode.ai) | `opencode --version` |

**Linux only:**
- `sudo` access — the launch script runs `sysctl` to fix Electron sandbox permissions

## Installation Steps

```bash
# 1. Clone the repository
git clone https://github.com/sanchez314c/lightning
cd lightning

# 2. Install Node dependencies
cd app
npm install

# 3. Verify Node.js version
node --version   # must be 18+

# 4. Verify at least one backend is available
claude --version        # Claude CLI
curl localhost:11434    # Ollama (must be running)
opencode --version      # OpenCode
```

## Running

```bash
# From the app/ directory:
./run-source-linux.sh          # Standard launch
./run-source-linux.sh --dev    # With DevTools open (port 9222)
```

The launch script:
1. Kills any lingering Electron processes from previous runs
2. Fixes Linux sandbox permissions (`kernel.unprivileged_userns_clone=1`)
3. Checks for Node.js
4. Runs `npm install` if `node_modules/` is missing
5. Launches Electron with `--no-sandbox`

## macOS / Windows

On macOS and Windows, skip `run-source-linux.sh` and run directly:

```bash
cd app
npm start          # production mode
npm run dev        # dev mode with DevTools
```

The `--no-sandbox` Linux workaround is not needed on other platforms.

## First Launch

On first launch:
- `app/data/` directory is created automatically
- `app/data/sessions.json` is initialized as `[]`
- Settings are initialized with defaults (claude/opus, ollama/localhost:11434/qwen3:30b, opencode/zai-coding-plan/glm-5)

Navigate to **Settings** to configure backends before starting a dialogue.

## Verification

The Dashboard shows live backend status. Green = available, red = not found. Click **Refresh** to re-check.

If all backends show red, the app still loads — you just can't run a dialogue until at least one backend is available.

## Installed Build (AppImage, deb, DMG, etc.)

```bash
cd app
npm run dist:linux    # builds to app/dist/
```

For the AppImage:
```bash
chmod +x Lightning-1.0.0.AppImage
./Lightning-1.0.0.AppImage --no-sandbox
```

For the deb:
```bash
sudo dpkg -i lightning_1.0.0_amd64.deb
lightning --no-sandbox
```
