// Lightning — Electron Main Process
// Window management, IPC handlers, dialogue orchestration

const { app, BrowserWindow, ipcMain, shell, dialog, Menu } = require('electron');

// Chromium flags — must be set before app is ready
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('disable-setuid-sandbox');
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-transparent-visuals');
  app.commandLine.appendSwitch('disable-gpu-compositing');
}
// Only open remote debugging port in dev mode
if (process.argv.includes('--dev')) {
  app.commandLine.appendSwitch('remote-debugging-port', '58619');
}

const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const Store = require('electron-store').default || require('electron-store');
const { DialogueOrchestrator } = require('./orchestrator');
const { checkBackendAvailability, getOllamaModels } = require('./backends');

const store = new Store();
let mainWindow;
let activeOrchestrator = null;

// Paths
const docsDir = path.join(__dirname, '..', '..', 'docs');
const dataDir = path.join(__dirname, '..', 'data');
const sessionsFile = path.join(dataDir, 'sessions.json');

// Ensure data directory exists
function ensureDataDir() {
  if (!fsSync.existsSync(dataDir)) {
    fsSync.mkdirSync(dataDir, { recursive: true });
  }
  if (!fsSync.existsSync(sessionsFile)) {
    fsSync.writeFileSync(sessionsFile, '[]');
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: true,
    roundedCorners: true,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' } : {}),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      sandbox: false,
      // Disable navigation to external URLs in the renderer
      navigateOnDragDrop: false,
    },
    icon: path.join(__dirname, '..', 'resources', 'icons', 'icon.png'),
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    if (activeOrchestrator) activeOrchestrator.cancel();
    mainWindow = null;
  });

  // Prevent renderer from navigating away from the local file
  mainWindow.webContents.on('will-navigate', (event, url) => {
    event.preventDefault();
  });

  // Prevent new window creation from renderer (popup/open target=_blank)
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    if (details.reason !== 'killed' && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.reload();
    }
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  Menu.setApplicationMenu(null);
}

// ═══════════════════════════════════════
// IPC HANDLERS
// ═══════════════════════════════════════

// --- Window Controls ---
ipcMain.handle('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  }
});

ipcMain.handle('window-close', () => {
  if (mainWindow) mainWindow.close();
});

// --- System ---
ipcMain.handle('open-external', (event, url) => {
  // Security: strict allowlist of protocols, no data: or file: URIs
  if (typeof url === 'string' &&
      (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:'))) {
    shell.openExternal(url);
  }
});

ipcMain.handle('get-app-info', () => ({
  name: 'Lightning',
  version: '1.0.0',
  description: 'Multi-Model Cognitive Architecture',
  tagline: 'LLM-to-LLM Dialogue Engine',
  author: 'Jason Paul Michaels',
  license: 'MIT',
}));

ipcMain.handle('check-backends', async () => {
  const results = await checkBackendAvailability();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('backend-status', results);
  }
  return results;
});

ipcMain.handle('get-ollama-models', async () => {
  try {
    const host = store.get('ollamaHost', 'localhost');
    const port = store.get('ollamaPort', 11434);
    return await getOllamaModels(host, port);
  } catch (_e) {
    return [];
  }
});

ipcMain.handle('select-directory', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Target Directory',
  });
  return result.canceled ? null : result.filePaths[0];
});

// --- Input validation helpers ---
function validateDialogueConfig(config) {
  if (!config || typeof config !== 'object') throw new Error('Invalid config');

  const topic = typeof config.topic === 'string' ? config.topic.trim() : '';
  if (!topic) throw new Error('Topic is required');
  if (topic.length > 10000) throw new Error('Topic too long (max 10000 chars)');

  const refCtx = config.referenceContext;
  if (refCtx !== null && refCtx !== undefined && typeof refCtx !== 'string') {
    throw new Error('Invalid referenceContext');
  }
  if (typeof refCtx === 'string' && refCtx.length > 500000) {
    throw new Error('Reference context too large (max 500KB)');
  }

  const turnCount = parseInt(config.turnCount, 10);
  if (!Number.isInteger(turnCount) || turnCount < 1 || turnCount > 50) {
    throw new Error('turnCount must be 1–50');
  }

  const maxTokens = parseInt(config.maxTokens, 10);
  if (!Number.isInteger(maxTokens) || maxTokens < 256 || maxTokens > 32768) {
    throw new Error('maxTokens must be 256–32768');
  }

  const allowedBackends = new Set(['claude', 'ollama', 'opencode']);

  function validateParticipant(p, name) {
    if (!p || typeof p !== 'object') throw new Error(`Invalid ${name}`);
    if (!allowedBackends.has(p.backend)) throw new Error(`Invalid backend for ${name}: ${p.backend}`);
    const label = typeof p.label === 'string' ? p.label.substring(0, 100) : name;
    const systemPrompt = typeof p.systemPrompt === 'string' ? p.systemPrompt.substring(0, 10000) : '';
    return {
      backend: p.backend,
      model: typeof p.model === 'string' ? p.model.substring(0, 128) : '',
      label,
      systemPrompt,
    };
  }

  return {
    topic,
    referenceContext: refCtx || null,
    turnCount,
    maxTokens,
    participantA: validateParticipant(config.participantA, 'participantA'),
    participantB: validateParticipant(config.participantB, 'participantB'),
  };
}

