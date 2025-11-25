# DEVELOPMENT.md — Lightning

## Dev Environment

Node.js 18+, npm. No other system dependencies beyond the AI backends you want to test with.

```bash
cd lightning/app
npm install
./run-source-linux.sh --dev
```

`--dev` opens Electron DevTools automatically and enables remote debugging on port 9222.

## Project Structure

```
lightning/
├── app/
│   ├── src/
│   │   ├── main.js          # Main process — touch for IPC, storage, lifecycle
│   │   ├── orchestrator.js  # Dialogue engine — touch for turn logic, prompts
│   │   ├── backends.js      # Backend adapters — touch to add new backends
│   │   ├── topologies.js    # Topology definitions — touch to add topologies
│   │   ├── renderer.js      # All UI — touch for views, canvas, rendering
│   │   ├── preload.js       # IPC bridge — touch only with matching main.js changes
│   │   └── index.html       # App shell — touch for layout, styles, HTML structure
│   ├── data/
│   │   └── sessions.json    # Runtime data — do not edit manually
│   ├── package.json
│   └── run-source-linux.sh
├── docs/                    # Theory + engineering docs
├── README.md
└── CHANGELOG.md
```

## Development Loop

You do NOT need to rebuild between code changes. The app runs from source. To see changes:

1. Edit any `.js` or `.html` file in `app/src/`
2. Press `Ctrl+R` in the app window (or `View > Reload` in DevTools) to reload the renderer
3. For main process changes (`main.js`, `orchestrator.js`, `backends.js`), you must quit and relaunch

Main process code does not hot-reload. Renderer code reloads with `Ctrl+R`.

## Build Commands

```bash
cd app

# Run from source
npm start                    # production
npm run dev                  # with DevTools

# Package
npm run dist:linux           # AppImage + deb + tar.xz
npm run dist:mac             # DMG + ZIP (x64, arm64, universal)
npm run dist:win             # NSIS installer + portable (x64)
npm run dist:all             # all platforms
```

Build output: `app/dist/`

All builds use `compression: "maximum"` and bundle only `src/**/*`, `resources/**/*`, `package.json`.

## Adding a Backend

1. Add method to `BackendAdapter` in `backends.js`:
   ```js
   executeYourBackend(prompt, onChunk) {
     return new Promise((resolve, reject) => {
       // spawn or HTTP call
       // call onChunk(chunk) for each streamed chunk
       // resolve(fullOutput) on completion
       // reject(new Error(...)) on failure
       this._currentProcess = proc; // for cancel()
     });
   }
   ```
2. Add `case 'yourbackend':` in `BackendAdapter.execute()`
3. Add availability check in `checkBackendAvailability()`
4. Add default model setting in `main.js` `get-settings` handler
5. Add setting field in `renderer.js` Settings view
6. Add to the backend selector in the Session configuration form

## Adding a Topology

1. Add entry to `TOPOLOGIES` in `topologies.js`:
   ```js
   yourTopology: {
     id: 'yourTopology',
     name: 'Your Topology',
     subtitle: 'Short Description',
     icon: '🔷',
     proven: false,
     executable: false,  // true only if orchestrator supports it
     description: '...',
     bestFor: '...',
     strengths: [...],
     weaknesses: [...],
     yieldMultiplier: 'Unknown',
     layout(cx, cy, agentCount = 4) {
       // return { nodes: [...], edges: [...] }
     }
   }
   ```
2. The Topology Explorer renders all entries in `TOPOLOGIES` automatically.
3. If `executable: true`, implement the topology's turn logic in `orchestrator.js`.

## Debugging

Open DevTools with `--dev` flag or `Ctrl+Shift+I`. The console shows:
- IPC call logs (if you add them)
- Renderer errors
- `marked` parse errors (Knowledge Base)

For main process logs, they appear in the terminal where you launched the app.

Backend errors surface via the `session-update` IPC event with `phase: 'error'`.

## No Test Suite

There is no automated test suite. All testing is manual — run the app and exercise the dialogue engine with different backend combinations. See `docs/TODO.md` for planned test work.

## Code Standards

- No UI frameworks. Vanilla JS only in renderer.
- All IPC goes through `lightningAPI` contextBridge. No exceptions.
- New backends must implement streaming — `onChunk` callback, not buffered response.
- All backend errors must propagate via `session-update` IPC, not silent swallowing.
- Keep files under 800 lines.
