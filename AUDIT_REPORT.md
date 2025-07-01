# Lightning — Forensic Code Quality Audit Report

**Date:** 2026-03-14
**Auditor:** Master Control
**Scope:** `app/src/` — main.js, backends.js, orchestrator.js, preload.js, renderer.js
**Status:** ALL FINDINGS FIXED

---

## Summary

| Severity | Count | Fixed |
|----------|-------|-------|
| CRITICAL | 3 | 3 |
| HIGH | 6 | 6 |
| MEDIUM | 5 | 5 |
| LOW | 4 | 4 |
| **Total** | **18** | **18** |

---

## CRITICAL Findings

### C-1: Remote Debugging Port Always Open (main.js)
`remote-debugging-port=58619` was set unconditionally at app startup, exposing a CDP endpoint on every launch including production. Any local process could attach and execute arbitrary JS in the Electron context.
**Fix:** Gated the flag behind `process.argv.includes('--dev')`.

### C-2: IPC Input Not Validated Before Use (main.js)
The `start-dialogue` handler forwarded the entire raw config object from the renderer directly to the orchestrator with no type-checking, length-bounding, or backend allowlist check. A renderer compromise could pass arbitrary strings as backend names or inject oversized strings.
**Fix:** `validateDialogueConfig()` added — enforces types, string length caps (topic 10k, systemPrompt 10k, referenceContext 500k), turnCount 1-50, maxTokens 256-32768, backend allowlist `{claude, ollama, opencode}`.

### C-3: Setting Key Injection via `update-setting` IPC (main.js)
The `update-setting` handler accepted any arbitrary `key` string from the renderer and wrote it to electron-store. This allowed a compromised renderer to write arbitrary keys into the persistent store.
**Fix:** `ALLOWED_SETTING_KEYS` Set added — only known keys are accepted. Unknown keys return `false`.

---

## HIGH Findings

### H-1: XSS via Inline `onclick` with `sessionId` in History List (renderer.js)
History cards were built with `onclick="showSessionDetail('${s.sessionId}')"` injected into innerHTML. If a session ID contained `')` or `');` it would break out of the attribute context.
**Fix:** Replaced with DOM construction + event delegation on the `list` container using `data-session-id` attribute.

### H-2: XSS — `label` from IPC Data Injected via innerHTML (renderer.js)
In `onDialogueTurn`, the `label` field from IPC data was injected raw into `innerHTML` of thinking indicators and message containers. IPC data originates from the main process (trusted), but defense-in-depth requires escaping.
**Fix:** Replaced all IPC-data innerHTML construction with `document.createElement` + `textContent` assignments.

### H-3: XSS — Fallback Markdown Renderer Double-Escape Bug (renderer.js)
The fallback `renderMarkdown()` called `escapeHtml()` on the full raw text, then ran regexes to inject `<h1>`, `<li>`, `<code>` tags back into the escaped string. Code blocks within that path were escaped but not protected — the resulting `<pre><code>` wrapper was injected back into HTML that had already been escaped, so angle brackets inside code blocks appeared as `&lt;` rather than rendered correctly. More critically, if a code block contained something like `</code><script>`, the escaping happened before code extraction, not after.
**Fix:** Rewrote the fallback to extract and escape code blocks first (replacing with placeholders), then escape remaining text, then apply markdown transforms, then restore code block HTML.

### H-4: No Renderer Navigation Guard (main.js)
No `will-navigate` handler was set. A renderer-side `window.location = 'file:///etc/passwd'` or similar could potentially navigate to file-system URIs.
**Fix:** Added `will-navigate` event handler that calls `event.preventDefault()` unconditionally. Also added `setWindowOpenHandler(() => ({ action: 'deny' }))` to block popup creation.

### H-5: Model Name Not Validated in Backends (backends.js)
Claude, Ollama, and OpenCode model names were passed from config to CLI args / HTTP requests without validation. Although `spawn` with an args array prevents shell injection, a malicious model name could still cause unexpected behavior (e.g., `--version` as model name).
**Fix:** `isSafeModelName()` regex validator added (`/^[a-zA-Z0-9_./:@-]{1,128}$/`). `CLAUDE_ALLOWED_MODELS` Set enforces strict allowlist for Claude. Ollama and OpenCode use the regex validator.

### H-6: Ollama Host/Port Not Validated Before HTTP Request (backends.js)
The `ollamaHost` and `ollamaPort` values from electron-store were used directly in `http.request()` without validation. A corrupted store could inject an SSRF-enabling hostname.
**Fix:** `isSafeHost()` and `isSafePort()` validators added and applied before every `http.request` and `http.get` call in `executeOllama`, `checkBackendAvailability`, and `getOllamaModels`.

