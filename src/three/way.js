// Leaves on the wind. A few drift by outdoors; when you ask the way, a gust carries a stream of them towards it.
import * as THREE from 'three'
import { time } from './fx'
import { noise } from './geo'
import { wx } from './weather'

const N = 54, IDLE = 12
export function leavesOnTheWind() {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 0.42, 0.16, 0, 0, 0, 0, -0.42, 0.16, 0, 0, 0, 1], 3))
  geo.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4])
  geo.computeVertexNormals()
  const g = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide, emissive: '#5a3c0c', emissiveIntensity: 0.5 }), N), c = new THREE.Color()
  for (let i = 0; i < N; i++) g.setColorAt(i, c.set(['#d9a52e', '#c9822b', '#a8b340', '#e0bd55'][i % 4]))
  g.frustumCulled = false; g.visible = false; g.userData.air = true; g.raycast = () => {}
  const L = Array.from({ length: N }, (_, i) => ({ on: false, p: new THREE.Vector3(), r: i * 1.7, s: 0.016 + (i % 5) * 0.0035 })), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3()
  let line = null, len = 0
  /** pts: from you to where it is, in the world's metres. */
  g.userData.send = (pts) => {
    line = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); len = line.getLength()
    L.forEach((l, i) => {
      l.on = true
      l.way = true
      l.d = -i * 0.085 - Math.random() * 0.3
      l.v = 2.5 + Math.random() * 0.7
      l.a = Math.random() * 6.3
      l.o = 0.05 + Math.random() * 0.2
      l.from = 0.5 + Math.random() * 0.4
    })
  }
  /** Moves them on; out: is the eye outdoors, and may the idle ones drift? True while any are about. */
  g.userData.step = (dt, eye, out, floor) => {
    const w = wx.uWind.value, t = time.value; let live = false
    L.forEach((l, i) => {
      if (l.on && l.way) {
        l.d += l.v * dt * Math.min(1, 0.45 + Math.max(0, l.d) * 0.5); const end = Math.min(len, 9)
        if (l.d >= end) {
          l.on = l.way = false
        } else if (l.d > 0) {
          line.getPointAt(Math.min(1, (l.d + l.from) / Math.max(len, 0.01)), l.p)
          const a = l.a + l.d * 1.9, o = l.o * Math.min(1, 0.3 + l.d)
          l.p.x += Math.cos(a) * o
          l.p.z += Math.sin(a) * o
          l.p.y += Math.sin(a * 0.7) * o * 0.8 + noise(l.d, i) * 0.12
        }
        l.k = l.d <= 0 ? 0 : Math.min(1, l.d * 3, (end - l.d) * 2)
      } else if (out && i < IDLE) {
        if (!l.on) {
          if (Math.random() < dt * 0.25 * w.z) {
            l.on = true
            l.age = 0
            l.p.set(eye.x - w.x * 4 + (Math.random() - 0.5) * 7, floor + 1.6 + Math.random() * 2.2, eye.z - w.y * 4 + (Math.random() - 0.5) * 7)
          }
        }
        else {
          l.age += dt
          const b = 0.35 + w.z * 1.5
          l.p.x += (w.x * b + noise(t * 0.6, i * 3.1) * 0.5) * dt
          l.p.z += (w.y * b + noise(t * 0.5, i * 5.3) * 0.5) * dt
          l.p.y += (-0.32 + noise(t * 0.8, i * 7.7) * 0.45) * dt
          l.k = Math.min(1, l.age * 2, (l.p.y - floor) * 4)
          if (l.k <= 0 || l.age > 12) l.on = false
        }
      } else l.on = false
      if (!l.on || l.k <= 0) return g.setMatrixAt(i, m.makeScale(0, 0, 0))
      live = true; g.setMatrixAt(i, m.compose(l.p, q.setFromEuler(e.set(Math.sin(t * 2.1 + l.r) * 1.2, t * 1.3 + l.r * 4, Math.cos(t * 1.7 + l.r) * 1.1)), v.setScalar(l.s * l.k * (l.way ? 1.5 : 1))))
    })
    if (live || g.visible) g.instanceMatrix.needsUpdate = true
    return (g.visible = live) && L.some((l) => l.on)
  }
  return g
}
