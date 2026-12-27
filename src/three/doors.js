// Doors between rooms. Each leaf is hung twice, once in each room's own light, on the same hinge.
import * as THREE from 'three'
import { DOORS, T, BACK, leafAt, leaves, leafTurn, doorBox, side } from './plan'
import { doorLeaf } from './shell'
import { R } from './nav'

const glassM = () => new THREE.MeshStandardMaterial({ color: '#dfe8e6', roughness: 0.05, transparent: true, opacity: 0.08, envMapIntensity: 1.3, depthWrite: false, side: THREE.DoubleSide })
export class Door {
  constructor(def) { Object.assign(this, { def, id: def.id, k: 0, way: 1, open: false, copies: [], box: doorBox(def), moving: false }) }
  /** Hang the door in one room's scene. */
  hang(room, scene, M) {
    const d = this.def, set = []
    for (const s of leaves(d)) {
      const { at, w } = leafAt(d, s), g = doorLeaf(M, { w, h: d.h }, d.id === 'front' || d.id === 'back' ? 'front' : d.id === 'garden' ? 'glazed' : 'panelled')
      const mat = glassM()
      for (const [x, y, pw, ph] of g.userData.panes) { const p = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat); p.position.set(x, y, 0); g.add(p) }
      g.position.set(at[0], 0, at[1]); scene.add(g); set.push({ g, s })
    }
    this.copies.push({ room, set }); this.pose(this.k)
  }
  /** How far round it is, k of the way open: above 0 into b, below 0 into a. */
  swung(k) { return this.way * k * (this.way > 0 ? this.def.max : BACK) }
  /** k: 0 shut, 1 wide open. lever: how far the handle is pressed. */
  pose(k, lever = 0) {
    this.k = k; const a = this.swung(k), clear = this.way < 0 ? Math.sin(-a) * 0.026 : 0 // going back through the wall it needs its own thickness
    for (const c of this.copies) for (const { g, s } of c.set) { const { at, dir } = leafAt(this.def, s); g.position.set(at[0] + dir[0] * clear, 0, at[1] + dir[1] * clear); g.rotation.y = leafTurn(this.def, s, a); g.userData.handle.rotation.z = lever * 0.62 }
  }
  get target() { return this.copies[0]?.set[0].g }
  other(room) { return this.def.a === room ? this.def.b : this.def.a }
  /** Keep someone out from under a swinging leaf. Returns where they should stand instead, or null. */
  shove(x, z, opening) {
    const d = this.def
    for (const s of leaves(d)) {
      const { at, w } = leafAt(d, s), a = -leafTurn(d, s, this.swung(this.k)), dir = [Math.cos(a), Math.sin(a)], q = [x - at[0], z - at[1]]
      const along = q[0] * dir[0] + q[1] * dir[1], perp = q[0] * -dir[1] + q[1] * dir[0]
      if (along < 0 || along > w + R * 0.6 || Math.abs(perp) > R + 0.05) continue
      // away from the side it is coming from
      const b = -leafTurn(d, s, this.swung(Math.min(1, this.k + 0.05))), t = [Math.cos(b) - dir[0], Math.sin(b) - dir[1]], sg = Math.sign(t[0] * -dir[1] + t[1] * dir[0]) * (opening ? 1 : -1)
      const push = R + 0.06 - perp * sg
      return [x - dir[1] * sg * push, z + dir[0] * sg * push]
    }
    return null
  }
  blocked(x, z) { return Math.abs(side(this.def, x, z)) < T / 2 + R + 0.04 && Math.hypot(x - this.def.mid[0], z - this.def.mid[1]) < this.def.w / 2 + 0.1 }
}
export const makeDoors = () => Object.fromEntries(Object.values(DOORS).map((d) => [d.id, new Door(d)]))
