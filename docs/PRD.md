# Product Requirements Document

## Overview

Lightning is a desktop application for orchestrating and observing live LLM-to-LLM dialogues. It pairs two AI models on a topic and lets them converse in real-time, producing richer output than either model alone. It also serves as a reference implementation for multi-model cognitive architecture theory.

## Target Users

- AI researchers exploring multi-agent interaction patterns
- Developers who want to see how different LLM combinations perform on problems
- Anyone curious about emergent behavior in AI-to-AI conversations
- Teams evaluating LLM capabilities through comparative dialogue

## Core Features

| Feature | Priority | Status |
|---------|----------|--------|
| Live LLM-to-LLM dialogue with streaming | P0 | Complete |
| Claude CLI backend | P0 | Complete |
| Ollama backend | P0 | Complete |
| Configurable participants and topics | P0 | Complete |
| Session history with local persistence | P1 | Complete |
| Topology explorer (8 architectures) | P1 | Complete |
| Built-in knowledge base viewer | P2 | Complete |
| Backend health monitoring | P1 | Complete |

## Non-Goals

- **Not a chat app.** Users don't converse with the AI; they watch two AIs converse with each other.
- **Not a benchmarking tool.** It doesn't score or rank model performance quantitatively.
- **Not a training framework.** No fine-tuning, RLHF, or model modification.
- **No cloud deployment.** It's a local desktop app by design; the value is in running it on your own machine with your own API keys.
- **No autonomous agent execution.** The dialogues are conversational, not task-executing. Models discuss but don't take actions.

## Success Criteria

- Two LLMs can sustain a 20+ turn dialogue without degradation
- Streaming output appears in real-time with less than 500ms latency from generation
- All 8 topology patterns are documented and visually represented
- Session history persists across app restarts
- Backend health checks correctly detect available and unavailable providers
