const { app, BrowserWindow, ipcMain, Menu, protocol, session, dialog, screen } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const title = 'Ben 10 — Savage Pursuit HD 5.4 Experimental'
const entry = 'game://local/index.html'

app.setPath('userData', path.join(app.getPath('appData'), 'Ben10-SavagePursuit-Remaster'))
app.setAppUserModelId('Ben10.SavagePursuit.Remaster')
app.commandLine.appendSwitch('lang', 'en-US')
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.enableSandbox()
protocol.registerSchemesAsPrivileged([{
  scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true }
}])

// Read only known assets from the packaged game. No web server is needed.
const contentTypes = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  svg: 'image/svg+xml', ico: 'image/x-icon', webp: 'image/webp', wav: 'audio/wav', mp3: 'audio/mpeg',
  ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac', woff: 'font/woff', woff2: 'font/woff2',
  ttf: 'font/ttf', otf: 'font/otf', webm: 'video/webm', mp4: 'video/mp4'
}
const contentPolicy = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "media-src 'self' data: blob:", "font-src 'self' data:",
  "connect-src 'self' blob: data:", "frame-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'"
].join('; ')
const files = new Map()
function collect(folder, root = '/') {
  for (const file of fs.readdirSync(folder, { withFileTypes: true })) {
    const src = path.join(folder, file.name)
    if (file.isDirectory()) collect(src, root + file.name + '/')
    if (file.isFile()) files.set(root + file.name, src)
  }
}
async function serve(req) {
  try {
    const url = new URL(req.url)
    const file = files.get(decodeURIComponent(url.pathname))
    if (url.host !== 'local' || !file || !['GET','HEAD'].includes(req.method)) {
      return new Response(null, { status: 404 })
    }
    const data = await fs.promises.readFile(file)
    const ext = path.extname(file).substring(1).toLowerCase()
    const headers = {
      'Content-Type': contentTypes[ext] || 'application/octet-stream',
      'Content-Security-Policy': contentPolicy,
      'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Content-Length': String(data.length)
    }
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '')
    if (range) {
      const from = range[1] ? Number(range[1]) : Math.max(0, data.length - Number(range[2]))
      const to = range[1] && range[2] ? Math.min(data.length - 1, Number(range[2])) : data.length - 1
      if (from > to) return new Response(null, { status: 416, headers: {'Content-Range': 'bytes */' + data.length} })
      headers['Content-Range'] = 'bytes ' + from + '-' + to + '/' + data.length
      headers['Content-Length'] = String(to - from + 1)
      return new Response(req.method === 'HEAD' ? null : data.subarray(from, to + 1), { status: 206, headers })
    }
    return new Response(req.method === 'HEAD' ? null : data, { headers })
  } catch {
    return new Response(null, { status: 400 })
  }
}
let win
const toggle = () => {
  const state = !win.isFullScreen()
  win.setFullScreen(state)
  return state
}

async function start() {
  Menu.setApplicationMenu(null)
  collect(path.join(__dirname, 'game'))
  protocol.handle('game', serve)
  const ses = session.defaultSession
  ses.setPermissionRequestHandler((_wc, _permission, reply) => reply(false))
  ses.setPermissionCheckHandler(() => false)
  ses.on('will-download', event => event.preventDefault())
  ses.webRequest.onBeforeRequest((details, callback) => {
    callback({cancel: !/^(game:\/\/local\/|blob:|data:)/.test(details.url)})
  })
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  const size = Math.floor(Math.min(1600, width * .9, (height - 48) * .9 * 16 / 9))
  win = new BrowserWindow({
    title, width: size, height: Math.floor(size * 9 / 16), minWidth: 640, minHeight: 360,
    backgroundColor: '#080f0d', useContentSize: true, center: true, show: false,
    webPreferences: {
      nodeIntegration: false, sandbox: true, contextIsolation: true, webSecurity: true,
      preload: path.join(__dirname, 'preload.cjs'), spellcheck: false, devTools: false
    }
  })
  const wc = win.webContents
  wc.setWindowOpenHandler(() => ({ action: 'deny' }))
  wc.on('will-navigate', e => e.preventDefault())
  wc.on('will-attach-webview', e => e.preventDefault())
  wc.on('before-input-event', (event, input) => {
    if (input.key === 'F11') {
      event.preventDefault()
      if (input.type === 'keyDown' && !input.isAutoRepeat) toggle()
    }
  })
  ipcMain.handle('window-fullscreen', ev => ev.senderFrame === wc.mainFrame && toggle())
  ipcMain.handle('window-state', ev => ev.senderFrame === wc.mainFrame && win.isFullScreen())
  ipcMain.on('window-close', ev => { if (ev.senderFrame === wc.mainFrame) win.close() })
  win.once('ready-to-show', () => win.show())
  await win.loadURL(entry)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(start).catch(error => {
    dialog.showErrorBox(title, 'The game could not start.\n' + error.message)
    app.exit(1)
  })
}
