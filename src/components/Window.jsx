import { useEffect, useRef, useState } from 'react'
import { Closeup } from './Shell'
import { Eraser } from 'lucide-react'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'
import { listen } from './listen'

const STEPS = [
  { n: 5, lines: ['Five things', 'you can see'], hint: 'Try for one you wouldn’t normally notice.' },
  { n: 4, lines: ['Four things', 'you can feel'], hint: 'Your feet on the floor counts. So does your sleeve.' },
  { n: 3, lines: ['Three things', 'you can hear'], hint: 'Near ones first, then further away.' },
  { n: 2, lines: ['Two things', 'you can smell'], hint: 'If there’s nothing, think of two you like.' },
  { n: 1, lines: ['One kind, true', 'thing about you'], hint: 'It can be small.' },
]
/** Breaks a sentence into lines that fit the pane. */
const wrap = (s) => {
  const out = []
  for (const w of s.trim().split(/\s+/).filter(Boolean)) { const l = out.at(-1); if (l && (l + ' ' + w).length <= 16) out[out.length - 1] = `${l} ${w}`; else out.push(w.slice(0, 20)) }
  return out.slice(0, 4)
}

/** The misted pane. Write on it with a finger or the keyboard, or let it lead you through noticing five things. */
export default function Window({ onClose }) {
  const [way, setWay] = useState('own'), { sky } = useApp()
  return way === 'own' && sky !== 'rain' ? <Markers onClose={onClose} /> : way === 'own' ? <Own onClose={onClose} onNotice={() => setWay('notice')} /> : <Notice onClose={onClose} onOwn={() => setWay('own')} />
}

function Own({ onClose, onNotice }) {
  const { world } = useWorld()
  const [text, setText] = useState(() => world?.marks?.lines.join(' ') ?? '')
  const [some, setSome] = useState(() => Boolean(world?.marked))
  const pad = useRef(null)
  useEffect(() => { if (some) goals.did('window') }, [some])
  useEffect(() => { if (!world) return; audio.ensure(); audio.play('breath-out', { dur: 1.2 }); world.mist0(true); return () => void world.mist0(false) }, [world])
  useEffect(() => {
    if (!world) return
    const el = pad.current; let id = null, last = 0
    const down = (e) => {
      if (id !== null || e.button > 0) return
      if (world.mark({ start: true, at: [e.clientX, e.clientY] })) { id = e.pointerId; el.setPointerCapture(id); setSome(true); document.activeElement?.blur?.(); audio.play('wipe-short') }
    }
    const move = (e) => {
      if (e.pointerId !== id) return
      for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) world.mark({ at: [q.clientX, q.clientY] })
      if (e.timeStamp - last > 260) { last = e.timeStamp; audio.play('wipe-short') }
    }
    const up = (e) => { if (e.pointerId === id) id = null }
    return listen([el, { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up }])
  }, [world])
  const type = (v) => { setText(v); world?.mark({ lines: wrap(v) }); setSome(Boolean(v.trim() || world?.marks?.strokes.length)) }
  return (
    <Closeup shot="window" dim={0.55} label="Write on the window" onClose={onClose} strip={
      <>
        <label className="grow"><span className="sr-only">Write on the window</span><input type="text" value={text} maxLength={52} placeholder="Draw on the glass, or type here" autoComplete="off" spellCheck={false} onChange={(e) => type(e.target.value)} /></label>
        <div className="row">
          <button type="button" className="btn" disabled={!some} onClick={() => { audio.play('wipe'); setText(''); setSome(false); world?.wipe() }}>Wipe it</button>
          <button type="button" className="btn" onClick={onNotice}>Notice five things</button>
          <button type="button" className="btn primary" onClick={onClose}>Done</button>
        </div>
      </>
    }>
      <div ref={pad} className="pad" aria-hidden="true" />
    </Closeup>
  )
}

