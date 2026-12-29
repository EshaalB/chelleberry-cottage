import { useCallback, useEffect, useRef, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { ROOMS } from '../three/plan'
import { keys } from '../services/options'
import { audio } from '../services/audio'
import { listen } from './listen'
import { RotateCw } from 'lucide-react'
import { uid } from '../services/db'
import { purse, usePurse } from '../services/purse'
import { DECOR } from '../three/props'
import { DECOR_VERSION } from '../three/layout'
import { pictures } from '../three/shop'

const SALE = Object.entries(DECOR).filter(([, d]) => d.price)
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const ROW = ['living', 'kitchen', 'bath', 'hall', 'garden']
/** The house from straight above, with a shop along the bottom. Furniture, small things and the pets move when you drag them. */
export default function DollView({ onClose, setDecor }) {
  const { world } = useWorld(), { toast } = useApp(), D = world?.doll
  const layer = useRef(null), tag = useRef(null), [ready, setReady] = useState(false), [at, setAt] = useState(null), coarse = matchMedia('(pointer: coarse)').matches
  useEffect(() => {
    if (!D) return
    let gone = false; document.exitPointerLock?.()
    D.enter().then((ok) => { if (gone) return; if (ok) { setReady(true); setAt(world.place); requestAnimationFrame(() => D.frame(world.place)) } else { toast('The rest of the house is still being put together'); onClose() } })
    return () => { gone = true; if (D.on) D.lean() }
  }, [D]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState(null), [shots, setShots] = useState({}), coins = usePurse().n
  const pick = useCallback((id) => { D.pickOut(id); setSel(id) }, [D])
  const piece = sel ? world.sets.piece(sel) : null, no = useCallback((why) => why && toast(why), [toast])
  useEffect(() => { if (ready) pictures(world, SALE).then(setShots) }, [ready, world])
  const buy = (kind) => {
    const T = DECOR[kind], c = D.centre, r = c ? c.room : world.place, room = T.where && !T.where.includes(r) ? (T.where.includes('garden') ? 'garden' : 'living') : r, [x0, z0, x1, z1] = ROOMS[room].size, p = { ...T, id: 'new' }
    if (coins < T.price) return toast(`That costs ${T.price} coins and you have ${coins}`)
    const at = world.sets.find(p, room, ...(c?.room === room ? [c.x, c.z] : [(x0 + x1) / 2, room === 'garden' ? 6 : (z0 + z1) / 2])); if (!at) return toast(`There’s no free space for it in ${ROOMS[room].name.replace(/^The/, 'the')}`)
    if (!purse.pay(T.price)) return; const id = uid('d-')
    setDecor((l) => [...(l ?? []), { id, kind: 'preset', preset: kind, room, x: at.x, y: 0, z: at.z, rot: at.k * 90, scale: 1, v: DECOR_VERSION }]); audio.play('set-down'); if (c?.room !== room) { D.frame(room); setAt(room) } setTimeout(() => pick(id), 60)
  }
  const back = () => {
    if (!piece) return; if (piece.set) return no(D.home1())
    if (world.sets.riders(piece).length) return toast('Take what’s on it off first')
    const { id, price } = piece; pick(null); setDecor((l) => l.filter((d) => d.id !== id)); purse.add(price); audio.play('cloth')
  }
  const doing = useRef(null); doing.current = { sel, back, pick, no, onClose }
  useEffect(() => {
    if (!ready) return
    const el = layer.current, P = new Map(); let g = null
    const find = (x, y) => { const q = D.at(x, y); return q && !q.room ? q : D.pieceAt(x, y) } // what is loose lies on the furniture, so it comes first
    const say = (q, x, y) => { const t = tag.current; t.textContent = q?.name ?? ''; t.style.transform = `translate(${x}px, ${y}px)`; t.classList.toggle('is-on', Boolean(q)); el.style.cursor = q ? 'grab' : '' }
    const two = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 } }
    const down = (e) => {
      P.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); audio.ensure()
      if (P.size === 2) { D.let(); D.putDown(); g = { two: two() }; return say(null) }
      if (P.size > 2) return
      g = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: false, slide: e.button === 2 || e.shiftKey, q: find(e.clientX, e.clientY) }
    }
    const move = (e) => {
      const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') say(find(e.clientX, e.clientY), e.clientX, e.clientY); return }
      p.x = e.clientX; p.y = e.clientY
      if (g?.two && P.size === 2) { const n = two(), o = g.two; D.zoom(o.d / n.d); D.slide(n.x - o.x, n.y - o.y); g.two = n; return }
      if (!g || g.two) return
      if (!g.far) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; g.far = true; if (g.q && !g.slide) { if (g.q.g) g.lift = D.lift1(g.q, g.x, g.y); else { pick(null); g.hold = D.take(g.q, e.clientX, e.clientY) } } say(g.hold ? g.q : null, e.clientX, e.clientY) }
      if (g.lift) { const why = D.slide1(e.clientX, e.clientY); say({ name: why ?? cap(g.q.name) }, e.clientX, e.clientY); return }
      if (g.hold) { D.move(e.clientX, e.clientY); say(g.q, e.clientX, e.clientY) } else D.slide(e.clientX - g.lx, e.clientY - g.ly)
      g.lx = e.clientX; g.ly = e.clientY
    }
    const up = (e) => {
      if (!P.delete(e.pointerId)) return; const was = g; if (P.size) { g = null; return } g = null
      if (was?.lift) { say(null); setSel(was.q.id); return doing.current.no(D.putDown()) }
      if (was?.hold) { D.let(); return say(null) }
      if (!was || was.far || was.two || e.type !== 'pointerup') return
      const q = was.q; if (q && !q.g) toast(`${cap(q.name)}. Drag to move ${q.pet ? 'them' : 'it'}`); else doing.current.pick(q?.id ?? null)
    }
    const wheel = (e) => { e.preventDefault(); if (D.held) return D.spin(Math.sign(e.deltaY)); if (D.piece) return; const q = D.ray(e.clientX, e.clientY), t = -q.origin.y / q.direction.y; D.zoom(Math.exp(e.deltaY * 0.0012), t > 0 ? { x: q.origin.x + q.direction.x * t, z: q.origin.z + q.direction.z * t } : null) }
    const key = (e) => {
      if (e.target.closest?.('input') || e.ctrlKey || e.metaKey) return
      const F = doing.current, d = F.sel && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (F.sel) {
        if (d) { e.preventDefault(); return F.no(D.nudge1(...d)) } if (keys.of(e) === 'turn') return F.no(D.turn1()); if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return F.back() }
        if (e.key === 'Escape') { e.preventDefault(); return F.pick(null) }
      }
      const s = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]
      if (s) { e.preventDefault(); D.slide(...s) } else if (e.key === '+' || e.key === '=') D.zoom(0.88); else if (e.key === '-') D.zoom(1.14); else if (keys.of(e) === 'turn') D.spin()
      else if (e.key === 'Escape' || keys.of(e) === 'doll') { e.preventDefault(); F.onClose() }
    }
    const off = listen([el, { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, contextmenu: (e) => e.preventDefault(), pointerleave: () => say(null) }], [window, { keydown: key }])
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { off(); el.removeEventListener('wheel', wheel); D.let(); D.putDown() }
  }, [ready, D, toast, pick])
  if (!D) return null
  return (
    <section className="doll" role="dialog" aria-label="Arrange the house">
      <div ref={layer} className="doll-layer" />
      <span ref={tag} className="doll-tag" aria-hidden="true" />
      {ready && <div className="shop" role="group" aria-label="Furniture">
        <div className="tabs shop-rooms" role="radiogroup" aria-label="Look at">{ROW.map((id) => <button key={id} type="button" role="radio" aria-checked={at === id} onClick={() => { D.frame(id); setAt(id) }}>{r0(id)}</button>)}</div>
        <div className="shop-head">
          {piece ? <><h2>{cap(piece.name)}</h2>
            <button type="button" className="btn" onClick={() => no(D.turn1())}><RotateCw size={18} strokeWidth={1.75} /> Turn</button>
            <button type="button" className="btn" onClick={back}>{piece.set ? 'Put it back' : `Give it back for ${piece.price}`}</button>
            <button type="button" className="link" onClick={() => pick(null)}>See the shop</button></>
            : <><h2>Furniture</h2><span className="shop-coins">{coins} coins</span></>}
          <button type="button" className="btn primary" onClick={onClose}>Done</button>
        </div>
        {piece ? <p className="note">{coarse ? 'Drag it to move it.' : 'Drag it to move it, or use the arrow keys. R turns it.'} What stands on it goes along.</p>
          : <><ul className="shop-list">{SALE.map(([id, d]) => <li key={id}><button type="button" onClick={() => buy(id)} aria-disabled={coins < d.price}>{shots[id] ? <img src={shots[id]} alt="" width="72" height="72" draggable="false" /> : <span className="shop-gap" />}<span>{d.name}</span><span className="shop-price">{d.price}</span></button></li>)}</ul>
            <p className="note">Drag furniture, small things or a pet to move them. The first time each day you cook, tidy, garden or play with a pet brings 10 coins, and every goal you finish brings 30.</p></>}
      </div>}
    </section>
  )
}
const r0 = (id) => { const n = ROOMS[id].name.replace(/^The /, ''); return n[0].toUpperCase() + n.slice(1) }
