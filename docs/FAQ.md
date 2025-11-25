# FAQ.md — Lightning

**Q: The app crashes on startup on Linux with "credentials.cc" or "zygote" errors.**

A: Electron sandbox is blocked. The `run-source-linux.sh` script fixes this automatically via `sudo sysctl -w kernel.unprivileged_userns_clone=1`. If you're running a packaged AppImage, launch it with `--no-sandbox`:
```bash
./Lightning-1.0.0.AppImage --no-sandbox
```

---

**Q: All backends show red on the dashboard. What's wrong?**

A: The app checks availability by running `claude --version`, `opencode --version`, and `GET localhost:11434/api/tags`. If none respond, no backends are configured. Install at least one: Claude CLI from [claude.ai/code](https://claude.ai/code), Ollama from [ollama.com](https://ollama.com), or OpenCode from [opencode.ai](https://opencode.ai). Then click Refresh on the dashboard.

---

**Q: Can I use a different Claude model than opus?**

A: Yes. Go to Settings and change the Claude model field. The value is passed directly to `claude --model <value>`. Any model string the Claude CLI accepts works (e.g., `sonnet`, `haiku`, `claude-opus-4-5`).

---

**Q: Participant A and Participant B can be different backends?**

A: Yes, that's a core feature. You can pit Claude Opus against a local Ollama model, or OpenCode against Claude. Each participant is independently configured with backend + model + label + optional system prompt.

---

**Q: What happens when I cancel a dialogue mid-run?**

A: `cancelDialogue()` calls `orchestrator.cancel()` which sets `this.cancelled = true` and sends `SIGTERM` to the active Claude or OpenCode process (or `destroy()` on the Ollama HTTP request). The partial conversation up to the cancellation point is saved to session history with `status: 'cancelled'`.

---

**Q: Why does qwen3 output show `<think>...</think>` blocks sometimes?**

A: qwen3 in thinking mode emits reasoning in `<think>` tags before the actual response. `orchestrator.js` strips these with a regex: `/\<think\>[\s\S]*?\<\/think\>/g`. If you're seeing raw thinking tags, check that you're on a version of the code that includes this cleanup.

---

**Q: How many sessions does the app store?**

A: The last 50 sessions. After 50, the oldest is dropped. This is hardcoded in `main.js` `saveSession()`: `sessions.slice(0, 50)`.

---

**Q: Can I point Ollama at a remote host instead of localhost?**

A: Yes. In Settings, change `ollamaHost` and `ollamaPort`. The BackendAdapter reads these from the stored settings and uses them for all HTTP requests to Ollama.

---

**Q: Only the Star topology is runnable. Why are the others just diagrams?**

A: The Chain, Ring, Tree, Diamond, Mesh, and Persistent Star topologies are theorized architectures. The Dialogue Engine currently implements the two-participant back-and-forth pattern (which is a variant of the Dialogue topology). Implementing the others requires different orchestration logic. They're included in the explorer as a design reference. See `docs/TODO.md` for the roadmap.

---

**Q: What does the reference context field do?**

A: Injects additional text into every participant's prompt under a `REFERENCE MATERIAL:` heading. Use it to paste code, documents, or prior work you want both participants to reason about. It's included in every turn's prompt, not just the first.

---

**Q: Can I add a new doc to the Knowledge Base?**

A: Yes. Drop any `.md` file into the `docs/` directory at the project root. The app reads `docs/` at runtime via `fs.readdir`. On next load of the Knowledge Base view, your file will appear.

---

**Q: The `@anthropic-ai/sdk` package is installed but Claude uses the CLI. Why?**

A: Historical decision — the SDK is there for a potential future direct API backend. The current Claude backend uses the `claude` CLI subprocess because it handles authentication, model routing, and streaming in a proven way. Adding a direct SDK backend is tracked in `docs/TODO.md`.

---

**Q: Does the app work offline?**

A: Partially. The app itself is fully local. Ollama with a local model works offline. Claude CLI and OpenCode require internet access to their respective services.
