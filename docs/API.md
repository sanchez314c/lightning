# API.md — Lightning IPC Reference

## `window.lightningAPI` — Renderer to Main

All methods return Promises. Exposed via `contextBridge` in `preload.js`.

### Window Controls

```js
lightningAPI.windowMinimize()   // minimize window
lightningAPI.windowMaximize()   // maximize / unmaximize toggle
lightningAPI.windowClose()      // close window
```

### System

```js
lightningAPI.openExternal(url)
// Opens URL in system browser.
// Only allows http://, https://, mailto: URLs.

lightningAPI.getAppInfo()
// Returns: { name, version, description, tagline, author, license }

lightningAPI.checkBackends()
// Probes all three backends.
// Returns: { claude: bool, ollama: bool, opencode: bool }
// Side effect: also emits 'backend-status' event to renderer.

lightningAPI.getOllamaModels()
// Returns: [{ name: string, size: number, modified: string }]
// Returns [] on error or if Ollama is not running.

lightningAPI.selectDirectory()
// Opens system directory picker dialog.
// Returns: string (path) | null (if cancelled)
```

### Dialogue Session

```js
lightningAPI.startDialogue(config)
// config shape:
// {
//   topic: string,
//   referenceContext: string | null,
//   turnCount: number,          // default 5
//   maxTokens: number,          // default 4096
//   participantA: {
//     backend: 'claude' | 'ollama' | 'opencode',
//     model: string,
//     label: string,
//     systemPrompt: string,
//   },
//   participantB: { same as A }
// }
//
// Returns session result object:
// {
//   sessionId: 'session-<timestamp>',
//   topic: string,
//   participantA: { label, backend, model },
//   participantB: { label, backend, model },
//   turnCount: number,
//   messageCount: number,       // turnCount * 2
//   conversation: [
//     { role: 'a'|'b', label, content, turnNumber, timestamp }
//   ],
//   elapsed: number,            // milliseconds
//   timestamp: string,          // ISO8601
//   status: 'complete' | 'cancelled'
// }
//
// Throws on backend error.

lightningAPI.cancelDialogue()
// Cancels active dialogue. No return value.
// Triggers 'session-update' event with phase: 'cancelled'.
```

### Knowledge Base

```js
lightningAPI.listDocs()
// Returns: [{ filename: string, name: string }]
// Lists all .md files in the project docs/ directory.
// 'name' is filename with .md stripped and hyphens replaced with spaces.

lightningAPI.loadDoc(filename)
// Returns: string (markdown content)
// filename must be a basename (path.basename is applied server-side).
// Returns error markdown string if file not found.
```

### Session History

```js
lightningAPI.getSessions()
// Returns: array of session objects (same schema as startDialogue result)
// Newest first. Capped at 50 entries.

lightningAPI.getSessionDetail(id)
// id: session ID string ('session-<timestamp>')
// Returns: full session object | null
```

### Settings

```js
lightningAPI.getSettings()
// Returns:
// {
//   claudeModel: string,        // default: 'opus'
//   ollamaHost: string,         // default: 'localhost'
//   ollamaPort: number,         // default: 11434
//   ollamaModel: string,        // default: 'qwen3:30b'
//   opencodeModel: string,      // default: 'zai-coding-plan/glm-5'
//   defaultTurnCount: number,   // default: 5
//   defaultMaxTokens: number,   // default: 4096
//   defaultBackend: string,     // default: 'claude'
// }

lightningAPI.updateSetting(key, value)
// key: one of the settings keys above
// value: any serializable value
// Returns: true
```

## Main to Renderer Events

Registered via `ipcRenderer.on` in `preload.js`, called via `lightningAPI.on*` in renderer.

```js
lightningAPI.onDialogueTurn(callback)
// Fires at start and end of each participant's turn.
// callback receives:
// {
//   participant: 'a' | 'b',
//   label: string,
//   turnNumber: number,
//   phase: 'thinking' | 'complete',
//   content: string,  // only when phase === 'complete'
// }

lightningAPI.onDialogueChunk(callback)
// Fires for each streamed text chunk during a turn.
// callback receives:
// {
//   participant: 'a' | 'b',
//   turnNumber: number,
//   chunk: string,
//   totalLength: number,   // accumulated length so far
// }

lightningAPI.onSessionUpdate(callback)
// Fires at session milestones.
// callback receives:
// {
//   phase: 'starting' | 'running' | 'complete' | 'error' | 'cancelled',
//   message: string,
//   turn: number,          // only when phase === 'running'
//   totalTurns: number,    // only when phase === 'running'
// }

lightningAPI.onBackendStatus(callback)
// Fires after checkBackends() completes.
// callback receives: { claude: bool, ollama: bool, opencode: bool }
```

## Backend Adapter (Internal)

`BackendAdapter` in `backends.js` — not exposed to renderer, used only by `orchestrator.js`.

```js
new BackendAdapter(type, config)
// type: 'claude' | 'ollama' | 'opencode'
// config: { model, maxTokens, ollamaHost, ollamaPort, workDir }

adapter.execute(prompt, onChunk)
// Returns: Promise<string> — full accumulated output
// onChunk(chunk: string) called for each streamed piece

adapter.cancel()
// Kills process (SIGTERM) or destroys HTTP request
```
