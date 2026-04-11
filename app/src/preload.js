const { contextBridge, ipcRenderer } = require('electron');

// Registered listener cleanup refs — prevents accumulation on multiple calls
const listeners = {
  'dialogue-turn': [],
  'dialogue-chunk': [],
  'session-update': [],
  'backend-status': [],
};

function addListener(channel, callback) {
  const wrapped = (event, data) => callback(data);
  ipcRenderer.on(channel, wrapped);
  listeners[channel].push(wrapped);
}

function removeAllListeners(channel) {
  for (const fn of listeners[channel] || []) {
    ipcRenderer.removeListener(channel, fn);
  }
  listeners[channel] = [];
}

contextBridge.exposeInMainWorld('lightningAPI', {
  // Window controls
  windowMinimize: () => ipcRenderer.invoke('window-minimize'),
  windowMaximize: () => ipcRenderer.invoke('window-maximize'),
  windowClose: () => ipcRenderer.invoke('window-close'),

  // System
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),
  checkBackends: () => ipcRenderer.invoke('check-backends'),
  getOllamaModels: () => ipcRenderer.invoke('get-ollama-models'),
  selectDirectory: () => ipcRenderer.invoke('select-directory'),

  // Dialogue session
  startDialogue: (config) => ipcRenderer.invoke('start-dialogue', config),
  cancelDialogue: () => ipcRenderer.invoke('cancel-dialogue'),

  // Knowledge base
  loadDoc: (filename) => ipcRenderer.invoke('load-doc', filename),
  listDocs: () => ipcRenderer.invoke('list-docs'),

  // Session history
  getSessions: () => ipcRenderer.invoke('get-sessions'),
  getSessionDetail: (id) => ipcRenderer.invoke('get-session-detail', id),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSetting: (key, value) => ipcRenderer.invoke('update-setting', key, value),

  // Real-time event listeners (main → renderer)
  // Each on* call replaces any prior listener for that channel to avoid leaks
  onDialogueTurn: (callback) => {
    removeAllListeners('dialogue-turn');
    addListener('dialogue-turn', callback);
  },
  onDialogueChunk: (callback) => {
    removeAllListeners('dialogue-chunk');
    addListener('dialogue-chunk', callback);
  },
  onSessionUpdate: (callback) => {
    removeAllListeners('session-update');
    addListener('session-update', callback);
  },
  onBackendStatus: (callback) => {
    removeAllListeners('backend-status');
    addListener('backend-status', callback);
  },
});