const PENS = [['blue', '#2f6fb0'], ['red', '#c8402f'], ['yellow', '#e0a91e'], ['green', '#3f8a4c'], ['white', '#f4efe2']]
/** Dry glass, day or night: the markers from the jar on the sill, and a rubber. */
function Markers({ onClose }) {
  const { world } = useWorld()
  const [c, setC] = useState('blue'), [text, setText] = useState(() => world?.pens?.lines.join(' ') ?? ''), [some, setSome] = useState(() => Boolean(world?.pens))
  const pad = useRef(null), pen = useRef(c); pen.current = c
  useEffect(() => { if (some) goals.did('window') }, [some])
  useEffect(() => {
    if (!world) return
    const el = pad.current; let id = null, last = 0
    const down = (e) => { if (id !== null || e.button > 0) return; if (world.draw0({ start: true, at: [e.clientX, e.clientY], c: pen.current })) { id = e.pointerId; el.setPointerCapture(id); if (pen.current !== 'rub') setSome(true); else setText(''); document.activeElement?.blur?.(); audio.ensure(); audio.play('wipe-short') } }
    const move = (e) => {
      if (e.pointerId !== id) { if (id === null && e.pointerType === 'mouse') world.hold0([e.clientX, e.clientY], pen.current); return }
      for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) world.draw0({ at: [q.clientX, q.clientY], c: pen.current })
      if (e.timeStamp - last > 240) { last = e.timeStamp; audio.play('wipe-short') }
    }
    const up = (e) => { if (e.pointerId === id) { id = null; if (e.pointerType !== 'mouse') world.hold0(null) } }, off = listen([el, { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: () => id === null && world.hold0(null) }])
    return () => { off(); world.hold0(null) }
  }, [world])
  const words = (v, k) => { world?.draw0({ lines: wrap(v), c: k }); if (v.trim()) setSome(true) }
  return (
    <Closeup shot="window" dim={0.8} label="Draw on the window" onClose={onClose} strip={
      <>
        <div className="row pens" role="radiogroup" aria-label="Marker">
          {PENS.map(([k, col]) => <button key={k} type="button" role="radio" aria-checked={c === k} aria-label={k} style={{ '--pen': col }} onClick={() => { setC(k); audio.play('soft'); if (text.trim()) words(text, k) }} />)}
          <button type="button" role="radio" aria-checked={c === 'rub'} aria-label="Rubber" className="is-rub" onClick={() => { setC('rub'); audio.play('soft') }}><Eraser size={20} strokeWidth={1.75} /></button>
        </div>
        <label className="grow"><span className="sr-only">Write on the window</span><input type="text" value={text} maxLength={52} placeholder="Draw on the glass, or type here" autoComplete="off" spellCheck={false} onChange={(e) => { setText(e.target.value); words(e.target.value, c === 'rub' ? 'blue' : c) }} /></label>
        <div className="row">
          <button type="button" className="btn" disabled={!some} onClick={() => { audio.play('wipe'); setText(''); setSome(false); world?.clear0() }}>Clean it all off</button>
          <button type="button" className="btn primary" onClick={onClose}>Done</button>
        </div>
      </>
    }>
      <div ref={pad} className="pad" aria-hidden="true" />
    </Closeup>
  )
}

function Notice({ onClose, onOwn }) {
  const { world } = useWorld()
  const [i, setI] = useState(0)
  const [n, setN] = useState(0)
  const [paused, setPaused] = useState(false)
  const done = i >= STEPS.length, s = STEPS[i]
  useEffect(() => { world?.write(done ? ['There you are'] : STEPS[i].lines) }, [world, i, done])
  useEffect(() => () => void world?.mist0(false), [world])
  const next = () => { audio.play('wipe'); setN(0); setI((x) => x + 1) }
  const count = () => { audio.play('soft'); if (n + 1 >= s.n) next(); else setN(n + 1) }
  return (
    <Closeup shot="window" dim={0.55} label="Noticing, at the window" onClose={onClose} onEscape={onOwn} strip={
      done ? <><p>That’s all of it. Stay and watch the sky if you like.</p><div className="row"><button type="button" className="btn" onClick={() => {
        setI(0)
      }}>Again</button><button type="button" className="btn primary" onClick={onClose}>Done</button></div></>
        : paused ? <><p>Paused at {s.lines.join(' ').toLowerCase()}</p><div className="row"><button type="button" className="btn primary" onClick={() => setPaused(false)}>Continue</button></div></>
          : <>
              <p><span className="sr-only" role="status">{s.lines.join(' ')}. </span>{s.hint}</p>
              <div className="row">
                <button type="button" className="btn primary" onClick={count}>Got one</button>
                <span className="tally">{n} of {s.n}</span>
                <button type="button" className="btn" onClick={next}>Skip</button>
                <button type="button" className="btn" onClick={() => setPaused(true)}>Pause</button>
                <span className="note">Step {i + 1} of 5</span>
              </div>
            </>
    } />
  )
}
