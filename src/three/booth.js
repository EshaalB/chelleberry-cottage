import * as THREE from 'three'
import { V, Kit } from './geo'
import { bed, bedFrame } from './set'
import { sofa } from './living'
import { bird } from './birds'
import { build as pet } from './petbody'
import { dyed } from './materials'
import { garment, kit } from './fittings'
import { CLOTHES } from './clothes'
import { isBird, SCALE } from '../content/petlook'

/* ---- the picture booth: whatever you can choose, photographed by the game itself. Taken once, one after the other, a little at a time ---- */
const N = 192, kept = new Map(); let line = Promise.resolve(), booth = null
const curve = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
function shoot(w, m, { from = [0.55, 0.62, 1], near = 2.7, box = null }) {
  if (!booth) { const s = new THREE.Scene(), lamp = new THREE.DirectionalLight('#fff3dc', 3), c = Object.assign(document.createElement('canvas'), { width: N, height: N }); lamp.position.set(-2, 4, 3); s.add(lamp, new THREE.HemisphereLight('#fff', '#cbb596', 2.2)); booth = { s, cam: new THREE.PerspectiveCamera(22, 1, 0.05, 40), rt: new THREE.WebGLRenderTarget(N, N, { samples: 4 }), px: new Uint8Array(N * N * 4), c, g: c.getContext('2d') } }
  const { s, cam, rt, px, c, g } = booth, r = w.r, b = new THREE.Box3(), mid = V(0, 0, 0), size = V(0, 0, 0); s.add(m); m.updateWorldMatrix(true, true); if (box) b.set(V(...box[0]), V(...box[1])); else b.setFromObject(m); b.getCenter(mid); b.getSize(size)
  cam.position.copy(mid).add(V(...from).normalize().multiplyScalar(size.length() * near)); cam.lookAt(mid)
  const was = [r.getRenderTarget(), r.getClearAlpha(), r.shadowMap.needsUpdate, r.toneMapping]; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.setClearAlpha(0); r.clear(); w.alone(() => r.render(s, cam)); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setClearAlpha(was[1]); r.toneMapping = was[3]; r.setRenderTarget(was[0]); r.shadowMap.needsUpdate = was[2]; m.removeFromParent()
  const im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, j = ((N - 1 - y) * N + x) * 4; for (let k = 0; k < 3; k++) im.data[j + k] = curve(px[i + k] / 255); im.data[j + 3] = px[i + 3] }
  g.putImageData(im, 0, 0); return c.toDataURL('image/webp', 0.9)
}
export const taken = (key) => kept.get(key)
/** A picture of one thing. make(w) gives { m, free, ...how to look at it }. want(): is anybody still waiting for it? */
export const photo = (w, key, make, want = () => true) => (line = line.then(async () => {
  if (kept.has(key) || !want()) return kept.get(key)
  try { const { m, free, ...how } = await make(w), url = shoot(w, m, how); free?.(); if (kept.size > 400) kept.delete(kept.keys().next().value); kept.set(key, url); await new Promise((ok) => setTimeout(ok)); return url } catch (e) { console.error(e); return undefined }
}))
const sweep = (m) => () => m.traverse((q) => q.geometry?.dispose()), stuff = (w, id) => (w.rooms[id] ?? w.rooms.living ?? w.rooms.hall).M
/** Something to buy or to hang, in a colour of its own if it has one. */
export const ofPiece = (D, color) => (w) => { const m = D.build(dyed(stuff(w, D.where?.includes('living') === false ? 'garden' : 'living'), D.dye?.[0], color)); return { m, free: sweep(m), from: D.on === 'wall' ? [0.25, 0.12, 1] : D.flat ? [0.55, 1.1, 1] : undefined } }
/** The bed's frame or the sofa, in one of its shapes. */
export const ofShape = (key, style) => (w) => { const K = new Kit(stuff(w, 'living')); if (key === 'bedFrame') { bed(K); bedFrame(K, style) } else sofa(K, style); const m = K.build(); return { m, free: sweep(m), from: key === 'bedFrame' ? [-1, 0.6, 0.75] : [1, 0.5, 0.7], near: 2.5 } }
/** Something to wear, hanging as it does in the wardrobe. */
export const ofGarment = (i) => (w) => { const [, c, mat, len] = CLOTHES[i], m = kit(stuff(w, 'bath'), (K) => garment(K, 0, 0, 0, c, { len, mat, seed: i * 2, w: 0.38 })); return { m, free: sweep(m), from: [1, 0.08, 0.22], near: 2.1 } }
/** A pet or a bird with a look it does not have yet. face: only its head and shoulders. */
export const ofPet = (kind, L, face) => async () => {
  let t = performance.now(); const rest = async () => { if (performance.now() - t > 10) { await new Promise((ok) => setTimeout(ok)); t = performance.now() } }
  const wing = isBird(kind), rig = await (wing ? bird : pet)(kind, L, rest); if (!wing) rig.set(rig.poses.sit)
  // measured by its skin, and always as if it were the big size, so a tiny one looks tiny
  const b = new THREE.Box3(), v = V(0, 0, 0), k = SCALE.big / SCALE[L.size]; rig.g.updateWorldMatrix(true, true); rig.g.traverse((m) => { if (m.isSkinnedMesh && m.name === 'skin') for (let i = 0; i < m.geometry.attributes.position.count; i += 5) b.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld)) })
  const y = b.min.y; b.min.multiplyScalar(k); b.max.multiplyScalar(k); b.translate(V(0, y - b.min.y, 0))
  if (face) { const h = rig.head.getWorldPosition(v), r = (b.max.y - b.min.y) * (kind === 'rabbit' ? 0.4 : 0.32); h.y += r * (kind === 'rabbit' ? 0.35 : -0.1); b.min.copy(h).addScalar(-r); b.max.copy(h).addScalar(r) }
  return { m: rig.g, free: () => rig.free(), from: wing ? [0.7, 0.25, 1] : [0.45, 0.22, 1], near: face ? 1.6 : 1.95, box: [b.min.toArray(), b.max.toArray()] }
}
