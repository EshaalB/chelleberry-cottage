// Doors of cupboards, the fridge and the oven stand in the room once they are open. Whatever a hand is about to do, or another
// door is about to swing through, an open one in the way is pushed shut first.
import * as THREE from 'three'
import { THINGS } from './things'

const HINGED = THINGS.filter((t) => t.part && /^Open the/.test(t.say?.[0] ?? '') && !/curtain/.test(t.id)), v = new THREE.Vector3()
/** The solid pieces of a moving part, each as a box in its own frame. The light inside the fridge, and what a drawer holds, are not the door. */
const pieces = (p, glass) => {
  const out = []; p.g.updateWorldMatrix(true, true)
  p.g.traverse((m) => {
    if (!m.isMesh || !m.visible || (m.material.transparent && !glass) || m.material.blending === THREE.AdditiveBlending) return
    m.geometry.boundingBox ?? m.geometry.computeBoundingBox(); out.push({ b: m.geometry.boundingBox, to: m.matrixWorld.clone(), back: m.matrixWorld.clone().invert() })
  })
  return out
}
const holds = (list, at, grow) => list.some(({ b, back }) => { v.copy(at).applyMatrix4(back); return v.x > b.min.x - grow && v.x < b.max.x + grow && v.y > b.min.y - grow && v.y < b.max.y + grow && v.z > b.min.z - grow && v.z < b.max.z + grow })
const dots = (list) => list.flatMap(({ b, to }) => Array.from({ length: 98 }, (_, i) => new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * ((i % 7) / 6), b.min.y + (b.max.y - b.min.y) * ((Math.floor(i / 7) % 7) / 6), i < 49 ? b.min.z : b.max.z).applyMatrix4(to)))
const open = (w, but) => HINGED.filter((t) => t.room === w.place && t.part !== but && w.parts[t.part]?.k > 0.03).map((t) => t.part)

/** Which open doors do these lines (lists of points in the world) pass through, or nearly brush? */
export function inWay(w, lines, but, grow = 0.07) {
  const ids = open(w, but); if (!ids.length) return ids
  const at = lines.flatMap((l) => l.slice(1).flatMap((b, i) => { const n = Math.max(1, Math.ceil(l[i].distanceTo(b) / 0.05)); return Array.from({ length: n + 1 }, (_, k) => l[i].clone().lerp(b, k / n)) }))
  return ids.filter((id) => { const p = pieces(w.parts[id]); return at.some((a) => holds(p, a, grow)) })
}
/** Which open doors would this one hit on its way open? */
export function clash(w, id) {
  const p = w.parts[id], ids = HINGED.some((t) => t.part === id) ? open(w, id) : []; if (!ids.length) return ids
  const was = p.k, swept = [0.25, 0.5, 0.75, 1].map((k) => { p.set(k); return pieces(p) }); p.set(was)
  return ids.filter((o) => { const q = pieces(w.parts[o]), d = dots(q); return swept.some((s) => dots(s).some((a) => holds(q, a, -0.004)) || d.some((a) => holds(s, a, -0.004))) })
}
const solid = new WeakMap() // where an open door stands, as points on the floor, worked out again only when it has moved
/** Which open doors would your body be standing in, here? */
export function bump(w, x, z, r = 0.19) {
  return open(w).filter((id) => {
    const p = w.parts[id]; let s = solid.get(p)
    if (s?.k !== p.k) { const at = new Map(); for (const q of dots(pieces(p, true))) if (q.y > 0.12 && q.y < 1.5) at.set(`${Math.round(q.x * 25)},${Math.round(q.z * 25)}`, q); solid.set(p, (s = { k: p.k, at: [...at.values()] })) }
    return s.at.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < r * r)
  })
}
/** Your hands start from about here. */
export const shoulders = (w) => [-1, 1].map((s) => new THREE.Vector3(w.me.x - Math.cos(w.me.yaw) * 0.19 * s, w.cam.position.y - 0.26, w.me.z + Math.sin(w.me.yaw) * 0.19 * s))
export const shut = (w, ids) => Promise.all(ids.map((id) => w.toggle(id, false)))
