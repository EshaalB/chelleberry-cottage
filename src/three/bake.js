// Light worked out once and kept: how open each spot of a room is, and how well it sees the windows.
// Baked in the browser from what is solid in the room, a few milliseconds at a time.
import * as THREE from 'three'

const STEP = 0.22, TALL = 3.6, REACH = 2.4
const RAYS = Array.from({ length: 26 }, (_, i) => { const y = 1 - (2 * i + 1) / 26, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })

/** space: the room's solid columns. size: its floor. ports: its windows. All in the room's own metres. */
export async function bakeRoom(space, size, ports, rest) {
  const [x0, z0, x1, z1] = size, nx = Math.ceil((x1 - x0) / STEP), ny = Math.ceil(TALL / STEP), nz = Math.ceil((z1 - z0) / STEP), data = new Uint8Array(nx * ny * nz * 2)
  const solid = (x, y, z) => { if (y < 0) return true; const a = space.at(x, z); if (!a) return true; for (let i = 0; i < a.length; i += 2) if (y >= a[i] - 0.02 && y <= a[i + 1] + 0.02) return true; return false }
  let t = performance.now()
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let h = 0; h < nx; h++, i += 2) {
    const x = x0 + ((h + 0.5) / nx) * (x1 - x0), y = ((j + 0.5) / ny) * TALL, z = z0 + ((k + 0.5) / nz) * (z1 - z0)
    let shut = 0
    for (const [dx, dy, dz] of RAYS) for (let d = 0.14; d < REACH; d += 0.13) if (solid(x + dx * d, y + dy * d, z + dz * d)) { shut += 1 - (d / REACH) * 0.6; break }
    let seen = 0
    for (const [px, py, pz] of ports) {
      const dx = px - x, dy = py - y, dz = pz - z, l = Math.hypot(dx, dy, dz) || 1
      let d = 0.14; while (d < l - 0.35 && !solid(x + (dx / l) * d, y + (dy / l) * d, z + (dz / l) * d)) d += 0.13
      if (d >= l - 0.35) seen += 1 / (1 + l * l * 0.12)
    }
    data[i] = 255 * (1 - shut / RAYS.length); data[i + 1] = 255 * Math.min(1, seen)
    if (performance.now() - t > 5) { await rest(); t = performance.now() }
  }
  // a small room has walls close by everywhere: lift it until its airier spots match the living room's, so only its corners are darker than its middle
  const open = []; for (let i = 0; i < data.length; i += 2) if (data[i] > 12) open.push(data[i]); open.sort((a, b) => a - b)
  const lift = Math.min(1.7, Math.max(1, (0.68 * 255) / (open[Math.floor(open.length * 0.75)] || 255))); for (let i = 0; i < data.length; i += 2) data[i] = Math.min(255, data[i] * lift)
  const map = new THREE.Data3DTexture(data, nx, ny, nz); map.format = THREE.RGFormat; map.minFilter = map.magFilter = THREE.LinearFilter; map.unpackAlignment = 1; map.needsUpdate = true
  return { map, min: new THREE.Vector3(x0, 0, z0), inv: new THREE.Vector3(1 / (x1 - x0), 1 / TALL, 1 / (z1 - z0)) }
}
