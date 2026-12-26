// npm run textures: paints the recipes in tools/textures/bake.js once, here, and saves them as small images.
// Painting them on every visitor's computer took 24 seconds on some, because their graphics driver has to
// translate each recipe first. Needs Edge or Chrome installed. Nothing here is shipped.
import { createServer } from 'vite'
import sharp from 'sharp'
import { spawn } from 'node:child_process'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
const OUT = 'src/assets/textures', exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(fs.existsSync)
const vite = await createServer({ cacheDir: 'node_modules/.vite-textures', server: { port: 5199 } }); await vite.listen()
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'textures-')), port = 9799, wait = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'http://localhost:5199/tools/textures/index.html'], { stdio: 'ignore' })
let tab; for (let i = 0; i < 80 && !tab; i++) { await wait(200); tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null) }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const open = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); open.get(m.id)?.(m.result) }
const js = (expression) => new Promise((ok) => { open.set(++id, (r) => ok(r.result?.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })) })
let names; while (!(names = await js('window.names'))) await wait(300)
const only = process.argv[2], sizes = only ? JSON.parse(fs.readFileSync(`${OUT}/sizes.json`)) : {}; let bytes = 0 // npm run textures stone: just that one
for (const name of names.filter((n) => !only || n === only)) for (const [i, kind] of ['map', 'normal', 'rough'].entries()) {
  const t = await js(`take('${name}', ${i})`), raw = { raw: { width: t.n, height: t.n, channels: 4 } }; sizes[name] = t.size
  for (const n of new Set([512, t.n].map((v) => Math.min(v, t.n)))) {
    let s = sharp(Buffer.from(t.data, 'base64'), raw).removeAlpha(); if (kind === 'rough') s = s.extractChannel(1); if (n < t.n) s = s.resize(n, n, { kernel: 'cubic' })
    const f = `${OUT}/${name}.${kind}.${n > 512 ? 'l' : 's'}.webp`; await s.webp({ quality: kind === 'normal' ? 88 : 82, smartSubsample: true }).toFile(f); bytes += fs.statSync(f).size
  }
}
fs.writeFileSync(`${OUT}/sizes.json`, JSON.stringify(sizes)); console.log(`${names.length} textures, ${(bytes / 1e6).toFixed(1)} MB`)
ws.send(JSON.stringify({ id: 0, method: 'Browser.close' })); await wait(500); await vite.close(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit(0)
