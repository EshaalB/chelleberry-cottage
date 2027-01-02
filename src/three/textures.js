// The house's own surfaces: oak, plaster, brick, linen and the rest. They were painted from the recipes in
// tools/textures (npm run textures) and arrive as small images, because painting them here froze slow computers.
import * as THREE from 'three'
import SIZES from '../assets/textures/sizes.json'

const URLS = import.meta.glob('../assets/textures/*.map.*.webp', { eager: true, query: '?url', import: 'default' })
// scanned surfaces from Poly Haven (CC0), tried in the living room: metres one picture covers
const SCANS = import.meta.glob('../assets/scans/*.webp', { eager: true, query: '?url', import: 'default' })
const SCANNED = { planks: [1, ['map', 'normal', 'rough']], fabric: [0.4, ['normal']], wool: [0.27, ['normal']] }
/** The average colour of a picture, in light rather than in ink, so a new one can be tinted to match the old. */
function mean(img) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, m = [0, 0, 0]
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += (d[i + k] / 255) ** 2.2 / 256
  return m
}
/** The scan's own grain and seams, in the colour of the painted surface it stands in for, so every recoloured copy still comes out as chosen. */
function tinted(img, to) {
  const from = mean(img), c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const p = g.getImageData(0, 0, c.width, c.height), d = p.data
  const lut = to.map((v, k) => Uint8Array.from({ length: 256 }, (_, i) => 255 * Math.min(1, v * (Math.max(0.001, (i / 255) ** 2.2) / Math.max(0.01, from[k])) ** 1.35) ** (1 / 2.2))) // a little more contrast, so the seams and knots read
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = lut[k][d[i + k]]
  g.putImageData(p, 0, 0); return c
}
/** The knots from the painted boards, and a touch more colour, laid over the scan. Long lines are left out: they would cross the scan's own seams. */
function knotted(painted, scan, [sx, sy]) {
  const W = painted.width, H = painted.height, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })] }
  // the spots are found on a quarter-size copy: sixteen times less work, and stretching it back softens them
  const w = W >> 2, h = H >> 2, n = w * h, [, sg] = canvas(w, h); sg.drawImage(painted, 0, 0, w, h); const p = sg.getImageData(0, 0, w, h)
  const lum = new Float32Array(n), dark = new Float32Array(n)
  for (let i = 0; i < n; i++) lum[i] = p.data[i * 4] * 0.3 + p.data[i * 4 + 1] * 0.6 + p.data[i * 4 + 2] * 0.1
  // one direction then the other, round and round the edges, as the picture repeats
  const pass = (from, r, join, end = (v) => v) => { const mid = new Float32Array(n), to = new Float32Array(n)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = from[y * w + x]; for (let j = 1; j <= r; j++) v = join(v, join(from[y * w + ((x - j + w) % w)], from[y * w + ((x + j) % w)])); mid[y * w + x] = end(v, r) }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = mid[y * w + x]; for (let j = 1; j <= r; j++) v = join(v, join(mid[((y - j + h) % h) * w + x], mid[((y + j) % h) * w + x])); to[y * w + x] = end(v, r) }
    return to }
  const R = Math.round(w / 32), avg = pass(lum, R, (a, b) => a + b, (v, r) => v / (2 * r + 1))
  for (let i = 0; i < n; i++) dark[i] = Math.max(0, 1 - lum[i] / Math.max(1, avg[i]) - 0.08)
  const spot = pass(pass(dark, 1, Math.min), 1, Math.max) // shrunk and grown again, so that only round spots survive
  for (let i = 0; i < n; i++) { const t = Math.min(1, spot[i] * 7); p.data[i * 4] = 255 - 120 * t; p.data[i * 4 + 1] = 255 - 150 * t; p.data[i * 4 + 2] = 255 - 176 * t; p.data[i * 4 + 3] = 255 }
  sg.putImageData(p, 0, 0)
  const [c, g] = canvas(W, H), [tile, tg] = canvas(Math.round(W / sx), Math.round(H / sy)); tg.filter = 'saturate(1.14)'; tg.drawImage(scan, 0, 0, tile.width, tile.height)
  g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H)
  g.globalCompositeOperation = 'multiply'; g.drawImage(sg.canvas, 0, 0, W, H)
  return c
}
const url = (name, big) => URLS[`../assets/textures/${name}.map.${big ? 'l' : 's'}.webp`] ?? URLS[`../assets/textures/${name}.map.s.webp`]

/** Fetches every surface at the size this device can use. Returns { name: { map, size } }. */
export async function surfaces(renderer, tier, tell = () => {}) {
  const aniso = Math.min(tier ? 16 : 4, renderer.capabilities.getMaxAnisotropy()), out = {}
  const one = async (name) => {
    const img = new Image(); img.src = url(name, tier > 0)
    await img.decode() // off the main thread, so nothing stutters when it is first used
    const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const all = Object.entries(SIZES); let got = 0
  await Promise.all(all.map(async ([name, size]) => { out[name] = { map: await one(name), size }; tell(++got, all.length) }))
  if (tier) {
    for (const t of Object.values(out)) t.mean = mean(t.map.image)
    await Promise.all(Object.entries(SCANNED).map(async ([name, [m, kinds]]) => {
      const s = (out['scan-' + name] = { size: [m, m] })
      await Promise.all(kinds.map(async (kind) => {
        const img = new Image(); img.src = SCANS[`../assets/scans/${name}.${kind}.webp`]; await img.decode()
        const t = new THREE.Texture(kind === 'map' ? knotted(out.pine.map.image, tinted(img, out.pine.mean), out.pine.size) : img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true
        if (kind === 'map') { t.colorSpace = THREE.SRGBColorSpace; s.mapSize = out.pine.size } // as wide as the painted picture, so its knots stay their own size
        s[kind] = t
      }))
      s.map ??= s.normal
    }))
  }
  let n = 0; for (const t of Object.values(out)) { renderer.initTexture(t.map); if (++n % 4 === 0) await new Promise((ok) => setTimeout(ok)) }
  return out
}
