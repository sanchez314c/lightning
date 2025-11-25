# Learnings

Development discoveries, gotchas, and things that surprised us.

## The 6-10x Discovery

The core insight behind Lightning came from a real experiment on February 26, 2026. Six parallel agents auditing the SWARM framework produced 245 findings vs. the expected 20-40 from a single pass. The amplification came not from the agents being better individually, but from strategic decomposition: each agent got a precisely scoped sub-problem and context-specific prompts.

## LLM-to-LLM Dialogue Patterns

- **Turn length matters more than turn count.** Short, focused turns (2-3 paragraphs) produce better dialogue than long essays. The models build on each other's ideas more effectively with shorter exchanges.
- **The "warm context" problem is real.** Models perform better when they have the full conversation history, but context windows fill up fast in multi-turn dialogues. The app keeps full history but this limits total dialogue length.
- **Different model pairings produce different dynamics.** Claude tends to be more structured and analytical. Ollama models (depending on which) can be more creative but less consistent. The best dialogues come from models with complementary styles.

## Electron Architecture

- **Context isolation is non-negotiable** for an app that executes CLI commands (claude, ollama). All backend communication goes through the preload bridge.
- **Streaming output from CLI processes** (claude -p, ollama) required custom line buffering. Node's child_process doesn't stream cleanly by default -- you get chunks at arbitrary boundaries.
- **The topology explorer canvas** was initially built with raw Canvas API but moved to a simpler DOM-based approach. For the 8 static topology diagrams, DOM elements with CSS positioning were more maintainable than canvas drawing.

## Backend Health Checks

- **Checking if `claude` CLI is available** isn't as simple as `which claude`. The binary might exist but auth might be expired. The health check runs a minimal prompt to verify end-to-end functionality.
- **Ollama health** checks need to verify both the server (HTTP ping) and that at least one model is pulled. An empty Ollama instance is technically "healthy" but useless.

## Knowledge Base

- **Bundling markdown docs inside the Electron app** was the right call over fetching them from a URL. It means the theory docs work offline and load instantly. The trade-off is that updating docs requires a new build, but these docs don't change often.
