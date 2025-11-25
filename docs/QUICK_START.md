# QUICK_START.md — Lightning

## Clone to Running in 10 Steps

1. **Clone the repo**
   ```bash
   git clone https://github.com/sanchez314c/lightning
   cd lightning
   ```

2. **Install Node dependencies**
   ```bash
   cd app
   npm install
   ```

3. **Verify Node.js 18+**
   ```bash
   node --version   # must show v18.x or later
   ```

4. **Set up at least one backend**

   Option A — Claude CLI:
   ```bash
   # Install from https://claude.ai/code, then:
   claude --version
   ```

   Option B — Ollama:
   ```bash
   # Install from https://ollama.com, then:
   ollama serve &
   ollama pull qwen3:30b
   ```

   Option C — OpenCode:
   ```bash
   # Install from https://opencode.ai, then:
   opencode --version
   ```

5. **Launch the app**
   ```bash
   ./run-source-linux.sh
   ```
   *(On macOS/Windows: `npm start`)*

6. **Verify backends on the Dashboard**
   The dashboard shows live status. At least one backend should show green.

7. **Configure a dialogue**
   - Click **New Dialogue** (or navigate to the Session view)
   - Enter a topic (e.g., "How should we architect a distributed rate limiter?")
   - Set Participant A: choose a backend and model
   - Set Participant B: choose a backend and model (can be the same or different)
   - Set turn count (default 5 = 10 total messages)

8. **Start the dialogue**
   Click **Start**. Both participants stream their responses in real-time.

9. **Explore the Topology Explorer**
   Navigate to **Topologies** in the sidebar. All 7 architectures are visualized on an interactive canvas.

10. **Read the theory**
    Navigate to **Knowledge Base** in the sidebar. The DISCOVERY, THEORY, ARCHITECTURES, WARM-CONTEXT, and COMPARISONS docs are built in.

## Dev Mode

For development with DevTools:
```bash
./run-source-linux.sh --dev
```
DevTools open automatically. Remote debugging available on `localhost:9222`.

## That's it

Session history is saved automatically. Settings persist. No account required for Ollama — it runs fully local.
