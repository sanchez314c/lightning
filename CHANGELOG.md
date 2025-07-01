# Changelog

All notable changes to Lightning are documented here.

---

## [Unreleased]

---

## [1.0.2] — 2026-03-14 17:42 UTC — Neo-Noir Glass Monitor Restyle

### Design System
- Applied full Neo-Noir Glass Monitor design system (canonical spec)
- Replaced partial token set with complete :root block — canonical bg, text, accent, border, glass, gradient, shadow, radius, spacing, transition tokens
- Added `--glass-bg`, `--glass-border`, `--glass-highlight` tokens for glass treatment
- Glass cards now use `--glass-border` (rgba white shimmer) instead of opaque `--border-subtle`
- Glass cards have `overflow: hidden` for proper inner highlight containment
- Hover states: `translateY(-2px)` + shadow escalation to `--shadow-card-hover`
- Ambient gradient mesh (radial teal + purple) on dashboard hero card with dot particle grid overlay
- App container uses `--gradient-bg` (true gradient) instead of flat `--bg-surface`
- Body font upgraded to Inter system stack with `-webkit-font-smoothing: antialiased`

### Title Bar
- Added absolute drag handle div (`z-index: 50`, `-webkit-app-region: drag`)
- Title bar itself set to `position: relative; z-index: 100; background: transparent`
- Window controls at `z-index: 200` (above drag handle)
- Replaced emoji app icon with `<img src="icon-titlebar.png">` (18px, real PNG)
- Generated teal lightning bolt icon PNG (`src/icon-titlebar.png`, `resources/icons/icon.png`)
- About (i) and Settings gear are now SVG flat icons (no circle background, gap: 2px)
- Grouped into `title-bar-actions` (flat) and `title-bar-window-controls` (circular) with margin-right: 10px separation
- Window controls use HTML entity characters (2500/25A1/2715) for clean rendering

### About Modal
- Rebuilt to canonical spec: layered 4-stop box-shadow, glass-border border, ::before inner highlight
- Overlay uses `display: none / display: flex` toggle (not opacity) for proper fade-in animation
- Added `<img>` app icon (64px, rounded 12px), GitHub SVG badge, email field
- Close button hover now correctly turns red (`var(--error)`)
- GitHub link wired via `window.lightningAPI.openExternal` IPC (no window.open)
- Escape key closes modal, overlay click closes modal

### Electron Config
- Added `resizable: true`, `roundedCorners: true` to BrowserWindow
- `titleBarStyle: 'hiddenInset'` now only applied on macOS (conditional spread)
- Linux flags: added `enable-transparent-visuals` and `disable-gpu-compositing` (NOT disable-gpu)

### Scrollbars
- Global invisible-at-rest scrollbar rule: thumb fully transparent by default, appears on parent hover
- Removed always-visible scrollbar overrides from `.view-container`, `.kb-content`, `.feed-log`

### Status Bar
- Status dot glow uses `var(--success)` directly as box-shadow color
- Offline state uses `#52525b` with no glow
- Status right uses gap: 16px flex layout

---

## [1.0.1] — 2026-03-14

### Security
- **[CRITICAL] Remote debugging port** (`remote-debugging-port=58619`) now only enabled in `--dev` mode, not production launches (`main.js`)
- **[CRITICAL] IPC input validation** added to `start-dialogue` handler — full type checking, string length caps, backend allowlist, integer range guards for turnCount and maxTokens (`main.js`)
- **[CRITICAL] Setting key injection** blocked — `update-setting` now only accepts known keys from an explicit allowlist (`main.js`)
- **[HIGH] XSS** — History list cards rebuilt with DOM construction + event delegation, eliminating inline `onclick` with unescaped session IDs (`renderer.js`)
- **[HIGH] XSS** — All IPC-sourced data (label, content, role) now set via `textContent`, never `innerHTML` (`renderer.js`)
- **[HIGH] XSS** — Fallback markdown renderer rewrote to extract+escape code blocks before processing, preventing escape-order bugs (`renderer.js`)
- **[HIGH] Renderer navigation** blocked — `will-navigate` and `setWindowOpenHandler` added to prevent renderer from navigating to external/file URIs (`main.js`)
- **[HIGH] Model name injection** — `isSafeModelName()` validator and `CLAUDE_ALLOWED_MODELS` allowlist added to all backend execution paths (`backends.js`)
- **[HIGH] SSRF via Ollama host/port** — `isSafeHost()` and `isSafePort()` validators added before all HTTP calls (`backends.js`)

