const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');
const {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  globalShortcut,
  Notification,
  shell
} = require('electron');
const CursorController = require('./cursorController');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  autoUpdater = null;
}

const GITHUB_OWNER = 'luismiguel9117';
const GITHUB_REPO = 'SNOOPY-PET';
const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

// Identificador para notificaciones nativas de Windows
if (process.platform === 'win32') {
  app.setAppUserModelId('com.luismiguel9117.snoopypet');
  // En Windows, desactivar aceleración por hardware garantiza que las ventanas
  // transparentes (transparent: true) siempre se compongan visibles en DWM en cualquier GPU.
  app.disableHardwareAcceleration();
}

let mainWindow = null;
let tray = null;
let cursorController = null;
let cursorPollInterval = null;
let typingPollInterval = null;
let updateCheckInterval = null;
let isManualUpdateCheck = false;
let updaterWired = false;

const appState = {
  mischiefEnabled: true,
  mischiefLevel: 'normal',
  doghouseVisible: true,
  soundEnabled: true,
  outfit: 'classic',
  style: 'illustrated',
  size: 'normal',
  paused: false,
  guardLocked: false,
  autoLaunch: false,
  updateStatus: 'idle',
  updateVersion: null
};

function getConfigPath() {
  return path.join(app.getPath('userData'), 'snoopy-config.json');
}

function hashPassword(pwd) {
  return crypto.createHash('sha256').update(`snoopy-guard:${String(pwd)}`).digest('hex');
}

function readStoredPasswordHash() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    const data = JSON.parse(raw);
    return typeof data.passwordHash === 'string' && data.passwordHash.length > 0 ? data.passwordHash : null;
  } catch {
    return null;
  }
}

function writeStoredPasswordHash(hash) {
  try {
    const p = getConfigPath();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify({ passwordHash: hash }, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}

// Evitar múltiples instancias simultáneas
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

function getDisplayMetrics() {
  const display = screen.getPrimaryDisplay();
  const { workArea } = display;
  // Usar workArea (nunca bounds exacto de pantalla completa) para evitar el bug de
  // composición invisible de ventanas transparentes fullscreen en Windows DWM.
  // El borde inferior de workArea coincide exactamente con la parte superior de la barra de tareas.
  return {
    bounds: {
      x: workArea.x,
      y: workArea.y,
      width: workArea.width,
      height: workArea.height
    },
    width: workArea.width,
    height: workArea.height,
    taskbarY: workArea.height - 2
  };
}

function getUnpackedTrayIconPath() {
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  return app.isPackaged ? iconPath.replace('app.asar', 'app.asar.unpacked') : iconPath;
}

function createTrayIcon() {
  const iconPath = getUnpackedTrayIconPath();
  try {
    const img = nativeImage.createFromBuffer(fs.readFileSync(iconPath));
    return img.resize({ width: 32, height: 32 });
  } catch {
    return nativeImage.createFromPath(iconPath);
  }
}

function sendCommand(cmd) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('pet-command', cmd);
  }
}

function sendUpdateEvent(payload) {
  appState.updateStatus = payload.status || 'idle';
  if (payload.version) appState.updateVersion = payload.version;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-event', payload);
  }
  updateTrayMenu();
}

