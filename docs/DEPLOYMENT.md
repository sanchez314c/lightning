# DEPLOYMENT.md — Lightning Release Process

## Current Distribution Model

Lightning v1.0.0 is distributed via GitHub releases. No auto-update mechanism is implemented. Users download and install manually.

## Release Checklist

1. Update version in `app/package.json` (`"version"`)
2. Update `CHANGELOG.md` — add dated entry with all changes
3. Update `VERSION_MAP.md` — add row to version history table
4. Commit: `chore: bump version to X.Y.Z`
5. Tag: `git tag vX.Y.Z`
6. Build all platforms: `cd app && npm run dist:all`
7. Test the built artifacts:
   - Linux: run AppImage with `--no-sandbox`, verify dialogue engine works
   - macOS: mount DMG, right-click Open (unsigned), verify
   - Windows: run installer, verify
8. Create GitHub release with tag `vX.Y.Z`
9. Upload `app/dist/` artifacts as release assets
10. Write release notes (reference CHANGELOG entry)

## Linux Distribution

```bash
cd app
npm run dist:linux
```

Produces in `app/dist/`:
- `Lightning-X.Y.Z.AppImage` — drag to any Linux machine, `chmod +x`, run
- `lightning_X.Y.Z_amd64.deb` — `sudo dpkg -i` on Debian/Ubuntu
- `lightning-X.Y.Z.tar.xz` — extract and run the binary inside

**Linux runtime requirement**: Users must run with `--no-sandbox` OR have `kernel.unprivileged_userns_clone=1` set. The AppImage should be launched as:
```bash
./Lightning-X.Y.Z.AppImage --no-sandbox
```

## macOS Distribution

```bash
cd app
npm run dist:mac
```

Code signing is disabled. Users will see a Gatekeeper warning. Workaround:
- Right-click the app → Open → Open anyway

Universal build (`arch: universal`) works on both Intel and Apple Silicon.

## Windows Distribution

```bash
cd app
npm run dist:win
```

The NSIS installer handles PATH and shortcut creation. The portable exe needs no installation.

## No Auto-Update

`electron-updater` is not installed. There is no auto-update channel. Adding auto-update requires:
1. `npm install electron-updater`
2. An update server or GitHub Releases with `latest.yml` / `latest-mac.yml` / `latest.yml` (win) metadata
3. Code in `main.js` to check for and apply updates

This is tracked in `docs/TODO.md`.

## Data Persistence

User data (`sessions.json`, settings via `electron-store`) lives in the OS app data directory:
- Linux: `~/.config/lightning/`
- macOS: `~/Library/Application Support/lightning/`
- Windows: `%APPDATA%\lightning\`

Updates do not clear user data. Sessions and settings persist across versions.