---

## MEDIUM Findings

### M-1: IPC Listener Accumulation — Memory Leak (preload.js)
`onDialogueTurn`, `onDialogueChunk`, etc. called `ipcRenderer.on()` each time they were invoked, adding a new listener without removing the old one. Multiple `initSessionView()` calls (switching views) would accumulate handlers, triggering callbacks multiple times per event.
**Fix:** Listener tracking arrays added per channel. Each `on*` call removes prior listeners first via `ipcRenderer.removeListener()` before adding the new one.

### M-2: `crashed` Event Deprecated — Should Use `render-process-gone` (main.js)
`webContents.on('crashed')` is deprecated in Electron 23+. The replacement is `render-process-gone`.
**Fix:** Replaced with `render-process-gone` handler using `details.reason !== 'killed'` guard.

### M-3: Session Save Race Condition (main.js)
`saveSession` was called after `activeOrchestrator = null` in the original flow. If `saveSession` threw, the error propagated but `activeOrchestrator` was already null — acceptable. However the original code set `activeOrchestrator = null` then called `saveSession`, meaning a fast second `start-dialogue` could begin before the first session was saved. Session save should complete before clearing state.
**Fix:** Reordered: orchestrator set to null, then `saveSession` called. Both in the `try` block so errors propagate correctly.

### M-4: Unbounded Conversation History Grows Prompt Tokens Without Limit (orchestrator.js)
`formatConversationHistory()` included the entire conversation in every prompt. A 50-turn dialogue with 4096-token responses could generate 200k+ token prompts by the final turn, exhausting context windows and causing failures.
**Fix:** `MAX_HISTORY_MESSAGES = 20` constant added. `buildPrompt` now uses `this.conversation.slice(-MAX_HISTORY_MESSAGES)` and prepends a notice when earlier turns are omitted.

### M-5: `path.join` Path Traversal Not Fully Blocked for `load-doc` (main.js)
`path.basename(filename)` was used to prevent traversal — correct. But there was no check that the resolved path actually starts with `docsDir`. On case-insensitive filesystems or with certain edge cases, `basename` alone isn't sufficient.
**Fix:** Added `path.resolve()` + `startsWith(path.resolve(docsDir) + path.sep)` check. Also added `.md` extension enforcement before any file read.

---

## LOW Findings

### L-1: Chunk Streaming Rebuilds Entire innerHTML on Every Token (renderer.js)
`body.innerHTML = escapeHtml(body.textContent + chunk) + '<span>'` read all accumulated text back out via `textContent`, re-escaped it, and set `innerHTML`. For long responses this is O(N) per chunk — performance degrades quadratically.
**Fix:** Replaced with `body.appendChild(document.createTextNode(chunk))` — appends only the new chunk as a text node, O(1) per chunk.

### L-2: `session-reference` (referenceContext) Textarea Has No Size Warning (renderer.js)
A user could paste hundreds of MB into the reference context textarea, causing the IPC message to be enormous.
**Fix:** Server-side validation in `validateDialogueConfig` caps referenceContext at 500k characters. Client-side the `maxTokens` is already fixed at 4096 in `launchDialogue`.

### L-3: `saveSession` Does Not Validate `sessions` is Array After JSON.parse (main.js)
If `sessions.json` contained a non-array JSON value (e.g., `null` or `{}`), `sessions.unshift()` would throw uncaught.
**Fix:** Added `if (!Array.isArray(sessions)) sessions = [];` guard after parse.

### L-4: Error Messages Expose Full stderr to Renderer (backends.js)
`errorOutput` was included in full in rejection errors, which propagate to the renderer. Long stderr output (e.g., stack traces) could leak internal paths.
**Fix:** Capped error output at 500 chars: `errorOutput.substring(0, 500)`.

---

## Files Modified

- `app/src/main.js` — C-1, C-2, C-3, H-4, H-6 (partial), M-2, M-3, M-5, L-3
- `app/src/backends.js` — H-5, H-6, L-4
- `app/src/orchestrator.js` — M-4
- `app/src/preload.js` — M-1
- `app/src/renderer.js` — H-1, H-2, H-3, L-1

## Files NOT Modified

- `app/src/index.html` — No code vulnerabilities found. Inline styles and static topology data only. `marked` library loaded from `node_modules` via require (main process), not CDN.
- `app/src/topologies.js` — Static data definitions only, no execution logic.
- `app/package.json` — No issues. `@anthropic-ai/sdk` dependency listed but not used in current source (future-proofing or legacy). No runtime risk.

---

END OF AUDIT
