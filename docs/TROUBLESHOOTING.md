# TROUBLESHOOTING.md — Lightning

## App Won't Start — Linux Sandbox Error

**Symptom**: App crashes immediately. Terminal shows something like:
```
[0000/000000.000000:FATAL:zygote_host_impl_linux.cc]
  ... credentials.cc: Permission denied
```

**Cause**: Linux kernel blocks Electron's sandbox process without `unprivileged_userns_clone`.

**Fix**: The `run-source-linux.sh` script handles this automatically. If you're running a built AppImage:
```bash
./Lightning-1.0.0.AppImage --no-sandbox
```
Or permanently fix the kernel setting:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
echo 'kernel.unprivileged_userns_clone=1' | sudo tee /etc/sysctl.d/99-electron.conf
```

---

## Backend Shows Red — Claude CLI Not Found

**Symptom**: Dashboard shows Claude as unavailable. Dialogue fails with `Claude spawn error: ... Is Claude CLI installed?`

**Fix**:
1. Verify: `claude --version` in terminal
2. If not found, install Claude CLI from [claude.ai/code](https://claude.ai/code)
3. Ensure `claude` is on PATH (the app inherits the environment of the terminal it was launched from)
4. On some systems, Claude CLI requires authentication — run `claude` once in terminal to complete auth

---

## Backend Shows Red — Ollama Not Responding

**Symptom**: Ollama shows red. Dialogue fails with `Ollama connection error: ... Is Ollama running?`

**Fix**:
1. Start Ollama: `ollama serve`
2. Verify: `curl localhost:11434` should return `Ollama is running`
3. Check port — default is 11434. If you changed it, update in Settings
4. If Ollama is on a different machine, update `ollamaHost` in Settings

---

## Dialogue Starts But Hangs on First Turn

**Symptom**: Progress shows "thinking..." but nothing streams. No error appears.

**Possible causes:**
- The backend process started but is waiting for input or has a long TTY initialization
- Ollama is loading a large model (qwen3:30b takes 30-60 seconds to load on first use)
- Claude CLI is waiting for authentication

**Fix**:
1. Open DevTools (`--dev` flag) and check the console for errors
2. For Ollama: try `ollama run qwen3:30b "hello"` in terminal to force model load before using the app
3. For Claude: run `claude -p "hello"` in terminal to verify it responds

---

## Dialogue Output Shows Raw `<think>...</think>` Tags

**Symptom**: Ollama responses contain `<think>...</think>` blocks in the output.

**Cause**: qwen3 thinking mode is enabled. The regex stripping in `orchestrator.js` should handle this.

**Fix**: Verify you're running current code. The stripping regex is:
```js
let cleaned = output.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
```
If you're seeing tags, the output may be coming from the streaming chunks before the full output is assembled. This is a known edge case.

---

## Canvas Shows Blank / Topology Explorer Not Rendering

**Symptom**: Topology Explorer panel is empty or the canvas doesn't draw nodes.

**Fix**:
1. Open DevTools and check for JS errors
2. Try resizing the window — the canvas size may need recalculation
3. Check that `topologies.js` is not missing syntax errors (only `star` has complex coordinates, but all have layout functions)

---

## Session Not Saved After Dialogue Completes

**Symptom**: Dialogue finished successfully but doesn't appear in History.

**Cause**: `app/data/` directory may not be writable, or `sessions.json` has been corrupted.

**Fix**:
```bash
ls -la app/data/sessions.json     # check it exists and is readable
cat app/data/sessions.json        # should be a JSON array, not empty
```
If corrupted:
```bash
echo '[]' > app/data/sessions.json
```

---

## `electron-store` Import Error

**Symptom**: App fails to start with: `TypeError: Store is not a constructor`

**Cause**: `electron-store` v11 uses ES module default export. The compatibility shim in `main.js` handles this:
```js
const Store = require('electron-store').default || require('electron-store');
```

**Fix**: Ensure this line is intact in `main.js`. If you see a plain `require('electron-store')`, update it to include the `.default ||` fallback.

---

## Knowledge Base Shows Empty List

**Symptom**: Knowledge Base view shows no documents.

**Cause**: The app reads `docs/` relative to the main.js location:
```js
const docsDir = path.join(__dirname, '..', '..', 'docs');
```
This resolves to `lightning/docs/` from `lightning/app/src/main.js`.

**Fix**: Ensure `lightning/docs/` exists and contains `.md` files. The path resolves correctly only when running from `lightning/app/src/main.js`. If you've moved files, check the path resolution.

---

## OpenCode Dialogue Fails Immediately

**Symptom**: OpenCode backend errors out with `OpenCode exited with code 1` or spawn error.

**Fix**:
1. Verify: `opencode --version` in terminal
2. The app calls `opencode run --model <model>` — verify this command syntax is correct for your OpenCode version
3. Check that OpenCode is authenticated and the model string is valid