// --- Dialogue Session ---
ipcMain.handle('start-dialogue', async (event, rawConfig) => {
  // Cancel any existing session
  if (activeOrchestrator) {
    activeOrchestrator.cancel();
    activeOrchestrator = null;
  }

  // Validate and sanitize all user-supplied input
  let config;
  try {
    config = validateDialogueConfig(rawConfig);
  } catch (validationErr) {
    throw new Error(`Config validation failed: ${validationErr.message}`);
  }

  const emitEvent = (type, data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(type, data);
    }
  };

  const orchConfig = {
    topic: config.topic,
    referenceContext: config.referenceContext,
    turnCount: config.turnCount,
    maxTokens: config.maxTokens,
    participantA: {
      backend: config.participantA.backend,
      model: config.participantA.model || 'opus',
      label: config.participantA.label || 'Opus A',
      systemPrompt: config.participantA.systemPrompt || '',
    },
    participantB: {
      backend: config.participantB.backend,
      model: config.participantB.model || 'opus',
      label: config.participantB.label || 'Opus B',
      systemPrompt: config.participantB.systemPrompt || '',
    },
    ollamaHost: store.get('ollamaHost', 'localhost'),
    ollamaPort: store.get('ollamaPort', 11434),
  };

  activeOrchestrator = new DialogueOrchestrator(orchConfig, emitEvent);

  try {
    const result = await activeOrchestrator.run();
    activeOrchestrator = null;
    await saveSession(result);
    return result;
  } catch (err) {
    activeOrchestrator = null;
    throw err;
  }
});

ipcMain.handle('cancel-dialogue', () => {
  if (activeOrchestrator) {
    activeOrchestrator.cancel();
    activeOrchestrator = null;
  }
});

// --- Knowledge Base ---
ipcMain.handle('list-docs', async () => {
  try {
    const files = await fs.readdir(docsDir);
    return files
      .filter(f => f.endsWith('.md'))
      .map(f => ({
        filename: f,
        name: f.replace('.md', '').replace(/-/g, ' '),
      }));
  } catch (_e) {
    return [];
  }
});

ipcMain.handle('load-doc', async (event, filename) => {
  try {
    // Security: strip to basename only, prevent path traversal
    const safeName = path.basename(filename);
    // Only serve .md files from the docs directory
    if (!safeName.endsWith('.md')) {
      return '# Error\n\nOnly markdown documents can be loaded.';
    }
    // Resolve and verify the file is strictly within docsDir
    const filePath = path.resolve(docsDir, safeName);
    if (!filePath.startsWith(path.resolve(docsDir) + path.sep)) {
      return '# Error\n\nAccess denied.';
    }
    const content = await fs.readFile(filePath, 'utf-8');
    return content;
  } catch (_e) {
    return `# Error\n\nCould not load document.`;
  }
});

// --- Session History ---
ipcMain.handle('get-sessions', async () => {
  ensureDataDir();
  try {
    const data = await fs.readFile(sessionsFile, 'utf-8');
    return JSON.parse(data);
  } catch (_e) {
    return [];
  }
});

ipcMain.handle('get-session-detail', async (event, id) => {
  // Validate session ID format to prevent injection
  if (typeof id !== 'string' || !/^session-\d+$/.test(id)) return null;

  ensureDataDir();
  try {
    const sessions = JSON.parse(await fs.readFile(sessionsFile, 'utf-8'));
    return sessions.find(s => s.sessionId === id) || null;
  } catch (_e) {
    return null;
  }
});

async function saveSession(result) {
  ensureDataDir();
  let sessions = [];
  try {
    sessions = JSON.parse(await fs.readFile(sessionsFile, 'utf-8'));
    if (!Array.isArray(sessions)) sessions = [];
  } catch (_e) { /* fresh start */ }

  sessions.unshift({
    sessionId: result.sessionId,
    topic: result.topic,
    participantA: result.participantA,
    participantB: result.participantB,
    turnCount: result.turnCount,
    messageCount: result.messageCount,
    conversation: result.conversation,
    elapsed: result.elapsed,
    timestamp: result.timestamp,
    status: result.status || 'complete',
  });

  // Keep last 50 sessions
  sessions = sessions.slice(0, 50);

  await fs.writeFile(sessionsFile, JSON.stringify(sessions, null, 2), 'utf-8');
}

// --- Settings ---
const ALLOWED_SETTING_KEYS = new Set([
  'claudeModel', 'ollamaHost', 'ollamaPort', 'ollamaModel',
  'opencodeModel', 'defaultTurnCount', 'defaultMaxTokens', 'defaultBackend',
]);

ipcMain.handle('get-settings', () => ({
  claudeModel: store.get('claudeModel', 'opus'),
  ollamaHost: store.get('ollamaHost', 'localhost'),
  ollamaPort: store.get('ollamaPort', 11434),
  ollamaModel: store.get('ollamaModel', 'qwen3:30b'),
  opencodeModel: store.get('opencodeModel', 'zai-coding-plan/glm-5'),
  defaultTurnCount: store.get('defaultTurnCount', 5),
  defaultMaxTokens: store.get('defaultMaxTokens', 4096),
  defaultBackend: store.get('defaultBackend', 'claude'),
}));

ipcMain.handle('update-setting', (event, key, value) => {
  // Security: only allow known setting keys
  if (!ALLOWED_SETTING_KEYS.has(key)) {
    return false;
  }
  store.set(key, value);
  return true;
});

// ═══════════════════════════════════════
// APP LIFECYCLE
// ═══════════════════════════════════════

app.whenReady().then(() => {
  ensureDataDir();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (activeOrchestrator) activeOrchestrator.cancel();
});
