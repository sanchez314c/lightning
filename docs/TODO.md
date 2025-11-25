# TODO

## Known Issues

- Long dialogues (30+ turns) can hit context window limits causing degraded responses
- Streaming output sometimes drops the last few tokens of a turn if the process exits quickly
- Backend health check for Claude can be slow (runs a real prompt, takes 2-3 seconds)
- Session history search is basic substring matching, no fuzzy search
- Topology explorer diagrams are static; no interactive simulation of message passing

## Planned Features

### High Priority
- [ ] OpenAI/GPT backend support alongside Claude and Ollama
- [ ] Configurable turn limits and stopping conditions
- [ ] Export dialogue transcripts to Markdown or PDF
- [ ] Temperature and system prompt controls per participant

### Medium Priority
- [ ] Multi-agent dialogues (3+ participants, round-robin or directed)
- [ ] Dialogue templates/presets for common use cases (debate, brainstorm, code review)
- [ ] Cost estimation before starting a dialogue
- [ ] Side-by-side comparison mode (same topic, different model pairs)

### Low Priority
- [ ] Audio synthesis of dialogue turns (TTS)
- [ ] Interactive topology simulation (animate message flow between nodes)
- [ ] Plugin system for custom backends
- [ ] Dialogue branching (fork from any turn and explore an alternate path)

## Technical Debt

- The preload bridge exposes more IPC channels than strictly necessary
- No automated tests for dialogue engine or backend health checks
- Topology data is hardcoded in the renderer; should be in a shared data file
- Session storage uses localStorage; should migrate to IndexedDB for larger histories
- Error handling for CLI subprocess failures could be more granular
