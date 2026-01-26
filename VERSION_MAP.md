# VERSION_MAP.md — Lightning

## Active Version

**v1.0.0** — released 2026-02-27

## Version History

| Version | Date | Status | Notes |
|---------|------|--------|-------|
| 1.0.0 | 2026-02-27 | Active | Initial release. Full dialogue engine, Topology Explorer, Knowledge Base, Session History, Settings. Three backends: Claude CLI, Ollama, OpenCode. Seven topology definitions (Star executable, rest visualized only). |

## Docs Standardization Pass

Applied 2026-03-14. Added full documentation suite (18 files) and root governance files. No code changes — documentation only.

## Compliance Audit Pass

Applied 2026-03-14. Full compliance audit executed:
- Timestamped backup created: `archive/backup_20260314_161453/`
- Created directories: `resources/icons/`, `tests/`, `legacy/` (with `.gitkeep`)
- Electron: Chromium flags injected into `app/src/main.js` (no-sandbox, disable-gpu-sandbox, disable-setuid-sandbox, remote-debugging-port 58619)
- `app/package.json` scripts updated with `--no-sandbox` flags
- `app/package.json` author updated to "J. Michaels", repository URL added (sanchez314c)
- Added run scripts: `app/run-source-mac.sh`, `app/run-source-windows.bat`
- Synced `CLAUDE.md` → `AGENTS.md`
- Created `.editorconfig`, `.nvmrc` (Node 24), `.gitignore` at project root
- Added `.gitkeep` to `app/resources/icons/` (was empty)
- No OS junk files found

## Archive

No archived versions. This is the first release.

`archive/` directory exists for deprecated files but is currently empty.

## Planned Next Version

No version number assigned. See `docs/TODO.md` for planned work.

## Build Artifacts

| Target | Output | Location |
|--------|--------|----------|
| Linux AppImage | `Lightning-1.0.0.AppImage` | `app/dist/` |
| Linux deb | `lightning_1.0.0_amd64.deb` | `app/dist/` |
| Linux tar.xz | `lightning-1.0.0.tar.xz` | `app/dist/` |
| macOS DMG | `Lightning-1.0.0.dmg` | `app/dist/` |
| Windows NSIS | `Lightning Setup 1.0.0.exe` | `app/dist/` |
| Windows Portable | `Lightning 1.0.0.exe` | `app/dist/` |

Build with `cd app && npm run dist:linux` (or `:mac`, `:win`, `:all`).
