# WORKFLOW.md — Lightning Development Workflow

## Branching Strategy

- `main` — stable, release-ready code
- Feature branches: `feature/<name>` (e.g., `feature/groq-backend`)
- Bug fixes: `fix/<description>` (e.g., `fix/streaming-cursor-persists`)
- Docs: `docs/<description>` (e.g., `docs/add-architecture-doc`)

Always branch from `main`. Merge via pull request.

## Commit Format

Conventional commits:

```
feat: add Groq backend adapter
fix: prevent streaming cursor persisting after turn complete
docs: add Chain topology implementation notes
refactor: extract prompt-building logic into separate module
chore: bump version to 1.1.0
test: add backend adapter unit tests
```

## Development Loop

1. Branch from `main`
2. Make changes in `app/src/`
3. Run with `./run-source-linux.sh --dev`
4. Test manually — exercise dialogue engine, topology explorer, knowledge base, history
5. For backend changes: test with each affected backend
6. For IPC changes: verify renderer, preload, and main all match
7. Commit with conventional commit message
8. Open PR against `main`
9. Describe what changed, why, and how you tested it

## No Build Required for Dev

The app runs directly from source. No compile step, no watch mode, no bundling. Edit → reload (`Ctrl+R`) → test.

Main process changes require a full app restart.

## Testing

There is no automated test suite. Manual testing covers:
- Full dialogue with each backend (Claude, Ollama, OpenCode)
- Cancellation mid-dialogue
- Session save/load
- Topology explorer canvas rendering (all 7 topologies)
- Knowledge Base doc loading
- Settings persistence across restarts
- Backend availability check

Before merging any PR, verify the dialogue engine still works end-to-end with at least one backend.

## Contribution Priorities

High value, per `CONTRIBUTING.md`:
1. New backend adapters (Groq, OpenAI, LM Studio, Anthropic direct API)
2. Topology implementations (Chain, Ring, Tree, Diamond, Mesh, Persistent Star)
3. Empirical yield data from actual multi-model sessions
4. Bug fixes in streaming renderer or session persistence

Lower priority:
- UI cosmetic changes
- Adding dependencies
- Framework migrations

## Code Review Criteria

- Does it follow the existing `BackendAdapter` pattern? (for backend PRs)
- Does all IPC go through `lightningAPI` contextBridge? (for IPC changes)
- Does streaming work? (no buffered-then-displayed responses)
- Do errors surface via `session-update` IPC, not silent swallowing?
- Is the UI still vanilla JS? (no framework imports)
- Files under 800 lines?

## Release Workflow

See `docs/DEPLOYMENT.md` for the full release checklist.

Summary:
1. Update version in `package.json`
2. Update `CHANGELOG.md` and `VERSION_MAP.md`
3. Commit + tag
4. `npm run dist:all`
5. Test built artifacts
6. GitHub release with artifacts attached
