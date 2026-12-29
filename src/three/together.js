// Every separate object costs the processor time in every frame, however small it is. Most things in a room never move,
// so the ones made of the same material are also kept as one big model, and that is what gets drawn.
// Each keeps its own model too. The moment one moves, is hidden or is given another material, its part of the big model
// is folded away and its own is drawn again; back where it was, it joins the rest.
import * as THREE from 'three'

const MOST = 9000, AWAY = 9, v = new THREE.Vector3(), nm = new THREE.Matrix3() // AWAY: a layer no camera looks at
const read = (a, i) => { v.set(a.getX(i), a.getY(i), a.getZ(i)); return v }

/** Can this be drawn with others at all? Nothing see-through, nothing that bends, nothing mirrored. */
const plain = (m) => m.isMesh && !m.userData.moves && !m.isInstancedMesh && !m.isSkinnedMesh && !Array.isArray(m.material) && !m.material.transparent && !m.material.userData.sways && m.material.isMeshStandardMaterial
  && !m.customDepthMaterial && !m.renderOrder && m.layers.mask === 1 && !m.geometry.morphAttributes.position && !m.geometry.groups.length && m.geometry.drawRange.count === Infinity
  && m.geometry.attributes.position.count <= MOST && m.matrixWorld.determinant() > 0

export class Together {
  /** `cell`: also keep it in blocks this many metres wide, so the ones behind you cost nothing (0: one block). */
  constructor(scene, cell = 0) {
    this.scene = scene; this.group = new THREE.Group(); this.group.name = 'together'; this.group.userData.air = true; this.all = []
    scene.updateMatrixWorld()
    const bins = new Map()
    scene.traverseVisible((m) => {
      if (!plain(m)) return
      const g = m.geometry, w = m.matrixWorld.elements, key = [cell && Math.floor(w[12] / cell), cell && Math.floor(w[14] / cell), m.material.uuid, m.castShadow, m.receiveShadow, ...Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize)].join()
      ;(bins.get(key) ?? bins.set(key, []).get(key)).push(m)
    })
    this.lists = [...bins.values()].filter((l) => l.length > 1)
  }
  /** Once every list has been joined: from here on the big models are drawn. */
  done() { this.lists = null; this.scene.add(this.group); this.check() }
  /** One list into one model. Many small steps, so that the caller can let a frame through between them. */
  join(list) {
    const names = Object.keys(list[0].geometry.attributes); if (names.some((k) => !['position', 'normal', 'uv', 'uv1', 'color'].includes(k))) return
    let nv = 0, ni = 0; for (const { geometry: g } of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count }
    const out = {}, G = new THREE.BufferGeometry(), index = new Uint32Array(ni)
    // which way a surface faces needs no more than a byte each way (the fourth only keeps the bytes in fours): a third of the memory
    for (const k of names) G.setAttribute(k, k === 'normal' ? new THREE.BufferAttribute((out[k] = new Int8Array(nv * 4)), 4, true) : new THREE.BufferAttribute((out[k] = new Float32Array(nv * list[0].geometry.attributes[k].itemSize)), list[0].geometry.attributes[k].itemSize))
    let a = 0, b = 0
    const M = new THREE.Mesh(G, list[0].material); M.castShadow = list[0].castShadow; M.receiveShadow = list[0].receiveShadow; M.matrixAutoUpdate = false
    for (const m of list) {
      const g = m.geometry, n = g.attributes.position.count, c = g.index ? g.index.count : n; nm.getNormalMatrix(m.matrixWorld)
      for (const k of names) {
        const s = g.attributes[k], w = s.itemSize, o = out[k]
        for (let i = 0; i < n; i++) {
          if (k === 'position') read(s, i).applyMatrix4(m.matrixWorld).toArray(o, (a + i) * 3)
          else if (k === 'normal') read(s, i).applyMatrix3(nm).normalize().multiplyScalar(127).round().toArray(o, (a + i) * 4)
          else for (let j = 0; j < w; j++) o[(a + i) * w + j] = s.getComponent(i, j)
        }
      }
      for (let i = 0; i < c; i++) index[b + i] = a + (g.index ? g.index.getX(i) : i)
      const line = []; for (let q = m; q; q = q.parent) line.push(q)
      this.all.push({ m, M, line, at: m.matrixWorld.clone(), mat: m.material, geo: g, ver: g.attributes.position.version, b, c, ix: index.slice(b, b + c), cast: m.castShadow, in: null })
      a += n; b += c
    }
    G.setIndex(new THREE.BufferAttribute(index, 1)); G.computeBoundingSphere(); this.group.add(M)
  }
  #still(e) {
    const { m, line } = e
    if (m.material !== e.mat || m.geometry !== e.geo || e.geo.attributes.position.version !== e.ver || m.castShadow !== e.cast || line.at(-1) !== this.scene) return false
    for (let i = 0; i < line.length; i++) if (!line[i].visible || line[i].parent !== (line[i + 1] ?? null)) return false
    const p = m.matrixWorld.elements, q = e.at.elements; for (let i = 0; i < 16; i++) if (Math.abs(p[i] - q[i]) > 1e-5) return false
    return true
  }
  /** Once a frame, before the room is drawn. */
  check() {
    for (const e of this.all) {
      const now = this.#still(e); if (now === e.in) continue
      e.in = now; e.m.layers.set(now ? AWAY : 0)
      const x = e.M.geometry.index; if (now) x.array.set(e.ix, e.b); else x.array.fill(0, e.b, e.b + e.c)
      x.addUpdateRange(e.b, e.c); x.needsUpdate = true
    }
  }
  dispose() { for (const e of this.all) e.m.layers.set(0); for (const M of this.group.children) M.geometry.dispose(); this.group.removeFromParent(); this.all = [] }
}