function showWindowsNotification(title, body, onClick) {
  if (!Notification.isSupported()) return;
  try {
    const iconPath = getUnpackedTrayIconPath();
    const n = new Notification({
      title,
      body,
      icon: iconPath,
      silent: false
    });
    if (typeof onClick === 'function') n.on('click', onClick);
    n.show();
  } catch {
    // Ignorar si Windows tiene notificaciones silenciadas
  }
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

function checkGitHubLatestFallback(manual) {
  sendUpdateEvent({ status: 'checking', manual });
  const req = https.get(
    {
      hostname: 'api.github.com',
      path: `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
      headers: { 'User-Agent': 'Snoopy-Desktop-Pet-Updater' },
      timeout: 8000
    },
    (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        if (res.statusCode === 404) {
          sendUpdateEvent({
            status: 'up-to-date',
            version: app.getVersion(),
            manual,
            note: 'Aún no hay versiones publicadas en GitHub Releases.'
          });
          return;
        }
        if (res.statusCode !== 200) {
          sendUpdateEvent({
            status: 'error',
            manual,
            message: `No se pudo comprobar actualizaciones (HTTP ${res.statusCode}).`
          });
          return;
        }
        try {
          const json = JSON.parse(raw);
          const latest = String(json.tag_name || json.name || '').replace(/^v/i, '');
          if (latest && compareSemver(latest, app.getVersion()) > 0) {
            sendUpdateEvent({
              status: 'available',
              version: latest,
              manual,
              canDirectDownload: false,
              releaseUrl: json.html_url || GITHUB_RELEASES_URL
            });
            showWindowsNotification(
              `🐾 ¡Nueva versión de Snoopy (v${latest})!`,
              'Haz clic para ver y descargar la nueva actualización.',
              () => shell.openExternal(json.html_url || GITHUB_RELEASES_URL)
            );
          } else {
            sendUpdateEvent({ status: 'up-to-date', version: app.getVersion(), manual });
          }
        } catch {
          sendUpdateEvent({
            status: 'error',
            manual,
            message: 'Respuesta inválida al revisar actualizaciones.'
          });
        }
      });
    }
  );
  req.on('error', () => {
    sendUpdateEvent({
      status: 'error',
      manual,
      message: 'Sin conexión para comprobar actualizaciones.'
    });
  });
  req.on('timeout', () => {
    req.destroy();
    sendUpdateEvent({
      status: 'error',
      manual,
      message: 'Tiempo de espera agotado al revisar actualizaciones.'
    });
  });
}

function setupAutoUpdater() {
  if (updaterWired || !autoUpdater) return;
  updaterWired = true;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateEvent({ status: 'checking', manual: isManualUpdateCheck });
  });

  autoUpdater.on('update-available', (info) => {
    const ver = info && info.version ? info.version : 'nueva';
    sendUpdateEvent({
      status: 'available',
      version: ver,
      manual: isManualUpdateCheck,
      canDirectDownload: true,
      releaseUrl: GITHUB_RELEASES_URL
    });
    showWindowsNotification(
      `🐾 ¡Nueva versión de Snoopy (v${ver})!`,
      'Snoopy tiene novedades listas. Ábrelo para descargar e instalar la actualización.',
      () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    );
  });

  autoUpdater.on('update-not-available', () => {
    sendUpdateEvent({
      status: 'up-to-date',
      version: app.getVersion(),
      manual: isManualUpdateCheck
    });
  });

  autoUpdater.on('download-progress', (prog) => {
    sendUpdateEvent({
      status: 'downloading',
      version: appState.updateVersion,
      percent: Math.max(0, Math.min(100, Math.round(prog.percent || 0)))
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    const ver = (info && info.version) || appState.updateVersion || 'nueva';
    sendUpdateEvent({
      status: 'downloaded',
      version: ver
    });
    showWindowsNotification(
      `✨ Actualización v${ver} descargada`,
      'Haz clic aquí para reiniciar Snoopy e instalarla ahora.',
      () => autoUpdater.quitAndInstall(false, true)
    );
  });

  autoUpdater.on('error', (err) => {
    sendUpdateEvent({
      status: 'error',
      manual: isManualUpdateCheck,
      message: err && err.message ? err.message : 'No se pudo comprobar actualizaciones.'
    });
  });
}

function checkForUpdatesSafe(manual = false) {
  isManualUpdateCheck = Boolean(manual);
  if (app.isPackaged && autoUpdater) {
    setupAutoUpdater();
    autoUpdater.checkForUpdates().catch((err) => {
      sendUpdateEvent({
        status: 'error',
        manual: isManualUpdateCheck,
        message: err && err.message ? err.message : 'Error al buscar actualizaciones.'
      });
    });
  } else {
    // En desarrollo / modo portable comprobamos directamente el último release en GitHub
    checkGitHubLatestFallback(isManualUpdateCheck);
  }
}

function getAutoLaunchState() {
  try {
    const settings = app.getLoginItemSettings();
    return Boolean(settings && settings.openAtLogin);
  } catch {
    return false;
  }
}

function setAutoLaunchState(enabled) {
  const val = Boolean(enabled);
  try {
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: val });
    }
    appState.autoLaunch = val;
    updateTrayMenu();
    return appState.autoLaunch;
  } catch {
    return appState.autoLaunch;
  }
}

function updateTrayMenu() {
  if (!tray) return;
  if (appState.guardLocked) {
    const lockedMenu = Menu.buildFromTemplate([
      { label: '🛡️ Snoopy está cuidando la casa', enabled: false },
      { label: 'Ingresa tu contraseña en pantalla para desbloquear', enabled: false }
    ]);
    tray.setContextMenu(lockedMenu);
    return;
  }
  const menu = Menu.buildFromTemplate([
    { label: 'Snoopy Desktop Pet', enabled: false },
    { type: 'separator' },
    { label: '✨ Abrir Panel Visual (Ctrl+Shift+S)', click: () => sendCommand('open_panel') },
    { label: '🛡️ Cuidar la casa (Bloquear con contraseña)', click: () => sendCommand('guard_house') },
    { label: '🔑 Cambiar contraseña de bloqueo', click: () => sendCommand('change_password') },
    { type: 'separator' },
    { label: '🖱️ ¡Robar cursor ahora!', click: () => sendCommand('steal_cursor') },
    { label: '📝 Traer nota de máquina de escribir', click: () => sendCommand('bring_note') },
    { label: '📷 Traer foto polaroid', click: () => sendCommand('bring_polaroid') },
    { label: '✈️ Modo Barón Rojo (en la casita)', click: () => sendCommand('aviator') },
    { label: '🎅 Navidad (Traje + Campana)', click: () => sendCommand('christmas') },
    { label: '🥶 ¡Hace frío! (Ponerse chaqueta)', click: () => sendCommand('get_cold') },
    { label: '🍖 Dar de comer (plato rojo)', click: () => sendCommand('feed_snoopy') },
    { label: '📖 Leer un libro', click: () => sendCommand('read_book') },
    { label: '🎧 Escuchar música', click: () => sendCommand('listen_music') },
    { label: '🎵 Happy Dance', click: () => sendCommand('happy_dance') },
    { label: '👀 Pegarse a la pantalla', click: () => sendCommand('screen_peek') },
    { label: '🔍 Modo Lupa (Inspeccionar)', click: () => sendCommand('loupe_inspect') },
    { label: '✏️ Crear nota flotante', click: () => sendCommand('open_custom_note') },
    { label: '💤 Dormir sobre la casita roja', click: () => sendCommand('sleep_doghouse') },
    { label: '🐾 Perseguir ratón juguetón', click: () => sendCommand('chase_cursor') },
    { label: '🐤 Llamar a Woodstock', click: () => sendCommand('summon_woodstock') },
    { label: '🧹 Cerrar todas las notas y fotos', click: () => sendCommand('clear_notes') },
    { type: 'separator' },
    {
      label: 'Modo Travesuras (mover mouse / notas)',
      type: 'checkbox',
      checked: appState.mischiefEnabled,
      click: () => sendCommand('toggle_mischief')
    },
    {
      label: 'Frecuencia de Travesuras',
      submenu: [
        {
          label: 'Suave (relajado)',
          type: 'radio',
          checked: appState.mischiefLevel === 'low',
          click: () => sendCommand('mischief_low')
        },
        {
          label: 'Normal (equilibrado)',
          type: 'radio',
          checked: appState.mischiefLevel === 'normal',
          click: () => sendCommand('mischief_normal')
        },
        {
          label: 'Caótico (estilo Desktop Goose)',
          type: 'radio',
          checked: appState.mischiefLevel === 'chaos',
          click: () => sendCommand('mischief_chaos')
        }
      ]
    },
    {
      label: 'Mostrar Casita Roja',
      type: 'checkbox',
      checked: appState.doghouseVisible,
      click: () => sendCommand('toggle_doghouse')
    },
    {
      label: 'Sonidos suaves',
      type: 'checkbox',
      checked: appState.soundEnabled,
      click: () => sendCommand('toggle_sound')
    },
    {
      label: 'Trajes de Snoopy',
      submenu: [
        {
          label: '🐾 Snoopy Clásico',
          type: 'radio',
          checked: appState.outfit === 'classic',
          click: () => sendCommand('outfit_classic')
        },
        {
          label: '🦖 Traje de Dinosaurio',
          type: 'radio',
          checked: appState.outfit === 'dino',
          click: () => sendCommand('outfit_dino')
        },
        {
          label: '🧥 Chaqueta de Invierno (Animación)',
          type: 'radio',
          checked: appState.outfit === 'puffer',
          click: () => sendCommand('outfit_puffer')
        },
        {
          label: '👮 Snoopy Policía',
          type: 'radio',
          checked: appState.outfit === 'police',
          click: () => sendCommand('outfit_police')
        },
        {
          label: '🕶️ Joe Cool',
          type: 'radio',
          checked: appState.outfit === 'joecool',
          click: () => sendCommand('outfit_joecool')
        },
        {
          label: '🎅 Santa Claus (Animación Navidad)',
          type: 'radio',
          checked: appState.outfit === 'santa',
          click: () => sendCommand('outfit_santa')
        }
      ]
    },
    {
      label: 'Estilo Visual',
      submenu: [
        {
          label: 'Caricatura Ilustrada (Cel-shading)',
          type: 'radio',
          checked: appState.style === 'illustrated',
          click: () => sendCommand('style_illustrated')
        },
        {
          label: 'Vectorial Tira Cómica (Clásico)',
          type: 'radio',
          checked: appState.style === 'vector',
          click: () => sendCommand('style_vector')
        }
      ]
    },
    {
      label: 'Tamaño de Snoopy',
      submenu: [
        {
          label: 'Pequeño',
          type: 'radio',
          checked: appState.size === 'small',
          click: () => {
            appState.size = 'small';
            sendCommand('size_small');
            updateTrayMenu();
          }
        },
        {
          label: 'Normal',
          type: 'radio',
          checked: appState.size === 'normal',
          click: () => {
            appState.size = 'normal';
            sendCommand('size_normal');
            updateTrayMenu();
          }
        },
        {
          label: 'Grande',
          type: 'radio',
          checked: appState.size === 'large',
          click: () => {
            appState.size = 'large';
            sendCommand('size_large');
            updateTrayMenu();
          }
        }
      ]
    },
    { type: 'separator' },
    {
      label: '🚀 Iniciar con Windows',
      type: 'checkbox',
      checked: appState.autoLaunch,
      click: () => {
        const next = setAutoLaunchState(!appState.autoLaunch);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('auto-launch-changed', next);
        }
      }
    },
    {
      label:
        appState.updateStatus === 'downloaded'
          ? `✨ Instalar actualización v${appState.updateVersion}`
          : `🔄 Buscar actualizaciones (v${app.getVersion()})`,
      click: () => {
        if (appState.updateStatus === 'downloaded' && app.isPackaged && autoUpdater) {
          autoUpdater.quitAndInstall(false, true);
        } else {
          checkForUpdatesSafe(true);
        }
      }
    },
    { type: 'separator' },
    {
      label: appState.paused ? '▶ Reanudar a Snoopy' : '⏸ Pausar a Snoopy',
      click: () => sendCommand('toggle_pause')
    },
    { label: 'Atajo calma rápida: Ctrl+Shift+Q', enabled: false },
    { type: 'separator' },
    { label: '✕ Cerrar Snoopy', click: () => app.quit() }
  ]);
  tray.setContextMenu(menu);
}

function createWindow() {
  const metrics = getDisplayMetrics();

  mainWindow = new BrowserWindow({
    x: metrics.bounds.x,
    y: metrics.bounds.y,
    width: metrics.width,
    height: metrics.height,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    fullscreenable: false,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Mantener siempre encima sobre ventanas de escritorio (nivel seguro en Windows)
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.showInactive();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.moveTop();
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.webContents.on('did-finish-load', () => {
    const m = getDisplayMetrics();
    mainWindow.webContents.send('screen-metrics', m);
    // Segunda llamada explícita para anular cualquier SW_HIDE heredado al lanzar desde shell/.bat
    mainWindow.showInactive();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.moveTop();

    if (process.env.SNOOPY_SMOKE_TEST === '1') {
      setTimeout(async () => {
        try {
          const info = await mainWindow.webContents.executeJavaScript(
            'JSON.stringify({ ready: Boolean(window.snoopyEngine), partsLoaded: Boolean(window.snoopyEngine && window.snoopyEngine.renderer && window.snoopyEngine.renderer.partsLoaded), petPos: window.snoopyEngine ? { x: Math.round(window.snoopyEngine.pet.x), y: Math.round(window.snoopyEngine.pet.y), w: window.innerWidth, h: window.innerHeight } : null })'
          );
          console.log('SMOKE_RESULT:', info, 'WIN_VISIBLE:', mainWindow.isVisible(), 'WIN_BOUNDS:', JSON.stringify(mainWindow.getBounds()));
          const cap = await mainWindow.webContents.capturePage();
          const png = cap.toPNG();
          console.log('CAPTURE_BYTES:', png.length, 'CAPTURE_SIZE:', JSON.stringify(cap.getSize()));
          setTimeout(() => app.quit(), 300);
        } catch (err) {
          console.error('SMOKE_RENDERER_ERROR:', err);
          process.exit(1);
        }
      }, 600);
    }
  });

  mainWindow.webContents.on('console-message', (event) => {
    if (event.level >= 2) {
      console.error('RENDERER_CONSOLE_ERROR:', event.message);
    }
  });

  // Actualizar si cambia resolución o barra de tareas
  const syncDisplay = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const m = getDisplayMetrics();
    mainWindow.setBounds(m.bounds);
    mainWindow.webContents.send('screen-metrics', m);
  };
  screen.on('display-metrics-changed', syncDisplay);

  // Polling a 60Hz de la posición global del cursor para mirada, caricias y click-through exacto
  cursorPollInterval = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    const bounds = mainWindow.getBounds();
    mainWindow.webContents.send('cursor-update', {
      x: pt.x - bounds.x,
      y: pt.y - bounds.y
    });
  }, 16);
}

app.whenReady().then(() => {
  appState.autoLaunch = getAutoLaunchState();
  cursorController = new CursorController();
  cursorController.onTypingBox = (phys) => {
    if (!mainWindow || mainWindow.isDestroyed() || appState.guardLocked || appState.paused) return;
    if (!phys || !phys.active) {
      mainWindow.webContents.send('typing-box-update', { active: false });
      return;
    }
    const bounds = mainWindow.getBounds();
    const tl =
      typeof screen.screenToDipPoint === 'function'
        ? screen.screenToDipPoint({ x: phys.left, y: phys.top })
        : { x: phys.left, y: phys.top };
    const br =
      typeof screen.screenToDipPoint === 'function'
        ? screen.screenToDipPoint({ x: phys.right, y: phys.bottom })
        : { x: phys.right, y: phys.bottom };
    mainWindow.webContents.send('typing-box-update', {
      active: true,
      left: tl.x - bounds.x,
      top: tl.y - bounds.y,
      right: br.x - bounds.x,
      bottom: br.y - bounds.y
    });
  };
  createWindow();

  if (process.env.SNOOPY_SMOKE_TEST !== '1') {
    typingPollInterval = setInterval(() => {
      if (!cursorController || appState.guardLocked || appState.paused) return;
      cursorController.queryTypingBox();
    }, 360);
  }

  const trayIcon = createTrayIcon();
  tray = new Tray(trayIcon);
  tray.setToolTip(`Snoopy Desktop Pet v${app.getVersion()} (Clic para abrir menú o cerrar)`);
  updateTrayMenu();
  // Abrir el menú también con clic izquierdo en el icono de "Iconos ocultos"
  tray.on('click', () => {
    tray.popUpContextMenu();
  });

  // Comprobación automática de actualizaciones en instalaciones reales (no en smoke test)
  if (app.isPackaged && process.env.SNOOPY_SMOKE_TEST !== '1') {
    setupAutoUpdater();
    setTimeout(() => checkForUpdatesSafe(false), 12000);
    updateCheckInterval = setInterval(() => checkForUpdatesSafe(false), 4 * 60 * 60 * 1000);
  }

  // Atajo global de emergencia para calmar travesuras al instante
  globalShortcut.register('CommandOrControl+Shift+Q', () => {
    sendCommand('emergency_calm');
  });

  // Atajo global para abrir/cerrar el Panel Visual de Snoopy
  globalShortcut.register('CommandOrControl+Shift+S', () => {
    if (!appState.guardLocked) sendCommand('toggle_panel');
  });

  ipcMain.on('set-ignore-mouse', (_e, ignore) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (appState.guardLocked) {
      mainWindow.setIgnoreMouseEvents(false);
      return;
    }
    if (ignore) {
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
    } else {
      mainWindow.setIgnoreMouseEvents(false);
    }
  });

  ipcMain.handle('guard-has-password', () => {
    return Boolean(readStoredPasswordHash());
  });

  ipcMain.handle('guard-set-password', (_e, pwd) => {
    if (typeof pwd !== 'string' || pwd.trim().length === 0) return false;
    return writeStoredPasswordHash(hashPassword(pwd.trim()));
  });

  ipcMain.handle('guard-verify-password', (_e, pwd) => {
    const stored = readStoredPasswordHash();
    if (!stored) return true;
    return hashPassword(String(pwd || '').trim()) === stored;
  });

  ipcMain.on('focus-window', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.setIgnoreMouseEvents(false);
    mainWindow.show();
    mainWindow.focus();
  });

  ipcMain.on('set-guard-lock', (_e, locked) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    appState.guardLocked = Boolean(locked);
    const display = screen.getPrimaryDisplay();

    if (appState.guardLocked) {
      // Cubrir toda la pantalla (height - 1 evita cualquier optimización fullscreen exclusiva de Windows DWM)
      const lockBounds = {
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height - 1
      };
      mainWindow.setBounds(lockBounds);
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.setIgnoreMouseEvents(false);
      mainWindow.show();
      mainWindow.focus();
      mainWindow.moveTop();
      mainWindow.webContents.send('screen-metrics', {
        bounds: lockBounds,
        width: lockBounds.width,
        height: lockBounds.height,
        taskbarY: display.workArea.height - 2
      });
    } else {
      // Volver al área útil y modo click-through normal
      const m = getDisplayMetrics();
      mainWindow.setBounds(m.bounds);
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
      mainWindow.webContents.send('screen-metrics', m);
    }
    updateTrayMenu();
  });

  ipcMain.on('move-cursor', (_e, { x, y }) => {
    if (!mainWindow || mainWindow.isDestroyed() || !cursorController) return;
    const bounds = mainWindow.getBounds();
    const dipPoint = {
      x: Math.round(bounds.x + x),
      y: Math.round(bounds.y + y)
    };
    const physPoint =
      typeof screen.dipToScreenPoint === 'function'
        ? screen.dipToScreenPoint(dipPoint)
        : dipPoint;
    cursorController.moveToPhysical(physPoint.x, physPoint.y);
  });

  ipcMain.on('sync-state', (_e, partial) => {
    Object.assign(appState, partial);
    updateTrayMenu();
  });

  ipcMain.handle('get-app-info', () => ({
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    autoLaunch: appState.autoLaunch,
    releasesUrl: GITHUB_RELEASES_URL
  }));

  ipcMain.handle('set-auto-launch', (_e, enabled) => {
    return setAutoLaunchState(enabled);
  });

  ipcMain.handle('check-for-updates', () => {
    checkForUpdatesSafe(true);
    return true;
  });

  ipcMain.handle('download-update', () => {
    if (app.isPackaged && autoUpdater) {
      autoUpdater.downloadUpdate().catch((err) => {
        sendUpdateEvent({
          status: 'error',
          manual: true,
          message: err && err.message ? err.message : 'No se pudo descargar la actualización.'
        });
      });
      return true;
    }
    shell.openExternal(GITHUB_RELEASES_URL);
    return false;
  });

  ipcMain.handle('install-update', () => {
    if (app.isPackaged && autoUpdater) {
      autoUpdater.quitAndInstall(false, true);
      return true;
    }
    return false;
  });

  ipcMain.handle('open-external', (_e, url) => {
    if (typeof url === 'string' && url.startsWith('https://github.com/')) {
      shell.openExternal(url);
    }
  });

  ipcMain.on('quit-app', () => {
    app.quit();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (cursorPollInterval) clearInterval(cursorPollInterval);
  if (typingPollInterval) clearInterval(typingPollInterval);
  if (updateCheckInterval) clearInterval(updateCheckInterval);
  if (cursorController) cursorController.destroy();
});

app.on('window-all-closed', () => {
  app.quit();
});
