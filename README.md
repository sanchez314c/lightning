> **IN PROGRESS. USE AT YOUR OWN RISK.**
> This project is unfinished and changes without notice.

# Lightning

**Lightning in a Bottle** — An Electron app for running live LLM-to-LLM dialogues, and a theoretical framework for multi-model cognitive architectures.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Electron](https://img.shields.io/badge/Electron-39.x-blue)](https://www.electronjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)](https://nodejs.org/)

---

## What Is This?

Lightning is two things at once.

**The discovery**: When one LLM strategically decomposes a problem and dispatches specialized sub-agents with precision-crafted prompts, the combined output is 6-10x richer than a single LLM working alone. This was observed empirically on February 26, 2026, when 6 parallel agents auditing the SWARM framework produced 245 findings vs. the expected 20-40 from a single pass.

**The tool**: An Electron desktop app that lets you configure, launch, and observe live LLM-to-LLM dialogues. Two AI models converse back and forth on any topic you give them — each turn builds on the last, challenging and extending ideas neither would reach alone.

---

## Features

- **Live Dialogue Engine**: Configure two AI participants (Claude, Ollama, or OpenCode), set a topic, and watch them think together in real-time with streaming output
- **Topology Explorer**: Visual canvas showing all 8 communication architectures (Star, Chain, Ring, Tree, Diamond, Mesh, Persistent Star, Dialogue) with descriptions and selection guides
- **Knowledge Base**: Built-in viewer for the theory docs — Discovery, Theory, Architectures, Warm Context, Comparisons
- **Session History**: Persistent local storage of all past dialogues, searchable and re-readable
- **Backend Health**: Live status check for Claude CLI, Ollama, and OpenCode availability

---

## Quick Start

```bash
cd app
npm install
./run-source-linux.sh
```

For development mode with DevTools:

```bash
./run-source-linux.sh --dev
```

See [docs/QUICK_START.md](docs/QUICK_START.md) for the full clone-to-running walkthrough.

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Desktop framework | Electron 39 |
| UI | Vanilla JS + HTML/CSS (no framework) |
| Markdown rendering | marked 15 |
| Settings persistence | electron-store 11 |
| Claude backend | @anthropic-ai/sdk 0.78 + Claude CLI |
| Ollama backend | HTTP API (localhost:11434) |
| OpenCode backend | OpenCode CLI |
| Build/packaging | electron-builder 26 |

---

## Prerequisites

- **Node.js 18+** and npm
- At least one backend: Claude CLI (`claude`), Ollama running locally, or OpenCode CLI

---

## Project Structure

```
lightning/
├── app/
│   ├── src/
│   │   ├── main.js          # Electron main process, IPC handlers
│   │   ├── orchestrator.js  # DialogueOrchestrator class — runs LLM-to-LLM turns
│   │   ├── backends.js      # BackendAdapter for Claude/Ollama/OpenCode
│   │   ├── topologies.js    # 7 topology definitions with layout functions
│   │   ├── renderer.js      # UI logic, view routing, canvas rendering
│   │   ├── preload.js       # Electron contextBridge API surface
│   │   └── index.html       # App shell
│   ├── data/
│   │   └── sessions.json    # Saved dialogue sessions (auto-created)
│   ├── package.json
│   └── run-source-linux.sh  # Development launcher
├── docs/                    # Theory documentation (also served in-app)
│   ├── DISCOVERY.md         # The original empirical observation
│   ├── THEORY.md            # Five mechanisms behind the yield multiplier
│   ├── ARCHITECTURES.md     # 7 topology catalog with selection guide
│   ├── WARM-CONTEXT.md      # Persistent Star / Cognitive RAG deep dive
│   └── COMPARISONS.md       # How Lightning differs from RAG, CoT, fine-tuning, etc.
├── CHANGELOG.md
└── README.md
```

---

## Backends

Lightning supports three AI backends:

| Backend | How It Works | Default Model |
|---------|-------------|---------------|
| Claude | Spawns `claude` CLI subprocess, pipes prompt via stdin | opus |
| Ollama | HTTP POST to `localhost:11434/api/chat` with streaming | qwen3:30b |
| OpenCode | Spawns `opencode run` CLI subprocess | zai-coding-plan/glm-5 |

Each participant in a dialogue can use a different backend and model — you can pit Claude Opus against a local Ollama model if you want.

---

## License

MIT. Copyright (c) 2025 Jason Paul Michaels.

---

## Author

**J. Michaels**
GitHub: [sanchez314c](https://github.com/sanchez314c)
