# ARCHITECTURE.md — Lightning System Architecture

## Overview

Lightning is a standard Electron app with a three-process model: main process, renderer process, and preload bridge. The dialogue engine runs in main. The UI runs in renderer. They communicate exclusively through IPC.

## Process Diagram

```
┌─────────────────────────────────────────────────────┐
│                  ELECTRON MAIN PROCESS               │
│                      main.js                         │
│                                                      │
│  ┌─────────────────┐    ┌──────────────────────┐    │
│  │ DialogueOrchestr│    │  electron-store       │    │
│  │ ator (orchestrat│    │  (settings persist)   │    │
│  │ or.js)          │    └──────────────────────┘    │
│  └────────┬────────┘                                 │
│           │ uses                                     │
│  ┌────────▼────────┐    ┌──────────────────────┐    │
│  │ BackendAdapter  │    │  sessions.json        │    │
│  │ (backends.js)   │    │  (app/data/)          │    │
│  └──┬───────┬──────┘    └──────────────────────┘    │
│     │       │                                        │
│  claude  ollama  opencode  (child processes / HTTP)  │
└─────┼───────┼──────────────────────────────────────┘
      │  IPC  │ (contextBridge via preload.js)
┌─────▼───────▼──────────────────────────────────────┐
│               RENDERER PROCESS                       │
│         renderer.js + index.html                     │
│                                                      │
│  Views: Dashboard | Topology Explorer | Session      │
│         Knowledge Base | History | Settings          │
└─────────────────────────────────────────────────────┘
```

## Component Relationships

### `main.js`
- Creates `BrowserWindow` (frameless, transparent, 1440x900)
- Registers all 16 IPC handlers
- Instantiates `DialogueOrchestrator` on `start-dialogue` call
- Reads/writes `sessions.json` (last 50 sessions)
- Reads `docs/*.md` for Knowledge Base
- Uses `electron-store` for settings

### `orchestrator.js`
- `DialogueOrchestrator(config, emitEvent)` — config contains topic, participants (A/B), turn count, max tokens, Ollama host/port
- `run()` — main turn loop: alternates A and B until `turnCount` exhausted or cancelled
- `buildPrompt(role, topic, context, self, other)` — constructs structured LLM-to-LLM prompts; first message differs from subsequent turns
- `executeParticipant(participant, prompt, role, turnNumber)` — delegates to `BackendAdapter`, streams chunks via `dialogue-chunk` IPC
- `cancel()` — sets `this.cancelled = true`, calls `activeAdapter.cancel()`

### `backends.js`
- `BackendAdapter(type, config)` — type is `'claude'`, `'ollama'`, or `'opencode'`
- `execute(prompt, onChunk)` — routes to the appropriate backend method
- Claude: `spawn('claude', ['-p', '--model', model, '--output-format', 'text'])`, writes prompt to stdin
- Ollama: `http.request` POST to `/api/chat` with streaming NDJSON, parses `parsed.message.content` from each line
- OpenCode: `spawn('opencode', ['run', '--model', model])`, writes prompt to stdin
- `cancel()` — `SIGTERM` on processes, `destroy()` on HTTP request
- `checkBackendAvailability()` — probes `claude --version`, `GET /api/tags`, `opencode --version`
- `getOllamaModels(host, port)` — `GET /api/tags`, returns `[{name, size, modified}]`

### `topologies.js`
- `TOPOLOGIES` — object with 7 keys: `star`, `chain`, `ring`, `tree`, `diamond`, `mesh`, `persistentStar`
- Each entry has: `id`, `name`, `subtitle`, `icon`, `proven`, `executable`, `description`, `bestFor`, `strengths`, `weaknesses`, `yieldMultiplier`, `layout(cx, cy, agentCount)`
- `layout()` returns `{ nodes: [...], edges: [...] }` for canvas rendering
- Only `star` has `executable: true` and `proven: true`

### `preload.js`
- Exposes `window.lightningAPI` via `contextBridge.exposeInMainWorld`
- 16 methods: 3 window controls + 4 system + 2 dialogue + 2 knowledge base + 2 session history + 2 settings + 4 event listener registrations
- Event listeners use `ipcRenderer.on` (not `invoke`) for streaming: `onDialogueTurn`, `onDialogueChunk`, `onSessionUpdate`, `onBackendStatus`

### `renderer.js`
- Single-page app with view routing via sidebar navigation
- Views: `#dashboard`, `#topology-explorer`, `#session`, `#knowledge-base`, `#history`, `#settings`
- Canvas rendering via `<canvas>` element for topology visualization — draws nodes and edges from `TOPOLOGIES[id].layout()`
- Streaming rendering: appends chunks to active turn element as they arrive via `onDialogueChunk`
- Uses `marked` library for markdown rendering in Knowledge Base view

## Data Flow — Dialogue Session

```
User fills form → startDialogue(config)
  → IPC: 'start-dialogue'
  → DialogueOrchestrator.run()
    → for turn 1..N:
      → buildPrompt() → string
      → BackendAdapter.execute(prompt, onChunk)
        → stream: IPC 'dialogue-chunk' → renderer appends to DOM
      → conversation.push({role, label, content, turnNumber, timestamp})
      → IPC 'dialogue-turn' phase=complete → renderer marks turn done
      → IPC 'session-update' progress
  → saveSession(result) → sessions.json
  → IPC invoke returns result
  → renderer shows completion state
```

## Data Flow — Knowledge Base

```
User navigates to Knowledge Base
  → lightningAPI.listDocs()
    → fs.readdir(docsDir)  ← app/../../docs/ (project root /docs/)
    → returns [{filename, name}]
  → renderer renders doc list
  → user clicks doc
  → lightningAPI.loadDoc(filename)
    → fs.readFile(path.join(docsDir, basename(filename)))
    → returns markdown string
  → renderer uses marked.parse() → HTML → innerHTML
```

## Settings Persistence

`electron-store` stores to OS app data directory. Keys: `claudeModel`, `ollamaHost`, `ollamaPort`, `ollamaModel`, `opencodeModel`, `defaultTurnCount`, `defaultMaxTokens`, `defaultBackend`.

## Session Storage

`app/data/sessions.json` — JSON array, newest first, capped at 50 entries. Schema per entry:
```json
{
  "sessionId": "session-1740000000000",
  "topic": "string",
  "participantA": { "label": "", "backend": "", "model": "" },
  "participantB": { "label": "", "backend": "", "model": "" },
  "turnCount": 5,
  "messageCount": 10,
  "conversation": [
    { "role": "a", "label": "", "content": "", "turnNumber": 1, "timestamp": 0 }
  ],
  "elapsed": 12345,
  "timestamp": "ISO8601",
  "status": "complete"
}
```
