import { useCallback, useEffect, useRef, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { ROOMS } from '../three/plan'
import { keys } from '../services/options'
import { audio } from '../services/audio'
import { listen } from './listen'
import { Armchair, Check, ChevronLeft, ChevronRight, Coins, Layers, Minus, Plus, RotateCcw, RotateCw, Undo2, X } from 'lucide-react'
import { uid } from '../services/db'
import { money, purse, usePurse } from '../services/purse'
import { DECOR } from '../three/props'
import { DECOR_VERSION } from '../three/layout'
import { ofPiece } from '../three/booth'
import { SWATCH } from '../content/style'
import { Dots } from './Dots'
import { Snap } from './Tiles'

const SALE = Object.entries(DECOR).filter(([, d]) => d.price)
const KINDS = [['all', 'Everything', () => true], ['seat', 'Seats', (d) => d.seat], ['rug', 'Rugs', (d) => d.flat], ['table', 'Tables and shelves', (d) => !d.seat && !d.flat && d.where && !d.where.includes('garden')], ['out', 'For the garden', (d) => d.where?.includes('garden')], ['plant', 'Plants', (d) => /plant|monstera|flower/i.test(d.name)]]
const sold = (id, color) => [`${id}|${color ?? ''}`, ofPiece(DECOR[id], color)]
const Icon = ({ of: I }) => <I size={20} strokeWidth={1.75} aria-hidden="true" />
const Do = ({ label, icon, ...p }) => <button type="button" className="round" aria-label={label} title={label} {...p}><Icon of={icon} /></button>
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const ROW = ['living', 'kitchen', 'bath', 'hall', 'garden']
/** The house from above. Drag anything to move it; tap it and what you can do with it stands beside it. The shop stays shut until you want it. */
export default function DollView({ onClose, setDecor, first }) {
  const { world } = useWorld(), { toast } = useApp(), D = world?.doll
  const layer = useRef(null), tag = useRef(null), bubble = useRef(null), [shop, setShop] = useState(first === 'shop'), [kind, setKind] = useState('all'), [small, setSmall] = useState(null), [ready, setReady] = useState(false), [at, setAt] = useState(null), coarse = matchMedia('(pointer: coarse)').matches
  useEffect(() => {
    if (!D) return
    let gone = false; document.exitPointerLock?.()
    D.enter().then((ok) => { if (gone) return; if (ok) { setReady(true); setAt(world.place); requestAnimationFrame(() => D.frame(world.place)) } else { toast('The rest of the house is still being put together'); onClose() } })
    return () => { gone = true; if (D.on) D.lean() }
  }, [D]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState(null), [want, setWant] = useState(null), [tint, setTint] = useState(null), coins = usePurse().n
  const pick = useCallback((id) => { D.pickOut(id); setSel(id); setSmall(null) }, [D])
  const piece = sel ? world.sets.piece(sel) : null, no = useCallback((why) => why && toast(why), [toast])
  const wanted = want && DECOR[want], choose = (id) => { audio.play('ui-tile'); setWant(id); setTint(null) }, dye = piece?.bought && DECOR[world.decor.get(sel)?.d?.preset]?.dye, dyes = ([of, set], now, on) => <Dots hide label="Colour" value={now ?? (of[0] === '#' ? of : world.slots.val[of.slice(1)])} of={SWATCH[set]} onChange={on} />
  const room = (way) => { const id = ROW[(ROW.indexOf(at) + way + ROW.length) % ROW.length]; pick(null); D.frame(id); setAt(id) }
  const buy = (kind, color) => {
    const T = DECOR[kind], c = D.centre, r = c ? c.room : world.place, room = T.where && !T.where.includes(r) ? (T.where.includes('garden') ? 'garden' : 'living') : r, [x0, z0, x1, z1] = ROOMS[room].size, p = { ...T, id: 'new' }
    if (coins < T.price) return toast(`That costs ${money(T.price)} and you have ${money(coins)}`)
    const at = world.sets.find(p, room, ...(c?.room === room ? [c.x, c.z] : [(x0 + x1) / 2, room === 'garden' ? 6 : (z0 + z1) / 2])); if (!at) return toast(`There’s no free space for it in ${ROOMS[room].name.replace(/^The/, 'the')}`)
    if (!purse.pay(T.price)) return; const id = uid('d-')
    setDecor((l) => [...(l ?? []), { id, kind: 'preset', preset: kind, room, x: at.x, y: 0, z: at.z, rot: at.k * 90, scale: 1, v: DECOR_VERSION, ...(color && { color }) }]); audio.play('set-down'); audio.play('ui-buy'); if (c?.room !== room) { D.frame(room); setAt(room) } setShop(false); setTimeout(() => pick(id), 60)
  }
  const page = (way) => { audio.play('soft'); setWant(null); setKind(KINDS[(KINDS.findIndex(([id]) => id === kind) + way + KINDS.length) % KINDS.length][0]) }
  const back = () => {
    if (!piece) return; if (piece.set) return no(D.home1())
    if (world.sets.riders(piece).length) return toast('Take what’s on it off first')
    const { id, price } = piece; pick(null); setDecor((l) => l.filter((d) => d.id !== id)); purse.add(price); audio.play('cloth')
  }
  const doing = useRef(null); doing.current = { sel, small, shop, setShop, back, pick, no, onClose, room }
  useEffect(() => {
    if (!ready) return
    const el = layer.current, P = new Map(), held = new Set(); let g = null, id = 0, was = performance.now()
    // keys that go on for as long as you hold them, and what you chose stays under its buttons
    const frame = (t) => {
      id = requestAnimationFrame(frame); const dt = Math.min(0.05, (t - was) / 1000), on = (...k) => (k.some((q) => held.has(q)) ? 1 : 0), F = doing.current; was = t
      if (held.size) { const f = F.sel ? 0 : 1, x = on('d') - on('a') + f * (on('arrowright') - on('arrowleft')), y = on('s') - on('w') + f * (on('arrowdown') - on('arrowup')), r = on('e') - on('q'), z = on('-', '_') - on('+', '='); if (x || y) D.slide(-x * 620 * dt, -y * 620 * dt); if (r) D.orbit(r * 1.5 * dt); if (z) D.zoom(Math.exp(z * 1.3 * dt)) }
      const b = bubble.current; if (!b) return; const p = F.sel && world.sets.piece(F.sel), i = F.small, q = p ? [p.room, [p.at.x, Math.min(p.tall, 1.4), p.at.z]] : i && [i.room, [i.g.position.x, i.g.position.y + 0.1, i.g.position.z]]; if (!q) return
      const [x, y] = D.where(...q), w = b.offsetWidth / 2 + 8, h = b.offsetHeight; b.style.transform = `translate(${Math.min(innerWidth - w, Math.max(w, x))}px, ${Math.min(innerHeight - 90, Math.max(h + 76, y - 18))}px) translate(-50%, -100%)`; b.classList.toggle('is-off', Boolean(D.piece || D.held))
    }
    id = requestAnimationFrame(frame)
    const find = (x, y) => { const q = D.at(x, y); return q && !q.room ? q : D.pieceAt(x, y) } // what is loose lies on the furniture, so it comes first
    const say = (q, x, y) => { const t = tag.current; t.textContent = q?.name ?? ''; t.style.transform = `translate(${x}px, ${y}px)`; t.classList.toggle('is-on', Boolean(q)); el.style.cursor = q ? 'grab' : '' }
    const two = () => { const [a, b] = [...P.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x) } }
    const down = (e) => {
      P.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId); audio.ensure()
      if (P.size === 2) { D.let(); D.putDown(); g = { two: two() }; return say(null) }
      if (P.size > 2) return
      g = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: false, slide: e.button > 0 || e.shiftKey, turn: e.button === 2 || e.shiftKey, q: find(e.clientX, e.clientY) }
    }
    const move = (e) => {
      const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') say(find(e.clientX, e.clientY), e.clientX, e.clientY); return }
      p.x = e.clientX; p.y = e.clientY
      if (g?.two && P.size === 2) { const n = two(), o = g.two; D.zoom(o.d / n.d); D.slide(n.x - o.x, n.y - o.y); D.orbit(Math.atan2(Math.sin(o.a - n.a), Math.cos(o.a - n.a))); g.two = n; return }
      if (!g || g.two) return
      if (!g.far) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; g.far = true; if (g.q && !g.slide) { if (g.q.g) g.lift = D.lift1(g.q, g.x, g.y); else { pick(null); g.hold = D.take(g.q, e.clientX, e.clientY) } } say(g.hold ? g.q : null, e.clientX, e.clientY) }
      if (g.lift) { const why = D.slide1(e.clientX, e.clientY); say({ name: why ?? cap(g.q.name) }, e.clientX, e.clientY); return }
      if (g.hold) { D.move(e.clientX, e.clientY); say(g.q, e.clientX, e.clientY) } else if (g.turn) D.orbit((g.lx - e.clientX) * 0.006, (e.clientY - g.ly) * 0.005); else D.slide(e.clientX - g.lx, e.clientY - g.ly)
      g.lx = e.clientX; g.ly = e.clientY
    }
    const up = (e) => {
      if (!P.delete(e.pointerId)) return; const was = g; if (P.size) { g = null; return } g = null
      if (was?.lift) { say(null); setSel(was.q.id); return doing.current.no(D.putDown()) }
      if (was?.hold) { D.let(); return say(null) }
      if (!was || was.far || was.two || e.type !== 'pointerup') return
      const q = was.q; doing.current.pick(q?.g ? q.id : null); if (q?.it) setSmall(q.it); else if (q?.pet) toast(`Drag ${q.name} to move them`)
    }
    const wheel = (e) => { e.preventDefault(); if (D.held) return D.spin(Math.sign(e.deltaY)); if (D.piece) return; const q = D.ray(e.clientX, e.clientY), t = -q.origin.y / q.direction.y; D.zoom(Math.exp(e.deltaY * 0.0012), t > 0 ? { x: q.origin.x + q.direction.x * t, z: q.origin.z + q.direction.z * t } : null) }
    const key = (e) => {
      if (e.target.closest?.('input, select') || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase()
      const F = doing.current, d = F.sel && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (F.sel) {
        if (d) { e.preventDefault(); return F.no(D.nudge1(...d)) } if (keys.of(e) === 'turn') return F.no(D.turn1()); if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return F.back() }
        if (e.key === 'Escape') { e.preventDefault(); return F.pick(null) }
      }
      if (['w', 'a', 's', 'd', 'q', 'e', '+', '=', '-', '_', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) { e.preventDefault(); held.add(k) } else if (keys.of(e) === 'turn') { if (F.small) D.turnIt(F.small); else D.spin() } else if (k === 't') D.swing(0, true)
      else if (e.key === 'Escape' && (F.small || F.shop)) { e.preventDefault(); F.pick(null); F.setShop(false) }
      else if (e.key === 'Escape' || keys.of(e) === 'doll') { e.preventDefault(); F.onClose() }
    }
    const off = listen([el, { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, contextmenu: (e) => e.preventDefault(), pointerleave: () => say(null) }], [window, { keydown: key, keyup: (e) => held.delete(e.key.toLowerCase()), blur: () => held.clear() }])
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { cancelAnimationFrame(id); off(); el.removeEventListener('wheel', wheel); D.let(); D.putDown() }
  }, [ready, D, toast, pick])
  if (!D) return null
  return (
    <section className="doll" role="dialog" aria-label="Arrange the house">
      <div ref={layer} className="doll-layer" />
      <span ref={tag} className="doll-tag" aria-hidden="true" />
      {ready && <>
        <header className="doll-top">
          <button type="button" className="btn primary" onClick={onClose}>Done</button>
          <div className="doll-room"><Do label="The room before" icon={ChevronLeft} onClick={() => room(-1)} /><h2 aria-live="polite">{r0(at)}</h2><Do label="The next room" icon={ChevronRight} onClick={() => room(1)} /></div>
          <span className="shop-coins" title="Play money"><Icon of={Coins} /> {money(coins)}<span className="sr-only"> of play money</span></span>
        </header>
        <div className="doll-pad" role="group" aria-label="Your view">
          <Do label="Zoom in" icon={Plus} onClick={() => D.near(0.72)} />
          <Do label="Zoom out" icon={Minus} onClick={() => D.near(1.38)} />
          <Do label="Turn the view left" icon={RotateCcw} onClick={() => D.swing(-Math.PI / 4)} />
          <Do label="Turn the view right" icon={RotateCw} onClick={() => D.swing(Math.PI / 4)} />
          <Do label="Straight down, or at a slant" icon={Layers} onClick={() => D.swing(0, true)} />
        </div>
        {(piece || small) && <div ref={bubble} className="doll-do" role="group" aria-label={cap(piece?.name ?? small.name)}>
          <span>{cap(piece?.name ?? small.name)}</span>
          <Do label="Turn it" icon={RotateCw} onClick={() => (piece ? no(D.turn1()) : D.turnIt(small))} />
          {piece && (piece.set ? <Do label="Put it back where it first stood" icon={Undo2} onClick={back} /> : <button type="button" className="round is-wide" onClick={back}>Sell for {money(piece.price)}</button>)}
          <Do label="Leave it here" icon={Check} onClick={() => pick(null)} />
          {dye && dyes(dye, world.decor.get(sel).d.color, (color) => setDecor((l) => l.map((d) => (d.id === sel ? { ...d, color } : d))))}
        </div>}
        {shop ? <div className="shop" role="group" aria-label="Buy furniture">
          <div className="shop-head">
            <Do label="The kind before" icon={ChevronLeft} onClick={() => page(-1)} /><h2 aria-live="polite">{KINDS.find(([id]) => id === kind)[1]}</h2><Do label="The next kind" icon={ChevronRight} onClick={() => page(1)} />
            <Do label="Close the shop" icon={X} onClick={() => setShop(false)} />
          </div>
          <div className="tiles">{SALE.filter(([, d]) => KINDS.find(([id]) => id === kind)[2](d)).map(([id, d]) => { const [k, make] = sold(id); return <button key={id} type="button" className={`tile ${coins < d.price ? 'is-dear' : ''}`} aria-pressed={want === id} onClick={() => choose(id)}><Snap id={k} make={make} /><span>{d.name}</span><b>{money(d.price)}</b></button> })}</div>
          {wanted && <div className="shop-one">
            <Snap key={want} id={sold(want, tint)[0]} make={sold(want, tint)[1]} />
            <div><h3>{wanted.name}</h3>{wanted.dye && dyes(wanted.dye, tint, setTint)}
              <button type="button" className="btn primary" disabled={coins < wanted.price} onClick={() => buy(want, tint)}>{coins < wanted.price ? `${money(wanted.price - coins)} short` : `Place it for ${money(wanted.price)}`}</button></div>
          </div>}
        </div>
          : <footer className="doll-foot">
            <button type="button" className="btn" onClick={() => { pick(null); setShop(true) }}><Icon of={Armchair} /> Buy furniture</button>
            <p>{coarse ? 'Drag anything to move it. Two fingers turn and zoom the view.' : 'Drag anything to move it. WASD moves the view, Q and E turn it, the wheel zooms.'}</p>
          </footer>}
      </>}
    </section>
  )
}
const r0 = (id) => { const n = ROOMS[id].name.replace(/^The /, ''); return n[0].toUpperCase() + n.slice(1) }
