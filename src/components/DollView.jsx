import { useCallback, useEffect, useRef, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { ROOMS } from '../three/plan'
import { keys } from '../services/options'
import { settings } from '../services/storage'
import { audio } from '../services/audio'
import { SKIES, TIMES } from '../content/weather'
import { listen } from './listen'

const ROW = ['living', 'kitchen', 'bath', 'hall', 'garden']
/** The house in front of you on a table. Drag to turn it, bring it nearer, move what is loose, tap a room to be in it. */
export default function DollView({ onClose }) {
  const { world } = useWorld(), { when, setWhen, sky, setSky, toast } = useApp(), D = world?.doll
  const layer = useRef(null), tag = useRef(null), [ready, setReady] = useState(false), [, again] = useState(0), coarse = matchMedia('(pointer: coarse)').matches
  const into = useCallback((room, x, z) => { D.lean(room, x, z); onClose() }, [D, onClose])
  useEffect(() => {
    if (!D) return
    let gone = false; document.exitPointerLock?.()
    D.enter().then((ok) => { if (gone) return; if (ok) setReady(true); else { toast('The rest of the house is still being put together'); onClose() } })
    return () => { gone = true; if (D.on) D.lean() }
  }, [D]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ready) return
    const el = layer.current, P = new Map(); let g = null
    const say = (q, x, y) => { const t = tag.current; t.textContent = q?.name ?? ''; t.style.transform = `translate(${x}px, ${y}px)`; t.classList.toggle('is-on', Boolean(q)); el.style.cursor = q && !q.room ? 'grab' : q ? 'pointer' : '' }
    const two = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 } }
    const down = (e) => {
      P.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); audio.ensure()
      if (P.size === 2) { D.let(); g = { two: two() }; return say(null) }
      if (P.size > 2) return
      g = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: false, slide: e.button === 2 || e.shiftKey, q: D.at(e.clientX, e.clientY) }
    }
    const move = (e) => {
      const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') say(D.at(e.clientX, e.clientY), e.clientX, e.clientY); return }
      p.x = e.clientX; p.y = e.clientY
      if (g?.two && P.size === 2) { const n = two(), o = g.two; D.zoom(o.d / n.d); D.slide(n.x - o.x, n.y - o.y); g.two = n; return }
      if (!g || g.two) return
      if (!g.far) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; g.far = true; if (g.q && !g.q.room && !g.slide) g.hold = D.take(g.q, e.clientX, e.clientY); say(g.hold ? g.q : null, e.clientX, e.clientY) }
      if (g.hold) { D.move(e.clientX, e.clientY); say(g.q, e.clientX, e.clientY) } else D[g.slide ? 'slide' : 'turn'](e.clientX - g.lx, e.clientY - g.ly)
      g.lx = e.clientX; g.ly = e.clientY
    }
    const up = (e) => {
      if (!P.delete(e.pointerId)) return; const was = g; if (P.size) { g = null; return } g = null
      if (was?.hold) { D.let(); return say(null) }
      if (!was || was.far || was.two || e.type !== 'pointerup') return
      const q = was.q, f = q?.floor; if (q?.room) { const r = ROOMS[q.room]; into(q.room, ...(f ? [r.p[0] + (r.r ? -f.x : f.x), r.p[1] + (r.r ? -f.z : f.z)] : r.p)) } else if (q) toast(`${q.name.charAt(0).toUpperCase()}${q.name.slice(1)}. Drag to move ${q.pet ? 'them' : 'it'}`)
    }
    const wheel = (e) => { e.preventDefault(); const q = D.ray(e.clientX, e.clientY), t = -q.origin.y / q.direction.y; D.zoom(Math.exp(e.deltaY * 0.0012), t > 0 ? { x: q.origin.x + q.direction.x * t, z: q.origin.z + q.direction.z * t } : null) }
    const key = (e) => {
      if (e.target.closest?.('input') || e.ctrlKey || e.metaKey) return
      const s = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, 22], ArrowDown: [0, -22] }[e.key]
      if (s) { e.preventDefault(); D.turn(...s) } else if (e.key === '+' || e.key === '=') D.zoom(0.88); else if (e.key === '-') D.zoom(1.14)
      else if (e.key === 'Escape' || keys.of(e) === 'doll') { e.preventDefault(); into() }
    }
    const off = listen([el, { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, contextmenu: (e) => e.preventDefault(), pointerleave: () => say(null) }], [window, { keydown: key }])
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { off(); el.removeEventListener('wheel', wheel); D.let() }
  }, [ready, D, into, toast])
  const [told, setTold] = useState(() => settings.get('doll-told', false))
  useEffect(() => { if (!ready || told) return; const t = setTimeout(() => { settings.set('doll-told', true); setTold(true) }, 12000); return () => clearTimeout(t) }, [ready, told])
  if (!D) return null
  return (
    <section className="doll" role="dialog" aria-label="The house, on a table">
      <div ref={layer} className="doll-layer" />
      <span ref={tag} className="doll-tag" aria-hidden="true" />
      {ready && !told && <p className="prompt is-hint doll-hint">{coarse ? 'Drag to turn the house, pinch to bring it nearer. Move small things and the pets with a finger, or tap a room to step in.' : 'Drag to turn the house, scroll to bring it nearer. Move small things and the pets by dragging them, or click a room to step in.'}</p>}
      <div className="dollbar">
        {[['Time', TIMES, when, setWhen], ['Weather', SKIES, sky, setSky]].map(([name, list, now, set]) => <div key={name} className="tabs" role="radiogroup" aria-label={name}>{list.map(([id, n]) => <button key={id} type="button" role="radio" aria-checked={now === id} onClick={() => set(id)}>{id === 'now' ? 'Now' : n}</button>)}</div>)}
        <div className="tabs" role="group" aria-label="The house">
          <button type="button" onClick={() => { D.lift(D.roofOn ? 0 : 1); if (!D.roofOn) D.walls(D.low ? 1.42 : 9); else D.walls(9); audio.play('set-down'); again((n) => n + 1) }}>{D.roofOn ? 'Lift the roof off' : 'Put the roof on'}</button>
          {!D.roofOn && <button type="button" onClick={() => { D.walls(D.low ? 9 : 1.42); again((n) => n + 1) }}>{D.low ? 'Raise the walls' : 'Lower the walls'}</button>}
        </div>
        <div className="tabs" role="group" aria-label="Step into a room">{ROW.map((id) => <button key={id} type="button" onClick={() => { const [x0, z0, x1, z1] = ROOMS[id].size, r = ROOMS[id], s = r.r ? -1 : 1; into(id, r.p[0] + s * (x0 + x1) / 2, r.p[1] + s * (z0 + z1) / 2) }}>{r0(id)}</button>)}</div>
        <button type="button" className="btn primary" onClick={() => into()}>Back inside</button>
      </div>
    </section>
  )
}
const r0 = (id) => { const n = ROOMS[id].name.replace(/^The /, ''); return n[0].toUpperCase() + n.slice(1) }
