# CLAUDE.md — Lightning

## What This Project Is

Lightning is an Electron desktop app for running live LLM-to-LLM dialogues. Two AI models converse back and forth on any topic, each turn building on the last. It's also a theoretical framework for multi-model cognitive architectures — the Star, Chain, Ring, Tree, Diamond, Mesh, and Persistent Star topologies.

The origin: on February 26, 2026, a Star topology audit of the SWARM framework produced 245 findings where a single model would have produced 20-40. That 6-10x yield multiplier is what this project studies and tools up.

## Tech Stack

- Electron 39 (desktop framework, frameless window)
- Vanilla JS + HTML/CSS — no UI framework
- `electron-store` 11 — settings persistence
- `marked` 15 — markdown rendering in Knowledge Base
- `@anthropic-ai/sdk` 0.78 — imported but unused; Claude runs via CLI subprocess
- `electron-builder` 26 — packaging

## Key Files

| File | Role |
|------|------|
| `app/src/main.js` | Electron main process. All IPC handlers. Session save/load logic. |
| `app/src/orchestrator.js` | `DialogueOrchestrator` class — the turn loop, prompt building, cancel support |
| `app/src/backends.js` | `BackendAdapter` for Claude CLI, Ollama HTTP, OpenCode CLI. Also `checkBackendAvailability()` and `getOllamaModels()` |
| `app/src/topologies.js` | 7 topology definitions with canvas layout functions. Only `star` has `executable: true`. |
| `app/src/renderer.js` | All UI logic, view routing, canvas topology drawing |
| `app/src/preload.js` | `contextBridge` exposing `lightningAPI` — 16 IPC calls |
| `app/src/index.html` | App shell, sidebar nav, all view panels |
| `app/data/sessions.json` | Auto-created, stores last 50 dialogue sessions |
| `app/run-source-linux.sh` | Dev launcher — fixes Electron sandbox, checks Node, installs deps |

## Build Commands

```bash
cd app
npm install
./run-source-linux.sh          # run from source
./run-source-linux.sh --dev    # with DevTools on port 9222

npm run dist:linux    # build AppImage + deb + tar.xz
npm run dist:mac      # build DMG + ZIP
npm run dist:win      # build NSIS installer + portable
npm run dist:all      # all platforms
```

Output goes to `app/dist/`.

## IPC Surface (`lightningAPI`)

The renderer calls main via `window.lightningAPI.*`. All calls go through `preload.js` contextBridge. Never bypass this — `nodeIntegration` is false by design.

Key channels: `start-dialogue`, `cancel-dialogue`, `check-backends`, `get-sessions`, `get-session-detail`, `load-doc`, `list-docs`, `get-settings`, `update-setting`, `get-ollama-models`.

Real-time events from main to renderer: `dialogue-turn`, `dialogue-chunk`, `session-update`, `backend-status`.

## Backends

Claude: spawns `claude -p --model <model> --output-format text`, writes prompt to stdin.
Ollama: HTTP POST to `localhost:11434/api/chat` with streaming NDJSON.
OpenCode: spawns `opencode run --model <model>`, writes prompt to stdin.

Each participant in a dialogue can use a different backend. Cancel works via `SIGTERM` on processes or `destroy()` on HTTP requests.

## Gotchas

- **Electron sandbox on Linux**: The launch script runs `sudo sysctl -w kernel.unprivileged_userns_clone=1` automatically. Without this, the app crashes with `credentials.cc: Permission denied`.
- **`electron-store` import**: Main process does `require('electron-store').default || require('electron-store')` to handle both CommonJS and ESM module shapes across versions.
- **qwen3 thinking tags**: `orchestrator.js` strips `<think>...</think>` blocks from Ollama output — qwen3 in `/think` mode emits these before the actual response.
- **`@anthropic-ai/sdk` is installed but not used**: The Claude backend uses the CLI subprocess, not the SDK. The SDK is there for potential future direct API use.
- **Only `star` topology is `executable: true`** in `topologies.js`. All other topologies are visualized in the explorer but clicking "Launch" will not run them.
- **Session cap**: Sessions are capped at 50. `saveSession()` in `main.js` calls `.slice(0, 50)` after each save.
- **docs/ served in-app**: The Knowledge Base view reads `docs/*.md` from the filesystem at runtime. Adding a `.md` file to `docs/` makes it appear in the app.
- **No tests exist**: There is no test suite. Validation is manual.
- **Window is frameless + transparent**: Custom titlebar in HTML. `hasShadow: false`, `frame: false`, `transparent: true`. The app renders its own window chrome.
