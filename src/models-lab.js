// Development only: every model from the front, the side and three-quarters on, in the house's lamplight.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { NAMES, prop } from './three/library'
const page = Number(new URLSearchParams(location.search).get('p') ?? 0), per = 12, names = NAMES.slice(page * per, page * per + per)
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), W = 1280, H = 800, cw = W / 4, ch = H / 3
R.setSize(W, H); document.body.append(R.domElement); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.setScissorTest(true)
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture
window.info = {}
for (const [i, n] of names.entries()) {
  const S = new THREE.Scene(); S.background = new THREE.Color('#a4967f'); S.environment = env; S.environmentIntensity = 0.45
  const key = new THREE.DirectionalLight('#ffdcb0', 2.6); key.position.set(-1.2, 2, 1.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); S.add(key)
  const views = [0, Math.PI / 2, -Math.PI / 4], box = new THREE.Box3(), sz = new THREE.Vector3(), g0 = await prop(n); box.setFromObject(g0).getSize(sz)
  let tris = 0; g0.traverse((o) => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 })
  info[n] = { size: sz.toArray().map((v) => Math.round(v * 100)), pieces: [...new Set(g0.children.map((c) => c.name))], tris }
  const w = Math.max(sz.x, sz.z) * 1.15, c = box.getCenter(new THREE.Vector3())
  for (const [k, a] of views.entries()) {
    const q = await prop(n), h = new THREE.Group()
    q.position.sub(c)
    q.position.y += sz.y / 2
    h.add(q)
    h.rotation.y = a
    h.position.x = (k - 1) * w * 1.1
    S.add(h)
  }
  const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#8d7a60' })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; S.add(f)
  const span = Math.max(w * 3.3, sz.y * 1.6), C = new THREE.PerspectiveCamera(20, cw / ch, 0.01, 60), d = span / (2 * Math.tan((20 * Math.PI) / 360) * (cw / ch))
  C.position.set(0, sz.y / 2 + d * 0.34, d)
  C.lookAt(0, sz.y / 2, 0)
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: 20 })
  key.shadow.bias = -0.0005
  key.position.multiplyScalar(span * 1.5)
  const x = (i % 4) * cw, y = Math.floor(i / 4); R.setViewport(x, H - (y + 1) * ch, cw, ch); R.setScissor(x, H - (y + 1) * ch, cw, ch); R.render(S, C)
  const t = document.createElement('b'); t.textContent = `${n} ${info[n].size.join('×')}cm`; t.style.cssText = `left:${x + 8}px;top:${y * ch + 6}px`; document.getElementById('t').append(t)
}
document.title = 'done'
