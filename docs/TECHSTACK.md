# TECHSTACK.md — Lightning

## Core Framework

| Component | Technology | Version | Role |
|-----------|-----------|---------|------|
| Desktop runtime | Electron | 39.x | App window, process isolation, IPC |
| JavaScript runtime | Node.js | 18+ | Main process, backend spawning |

## UI

| Component | Technology | Version | Role |
|-----------|-----------|---------|------|
| UI framework | None (Vanilla JS) | N/A | No React, Vue, or Angular |
| HTML | HTML5 | N/A | App shell and all view panels |
| CSS | CSS3 | N/A | Styles, layout, animations |
| Markdown renderer | marked | 15.x | Knowledge Base view rendering |

## Data & Storage

| Component | Technology | Version | Role |
|-----------|-----------|---------|------|
| Settings persistence | electron-store | 11.x | Key-value store in OS app data dir |
| Session history | JSON file | N/A | `app/data/sessions.json`, last 50 sessions |

## AI Backends

| Backend | Integration Method | Default Model |
|---------|------------------|---------------|
| Claude | CLI subprocess (`claude -p --model <m>`) | `opus` |
| Ollama | HTTP API (`POST localhost:11434/api/chat`) | `qwen3:30b` |
| OpenCode | CLI subprocess (`opencode run --model <m>`) | `zai-coding-plan/glm-5` |

Note: `@anthropic-ai/sdk` v0.78 is installed as a dependency but not used in production code. The Claude backend uses the CLI, not the SDK.

## Build & Packaging

| Component | Technology | Version | Role |
|-----------|-----------|---------|------|
| Packager | electron-builder | 26.x | Cross-platform installers and archives |
| Linux targets | AppImage, deb, tar.xz | N/A | Distribution formats |
| macOS targets | DMG, ZIP | N/A | x64, arm64, universal |
| Windows targets | NSIS installer, portable | N/A | x64 |

## Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| electron | ^39.0.0 | Dev: runtime for source execution |
| electron-builder | ^26.0.12 | Dev: packaging only |

## Runtime Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| @anthropic-ai/sdk | ^0.78.0 | Installed, not currently used |
| electron-store | ^11.0.2 | Settings persistence |
| marked | ^15.0.0 | Markdown → HTML in Knowledge Base |

## Node Built-ins Used

- `child_process.spawn` — Claude and OpenCode subprocess execution
- `http` — Ollama HTTP API calls (no external HTTP library)
- `fs` / `fs.promises` — session storage, doc file reading
- `path` — file path construction

## No External HTTP Client

Ollama HTTP requests use Node's built-in `http` module directly. No `axios`, `fetch`, or `node-fetch`. This keeps the dependency count minimal.

## Canvas Rendering

Topology Explorer renders to an HTML `<canvas>` element. All drawing (nodes, edges, labels) is done with the Canvas 2D API — no external graph visualization library.

## Security Model

- `nodeIntegration: false` in `BrowserWindow` — renderer cannot access Node.js directly
- `contextIsolation: true` — preload script is isolated from renderer world
- `sandbox: false` — required for Electron on Linux without kernel patch
- `contextBridge.exposeInMainWorld` — the only channel from renderer to main process
