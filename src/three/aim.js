// What you are pointing at. A line goes out from your eye, through the dot, the cursor or your fingertip, and the first
// thing it really touches is the one you can use: the model itself where there is one, its box where there is not.
import * as THREE from 'three'
import { toLocal, vector, worldBox, COLD } from './plan'
import { quicken } from './bvh'

const REACH = 2.5, V = () => new THREE.Vector3()
/** Something with a surface you could touch: not steam, not running water, not a light that is off. */
const real = (m, top) => { if (m.material?.isShaderMaterial) return false; for (let q = m; q; q = q.parent) { if (!q.visible || q.userData.air) return false; if (q === top) break } return true }
/** The box round what can be seen of a thing, without its steam or anything else that is only air. */
export function solidBox(b, ...roots) {
  b.makeEmpty(); const c = new THREE.Box3()
  const walk = (m) => {
    if (!m.visible || m.userData.air) return
    if (m.geometry && !m.material?.isShaderMaterial) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      if (m.isInstancedMesh) { m.computeBoundingBox(); c.copy(m.boundingBox) } else c.copy(m.geometry.boundingBox)
      b.union(c.applyMatrix4(m.matrixWorld))
    }
    m.children.forEach(walk)
  }
  for (const r of roots) { r.updateWorldMatrix(true, true); walk(r) }
  return b
}

export class Aim {
  constructor(world) { this.w = world; this.rc = new THREE.Raycaster(); this.rc.layers.enableAll(); this.b = new THREE.Box3(); this.p = V(); this.c = V(); this.s = V() }
  /** How far the line goes before the room itself is in the way. */
  #wall(ray, far) {
    const w = this.w, s = w.hands.spaces[w.place]; if (!s?.ready) return far
    const [x, z] = toLocal(w.place, ray.origin.x, ray.origin.z)
    const h = s.ray(this.s.set(x, ray.origin.y, z), vector(w.place, ray.direction.toArray()), far)
    // the fridge has glass shelves: with the door open you see, and reach, what stands under them
    if (h && w.place === 'kitchen' && Object.entries(COLD).some(([k, { box: [a, b] }]) => w.parts[k]?.k > 0.5 && h.x < b[0] + 0.01 && h.y > a[1] && h.y < b[1] && h.z > a[2] && h.z < b[2])) return far
    return h?.t ?? far
  }
  /** The first of these the line meets, or null. slack: how wide of a small thing you may be, as an angle. */
  pick(ray, list, { far = REACH, slack = 0.03 } = {}) {
    const w = this.w, rc = this.rc, wall = this.#wall(ray, far), boxes = []; rc.ray.copy(ray); rc.near = 0.02; rc.far = far
    let hit = null, box = null
    for (const t of list) {
      // a tap is mostly gaps: pointing between its pipes is pointing at it, not at what stands behind
      if (t.wide) {
        const q = ray.intersectBox((t.wideBox ??= worldBox(t.room, ...t.wide)), this.p)?.distanceTo(ray.origin)
        if (q < far && q <= wall + 0.12 && (!hit || q < hit.d)) { hit = { t, d: q, near: true }; continue }
      }
      const roots = w.shape(t)?.filter(Boolean), b = roots?.length ? solidBox(this.b, ...roots) : this.b.makeEmpty(), solid = !b.isEmpty()
      if (!solid) { const g = w.target(t); if (!g) continue; if (g.isBox3) b.copy(g); else solidBox(b, g) }
      const size = b.getSize(this.s).length(); if (size < 0.75) boxes.push([t, b.clone()])
      const at = b.containsPoint(ray.origin) ? this.p.copy(ray.origin) : ray.intersectBox(b, this.p); if (!at) continue
      const d = at.distanceTo(ray.origin); if (d > far) continue
      if (!solid) { if (d > wall + 0.06) continue; const q = Math.max(d, 0.3) + size * 0.2; if (!box || q < box.q) box = { t, q, d }; continue }
      if (hit && d > hit.d + 0.01) continue
      roots?.forEach(quicken)
      for (const r of roots) for (const h of rc.intersectObject(r, true)) {
        if (!real(h.object, r)) continue
        // two things to do with one model: the one whose own part of it you are pointing at
        const near = t.box && t.look ? w.target(t).clone().expandByScalar(0.02).containsPoint(h.point) : !t.look
        if (h.distance <= wall + 0.08 && (!hit || h.distance < hit.d - 0.004 || (h.distance < hit.d + 0.004 && near && !hit.near))) hit = { t, d: h.distance, near }
        break
      }
    }
    if (hit && (hit.t.item || !box || hit.d < box.d + 0.45)) return hit.t
    let best = null
    for (const [t, b] of boxes) {
      const c = b.getCenter(this.c), d = c.distanceTo(ray.origin); if (d > far || d > wall + 0.25) continue
      const off = ray.distanceToPoint(c) / d; b.expandByScalar(d * slack); if (ray.intersectBox(b, this.p) && (!best || off < best.off)) best = { t, off }
    }
    return (best?.t.item ? best.t : box?.t ?? best?.t) ?? null // a small thing you nearly point at comes before the worktop it stands on
  }
}
