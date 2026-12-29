// Pictures from exact places, side by side: await (await import('/tools/shot.js')).shot([[room, eye, look, lens, before]]). Saving is turned off first.
export async function shot(list, { cols = 3, ratio = 0.75 } = {}) {
  const w = window.world, { point } = await import('/src/three/plan.js'), { SHOTS } = await import('/src/three/layout.js'); w.hooks.save = null
  document.getElementById('shots')?.remove(); const c = document.createElement('canvas'), W = innerWidth, cw = (W / cols) | 0, ch = (cw * ratio) | 0, k = 1.25, x = c.getContext('2d'); c.id = 'shots'; c.onclick = () => c.remove()
  c.width = W * k; c.height = ch * Math.ceil(list.length / cols) * k; c.style.cssText = `position:fixed;left:0;top:0;width:${W}px;z-index:9999`
  const body = w.opt.body; w.opt.body = false
  for (const [i, [room, eye, look, fov = 40, pre]] of list.entries()) {
    await pre?.(); const e = point(room, eye), l = point(room, look); Object.assign(w.me, { x: e.x, z: e.z, yaw: Math.atan2(l.x - e.x, l.z - e.z) })
    SHOTS.zz = { room, eye, look, fov }; w.place = room; w.shot = 'zz'; for (let n = 0; n < 8; n++) { w.blend = null; w.step(1 / 30) } w.draw()
    const s = w.canvas, sw = Math.min(s.width, s.height / ratio), sh = sw * ratio; x.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, (i % cols) * cw * k, Math.floor(i / cols) * ch * k, (cw - 2) * k, (ch - 2) * k); w.shot = null
    await new Promise((r) => setTimeout(r, 30))
  }
  w.opt.body = body; document.body.append(c)
}
/** Loose things that stand in the air or inside what is under them: [what, room, how deep in millimetres]. */
export async function sunk(rooms = ['living', 'kitchen', 'hall', 'bath']) {
  const THREE = await import('/node_modules/three/build/three.module.js').catch(() => null), w = window.world, out = [], ray = new (THREE ?? {}).Raycaster(), v = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4(), b = new THREE.Box3()
  for (const room of rooms) {
    const root = w.rooms[room].root, solid = []; root.updateMatrixWorld(true); root.traverseVisible((o) => { if (o.isMesh && o.geometry.attributes.position && !o.userData.air && o.material.depthWrite !== false) solid.push(o) })
    for (const it of w.hands.items.values()) {
      if (it.room !== room || it.gone || it.tool) continue
      const mine = new Set(); it.g.traverse((o) => mine.add(o)); const near = solid.filter((o) => !mine.has(o) && (o.isInstancedMesh || b.setFromObject(o).expandByScalar(0.02).intersectsBox(it.box)))
      const at = []; it.g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.normal) return; const p = o.geometry.attributes.position, few = Math.max(1, Math.floor(p.count / 70)); for (let i = 0; i < p.count; i += few) if (n.fromBufferAttribute(o.geometry.attributes.normal, i).transformDirection(o.matrixWorld).y < -0.3) at.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone()) })
      let gap = 9, what; for (const a of at) { ray.set(v.copy(a).setY(a.y + 0.03), n.set(0, -1, 0)); const h = ray.intersectObjects(near, false)[0]; if (h && h.distance - 0.03 < gap) { gap = h.distance - 0.03; what = h.object.name || h.object.material?.name } }
      if (gap < -0.003 || (gap > 0.006 && gap < 9)) out.push([it.id, room, Math.round(gap * 1000), what])
    }
    await new Promise((r) => setTimeout(r, 20))
  }
  return out
}
