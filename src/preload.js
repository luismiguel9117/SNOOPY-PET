const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('snoopyAPI', {
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  moveCursor: (x, y) => ipcRenderer.send('move-cursor', { x, y }),
  syncState: (state) => ipcRenderer.send('sync-state', state),
  quitApp: () => ipcRenderer.send('quit-app'),
  hasPassword: () => ipcRenderer.invoke('guard-has-password'),
  setPassword: (pwd) => ipcRenderer.invoke('guard-set-password', pwd),
  verifyPassword: (pwd) => ipcRenderer.invoke('guard-verify-password', pwd),
  setGuardLock: (locked) => ipcRenderer.send('set-guard-lock', Boolean(locked)),
  focusWindow: () => ipcRenderer.send('focus-window'),
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('set-auto-launch', Boolean(enabled)),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  onScreenMetrics: (cb) => ipcRenderer.on('screen-metrics', (_e, data) => cb(data)),
  onCursorUpdate: (cb) => ipcRenderer.on('cursor-update', (_e, data) => cb(data)),
  onTypingBoxUpdate: (cb) => ipcRenderer.on('typing-box-update', (_e, data) => cb(data)),
  onCommand: (cb) => ipcRenderer.on('pet-command', (_e, cmd) => cb(cmd)),
  onUpdateEvent: (cb) => ipcRenderer.on('update-event', (_e, data) => cb(data)),
  onAutoLaunchChanged: (cb) => ipcRenderer.on('auto-launch-changed', (_e, enabled) => cb(enabled))
});
