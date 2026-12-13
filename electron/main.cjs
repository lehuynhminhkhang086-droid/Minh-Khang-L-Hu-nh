const { app, BrowserWindow, globalShortcut, ipcMain, shell } = require('electron');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const FIXED_PORT = 43120;
const DIST_DIR = path.join(__dirname, 'dist');
const ICON_PATH = path.join(__dirname, 'icon.png');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

let mainWindow = null;
let localServer = null;

function getConfigPath() {
  return path.join(app.getPath('userData'), 'desktop-config.json');
}

function readServerUrl() {
  if (process.env.LUMENSTUDY_SERVER_URL) {
    return process.env.LUMENSTUDY_SERVER_URL.trim().replace(/\/+$/, '');
  }
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf-8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.serverUrl === 'string' && parsed.serverUrl.trim()) {
      return parsed.serverUrl.trim().replace(/\/+$/, '');
    }
  } catch {
    // Use default local Docker port
  }
  return 'http://localhost:3000';
}

function writeServerUrl(nextUrl) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(
      getConfigPath(),
      JSON.stringify({ serverUrl: nextUrl.trim().replace(/\/+$/, '') }, null, 2),
      'utf-8'
    );
  } catch {
    // Ignore write failure
  }
}

function proxyApiRequest(req, res) {
  const baseUrl = readServerUrl();
  let targetUrl;
  try {
    targetUrl = new URL(req.url || '/', baseUrl);
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid server URL' }));
    return;
  }

  const client = targetUrl.protocol === 'https:' ? https : http;
  const proxyReq = client.request(
    targetUrl,
    {
      method: req.method,
      headers: {
        ...req.headers,
        host: targetUrl.host,
      },
      timeout: 15000,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          error: 'Chưa kết nối được Docker server. Đang chạy chế độ ngoại tuyến tại máy.',
        })
      );
    }
  });

  req.pipe(proxyReq);
}

function serveStaticFile(filePath, req, res) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const total = stats.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10) || 0;
      const end = parts[1] ? Math.min(parseInt(parts[1], 10), total - 1) : total - 1;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': total,
      'Accept-Ranges': 'bytes',
      'Content-Type': contentType,
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function startLocalStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];

      if (urlPath.startsWith('/api/')) {
        proxyApiRequest(req, res);
        return;
      }

      const safeRelative = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
      let candidate = path.join(DIST_DIR, safeRelative === path.sep ? 'index.html' : safeRelative);

      if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
        candidate = path.join(DIST_DIR, 'index.html');
      }

      serveStaticFile(candidate, req, res);
    });

    server.on('error', () => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        resolve({ server, port: typeof addr === 'object' && addr ? addr.port : FIXED_PORT });
      });
    });

    server.listen(FIXED_PORT, '127.0.0.1', () => {
      resolve({ server, port: FIXED_PORT });
    });
  });
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'LumenStudy',
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    backgroundColor: '#F6F2EA',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}/`);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    const started = await startLocalStaticServer();
    localServer = started.server;
    createWindow(started.port);

    globalShortcut.register('F11', () => {
      if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    });

    globalShortcut.register('CommandOrControl+Shift+L', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });

    ipcMain.handle('lumen:get-server-url', () => readServerUrl());
    ipcMain.handle('lumen:set-server-url', (_event, nextUrl) => {
      if (typeof nextUrl === 'string' && nextUrl.trim()) {
        writeServerUrl(nextUrl);
      }
      return readServerUrl();
    });
    ipcMain.handle('lumen:toggle-fullscreen', () => {
      if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
        return mainWindow.isFullScreen();
      }
      return false;
    });
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (localServer) {
      localServer.close();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