### Fixed
- **[MEDIUM] IPC listener memory leak** — preload listener tracking prevents accumulation on repeated `onDialogueTurn` / `onDialogueChunk` registrations (`preload.js`)
- **[MEDIUM] Deprecated `crashed` event** replaced with `render-process-gone` (`main.js`)
- **[MEDIUM] Unbounded prompt growth** — conversation history now capped at last 20 messages in prompts to prevent token exhaustion on long sessions (`orchestrator.js`)
- **[MEDIUM] Path traversal** in `load-doc` — `path.resolve()` + `startsWith()` check added, `.md` extension enforced (`main.js`)
- **[MEDIUM] sessions.json corrupt state** — `Array.isArray` guard added after JSON.parse in `saveSession` (`main.js`)
- **[LOW] Quadratic chunk streaming** — replaced innerHTML rebuild per chunk with `appendChild(createTextNode(chunk))`, O(1) per chunk (`renderer.js`)
- **[LOW] Stderr leakage** — error messages from CLI processes capped at 500 chars (`backends.js`)

---

## [1.0.0] — 2026-02-27

### Added

- **Project structure**: `lightning/` with `docs/` and `app/` directories
- **README.md**: Project overview, origin story, structure
- **Electron app** (`app/`):
  - `src/main.js`: Main process with IPC handlers for window controls, dialogue sessions, knowledge base, session history, settings
  - `src/orchestrator.js`: `DialogueOrchestrator` class — runs N-turn LLM-to-LLM conversations with real-time streaming events
  - `src/backends.js`: `BackendAdapter` supporting Claude CLI (stdin/stdout), Ollama HTTP streaming API, OpenCode CLI; `checkBackendAvailability()` and `getOllamaModels()` helpers
  - `src/topologies.js`: 7 topology definitions (Star, Chain, Ring, Tree, Diamond, Mesh, Persistent Star) with canvas layout functions
  - `src/renderer.js`: View routing (dashboard, topology explorer, session, knowledge base, history, settings); live streaming rendering; canvas topology visualization
  - `src/preload.js`: `contextBridge` API surface (`lightningAPI`) exposing 16 IPC calls to renderer
  - `src/index.html`: Full app shell with sidebar nav, all view panels, custom titlebar
  - `app/data/sessions.json`: Auto-created session storage (last 50 sessions)
  - `run-source-linux.sh`: Development launcher with sandbox fix and dep check
- **Theory documentation** (served in-app via Knowledge Base):
  - `docs/DISCOVERY.md`: Empirical observation from SWARM audit (6 agents, 245 findings, 6-10x yield)
  - `docs/THEORY.md`: Five mechanisms — Attention Economics, Prompt Optimization Cascade, Domain Isolation, Parallel Execution, Emergent Cross-Domain Synthesis
  - `docs/ARCHITECTURES.md`: 7 topology catalog with ASCII diagrams, properties, and selection guide
  - `docs/WARM-CONTEXT.md`: Persistent Star / Cognitive RAG deep dive — comprehension vs. retrieval
  - `docs/COMPARISONS.md`: Lightning vs. RAG, CoT, fine-tuning, long context, ToT, multi-agent frameworks, MoE
- **CHANGELOG.md**: This file

---

## [Docs Standardization] — 2026-03-14

### Added

- **Root governance files**: CONTRIBUTING.md, CODE_OF_CONDUCT.md, SECURITY.md, CLAUDE.md, AGENTS.md, VERSION_MAP.md
- **LICENSE**: MIT license file
- **GitHub templates**: `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_request.md`, `.github/PULL_REQUEST_TEMPLATE.md`
- **Documentation suite** (`docs/`): README.md (index), ARCHITECTURE.md, INSTALLATION.md, DEVELOPMENT.md, API.md, BUILD_COMPILE.md, DEPLOYMENT.md, FAQ.md, TROUBLESHOOTING.md, TECHSTACK.md, WORKFLOW.md, QUICK_START.md, LEARNINGS.md, PRD.md, TODO.md
- **`archive/`** directory for deprecated files
- Full 27-file documentation standard applied to repository
