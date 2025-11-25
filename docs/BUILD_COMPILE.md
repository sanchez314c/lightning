# BUILD_COMPILE.md — Lightning Build System

## Build Tool

`electron-builder` v26. Config lives in `app/package.json` under the `"build"` key.

## Quick Reference

```bash
cd app
npm run dist:linux     # AppImage + deb + tar.xz (x64)
npm run dist:mac       # DMG + ZIP (x64, arm64, universal)
npm run dist:win       # NSIS installer + portable (x64)
npm run dist:all       # all platforms
```

Output: `app/dist/`

## What Gets Bundled

```json
"files": [
  "src/**/*",
  "resources/**/*",
  "package.json"
]
```

`app/data/sessions.json` is NOT bundled — it's created at runtime. Production builds start with no session history.

## Compression

`"compression": "maximum"` — produces the smallest possible output files. This increases build time but is appropriate for distribution.

## Linux Targets

| Target | Format | Architecture |
|--------|--------|-------------|
| AppImage | Self-contained executable | x64 |
| deb | Debian/Ubuntu package | x64 |
| tar.xz | Compressed archive | x64 |

AppID: `com.lightning.app`
Category: `Utility`
Icon: `resources/icons/` (directory of icon sizes)

## macOS Targets

| Target | Format | Architectures |
|--------|--------|--------------|
| dmg | macOS disk image | x64, arm64, universal |
| zip | Compressed archive | x64, arm64, universal |

Code signing is **disabled** (`"sign": false, "identity": null`). Distributing on macOS without signing requires users to right-click → Open to bypass Gatekeeper.
Icon: `resources/icons/icon.icns`
Category: `public.app-category.developer-tools`

## Windows Targets

| Target | Format | Architecture |
|--------|--------|-------------|
| nsis | Installer | x64 |
| portable | Standalone exe | x64 |

Icon: `resources/icons/icon.ico`

## Resources Directory

`app/resources/icons/` — must contain:
- `icon.png` (Linux, any size, recommended 512x512)
- `icon.icns` (macOS)
- `icon.ico` (Windows)

If icons are missing, the build still works but the packaged app has no custom icon.

## Running Without Building

For development, there is no build step. Run directly:

```bash
cd app
./run-source-linux.sh       # Linux
npm start                   # any platform
```

The app runs from source files in `app/src/`. No compilation, no transpilation, no bundling needed for development.

## Build Requirements

Cross-platform builds require platform-specific tooling:
- Linux builds: can be built on Linux
- macOS builds: requires macOS (or a macOS CI runner)
- Windows builds: can be built on Windows or via Wine on Linux (not recommended)

For a full multi-platform release, use a CI system (GitHub Actions, etc.) with platform-specific runners.

## electron-store Note

`electron-store` v11 has dual CJS/ESM support. The import in `main.js` uses a compatibility shim:
```js
const Store = require('electron-store').default || require('electron-store');
```
This is required and must be preserved in any refactor.
