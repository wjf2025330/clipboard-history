import express from 'express'
import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(express.json({ limit: '50mb' }))

// ----- data path -----
const dataDir = path.join(process.env.APPDATA || path.join(process.env.USERPROFILE || '.', 'AppData', 'Roaming'), 'clipboard-history')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

const clipsPath = path.join(dataDir, 'clips.json')
const settingsPath = path.join(dataDir, 'settings.json')
const tmpDir = path.join(dataDir, 'temp')
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })

// ----- JSON file storage -----
function readClips() {
  try { if (fs.existsSync(clipsPath)) return JSON.parse(fs.readFileSync(clipsPath, 'utf-8')) } catch {}
  return []
}
function writeClips(clips) { fs.writeFileSync(clipsPath, JSON.stringify(clips), 'utf-8') }
function readSettings() {
  try { if (fs.existsSync(settingsPath)) return JSON.parse(fs.readFileSync(settingsPath, 'utf-8')) } catch {}
  return { retention_days: '3' }
}
function writeSettings(s) { fs.writeFileSync(settingsPath, JSON.stringify(s), 'utf-8') }

// ----- expire cleanup -----
function cleanExpired() {
  const clips = readClips()
  const settings = readSettings()
  const days = parseInt(settings.retention_days, 10)
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  const filtered = clips.filter(c => c.pinned || c.created_at > cutoff)
  if (filtered.length !== clips.length) writeClips(filtered)
}

// ----- powershell helpers -----
function psRun(script, timeout = 3000) {
  try {
    return execSync(`powershell -NoProfile -Command "${script}"`, {
      timeout, encoding: 'utf-8', windowsHide: true
    }).trim()
  } catch { return '' }
}

// ----- clipboard read -----
function getClipboardText() {
  return psRun(
    '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; ' +
    'Add-Type -AssemblyName System.Windows.Forms; ' +
    '[System.Windows.Forms.Clipboard]::GetText()',
    2000
  )
}

function getClipboardImageHash() {
  return psRun(
    'Add-Type -AssemblyName System.Windows.Forms; ' +
    '$img = [System.Windows.Forms.Clipboard]::GetImage(); ' +
    'if ($img -ne $null) { ' +
    '  $ms = New-Object System.IO.MemoryStream; ' +
    '  $img.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); ' +
    '  $sha = [System.Security.Cryptography.SHA256]::Create(); ' +
    '  $hash = [System.BitConverter]::ToString($sha.ComputeHash($ms.ToArray())); ' +
    '  Write-Output $hash ' +
    '}',
    3000
  )
}

function getClipboardImageBase64() {
  return psRun(
    'Add-Type -AssemblyName System.Windows.Forms; ' +
    'Add-Type -AssemblyName System.Drawing; ' +
    '$img = [System.Windows.Forms.Clipboard]::GetImage(); ' +
    'if ($img -ne $null) { ' +
    '  $ms = New-Object System.IO.MemoryStream; ' +
    '  $img.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); ' +
    '  $bytes = $ms.ToArray(); ' +
    '  [Convert]::ToBase64String($bytes) ' +
    '}',
    3000
  )
}

// ----- clipboard write -----
function writeToClipboard(item) {
  try {
    if (item.type === 'text') {
      // Write text to temp file to avoid escaping issues
      const tmpFile = path.join(tmpDir, '_clip_text.txt')
      fs.writeFileSync(tmpFile, item.content, 'utf-8')
      psRun(
        '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; ' +
        '$text = Get-Content -Path \\"' + tmpFile.replace(/\\/g, '\\\\') + '\\" -Encoding UTF8 -Raw; ' +
        'Add-Type -AssemblyName System.Windows.Forms; ' +
        '[System.Windows.Forms.Clipboard]::SetText($text)',
        3000
      )
      try { fs.unlinkSync(tmpFile) } catch {}
    } else {
      const b64 = item.content.includes(',') ? item.content.split(',')[1] : item.content
      const tmpFile = path.join(tmpDir, '_clip_img.png')
      fs.writeFileSync(tmpFile, Buffer.from(b64, 'base64'))
      psRun(
        'Add-Type -AssemblyName System.Windows.Forms; ' +
        'Add-Type -AssemblyName System.Drawing; ' +
        '$img = [System.Drawing.Image]::FromFile(\\"' + tmpFile.replace(/\\/g, '\\\\') + '\\"); ' +
        '[System.Windows.Forms.Clipboard]::SetImage($img); ' +
        '$img.Dispose()',
        3000
      )
      setTimeout(() => { try { fs.unlinkSync(tmpFile) } catch {} }, 5000)
    }
  } catch (e) { console.error('Write clipboard failed:', e.message) }
}

// ----- clipboard polling -----
let lastText = ''
let lastImageHash = ''

function pollClipboard() {
  const text = getClipboardText()
  if (text && text !== lastText) {
    lastText = text
    lastImageHash = ''
    addClip('text', text)
    return
  }
  const hash = getClipboardImageHash()
  if (hash && hash !== lastImageHash) {
    lastImageHash = hash
    lastText = ''
    const b64 = getClipboardImageBase64()
    if (b64) addClip('image', 'data:image/png;base64,' + b64)
  }
}

function addClip(type, content) {
  const clips = readClips()
  if (clips.length > 0 && clips[0].type === type && clips[0].content === content) return
  clips.unshift({
    id: Date.now(),
    type,
    content,
    pinned: false,
    created_at: Date.now()
  })
  if (clips.length > 500) clips.length = 500
  writeClips(clips)
}

// ----- API routes -----
app.get('/api/clips', (req, res) => {
  let clips = readClips()
  const q = (req.query.q || '').toLowerCase()
  if (q) clips = clips.filter(c => c.type === 'text' && c.content.toLowerCase().includes(q))
  res.json(clips)
})

app.post('/api/clips/:id/copy', (req, res) => {
  const clips = readClips()
  const item = clips.find(c => c.id === parseInt(req.params.id))
  if (!item) return res.status(404).json({ error: 'not found' })
  writeToClipboard(item)
  res.json({ ok: true })
})

app.patch('/api/clips/:id/pin', (req, res) => {
  const clips = readClips()
  const item = clips.find(c => c.id === parseInt(req.params.id))
  if (!item) return res.status(404).json({ error: 'not found' })
  item.pinned = !item.pinned
  writeClips(clips)
  res.json({ ok: true, pinned: item.pinned })
})

app.delete('/api/clips/:id', (req, res) => {
  let clips = readClips()
  clips = clips.filter(c => c.id !== parseInt(req.params.id))
  writeClips(clips)
  res.json({ ok: true })
})

app.get('/api/settings', (_req, res) => res.json(readSettings()))

app.put('/api/settings', (req, res) => {
  writeSettings(req.body)
  cleanExpired()
  res.json({ ok: true })
})

// ----- static files (production) -----
const distPath = path.join(__dirname, '..', 'dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(distPath, 'index.html')))
}

// ----- start -----
const PORT = 21777
app.listen(PORT, () => {
  console.log('Server running: http://localhost:' + PORT)
  cleanExpired()
  setInterval(pollClipboard, 500)
  setInterval(cleanExpired, 30 * 60 * 1000)
})
