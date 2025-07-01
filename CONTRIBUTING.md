# Contributing to Lightning

Thanks for your interest in contributing. Lightning is a research project and experimental desktop app — contributions that advance the theory, improve the dialogue engine, or add new backend support are especially welcome.

---

## What We're Looking For

- **New backend adapters**: Add support for other LLM providers (OpenAI, Groq, LM Studio, etc.) in `app/src/backends.js`
- **Topology implementations**: The Chain, Ring, Tree, Diamond, Mesh, and Persistent Star topologies are theorized but not yet executable — implementing them is high-value work
- **Empirical results**: If you run a multi-model session and get interesting results, documenting the yield (findings count, quality notes) helps validate or challenge the theory
- **Bug fixes**: Especially around the streaming renderer, session persistence, or backend error handling
- **UI improvements**: The app is intentionally minimal — improvements that stay minimal but work better are welcome

---

## Getting Started

```bash
git clone https://github.com/sanchez314c/lightning
cd lightning/app
npm install
./run-source-linux.sh --dev
```

The `--dev` flag opens Electron DevTools automatically.

---

## Code Standards

- **No frameworks**: The renderer is vanilla JS. Keep it that way unless there's a compelling reason.
- **IPC discipline**: All main-process access goes through the `lightningAPI` contextBridge surface in `preload.js`. Don't add `nodeIntegration` workarounds.
- **Backend pattern**: New backends follow the `BackendAdapter` pattern in `backends.js` — implement `execute(prompt, onChunk)` and `cancel()`.
- **Streaming**: Dialogue output must stream. Don't buffer the full response before displaying.
- **Error handling**: Every backend error should surface a clear message to the renderer via the `session-update` IPC event.

---

## Submitting Changes

1. Fork the repo and create a feature branch: `git checkout -b feature/your-feature-name`
2. Make your changes. Test them by running the app with `./run-source-linux.sh --dev`
3. Verify the dialogue engine still works end-to-end with at least one backend
4. Open a pull request against `main` with a clear description of what you changed and why

---

## Commit Format

Use conventional commits:

```
feat: add Groq backend adapter
fix: prevent streaming cursor from persisting after turn complete
docs: add Chain topology implementation notes
refactor: extract prompt-building logic into separate module
```

---

## Reporting Issues

Use the GitHub issue templates. For bugs, include the backend you were using, the error message from DevTools console, and whether it's reproducible.

---

## Code of Conduct

This project follows the [Contributor Covenant v2.1](CODE_OF_CONDUCT.md). Be direct, be constructive, be kind.
