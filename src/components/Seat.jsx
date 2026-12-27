import { useCallback, useEffect, useRef, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'
import { Actions, drag, grab, steers } from './Room'
import { DRINK, FOOD } from './Kitchen'
import { useApp } from '../app/AppProvider'
import { alarm, clock, hhmm, naps, nextAt } from '../services/clock'

const WORDS = { deskchair: 'At the desk', sofa: 'By the fire', windowseat: 'By the window', bed: 'Lying down', toilet: 'Sitting down', table: 'At the kitchen table', bench: 'On the bench', charpai: 'On the charpai', lookout: 'In the treetop', glade: 'In the clearing', pond: 'In the pond', tub: 'In the bath' }
const SOUND = { table: 'chair', deskchair: 'chair', tub: 'watering', pond: 'splash' }, UP = { tub: 'Get out', pond: 'Get out', toilet: 'Get up' }
/** Sitting down. Nothing on screen but a way to get up, whatever you brought with you, and the television if you can see it. */
export default function Seat({ id: seat, onClose, onKnit, onDesk, onUse, served, setServed }) {
  const id = seat === 'table2' ? 'table' : seat // the other side of the same table
  const { world, prompt } = useWorld()
  const [show, setShow] = useState(true)
  const [busy, setBusy] = useState(false)
  const [shut, setShut] = useState(false)
  const el = useRef(null), coarse = matchMedia('(pointer: coarse)').matches
  const meal = id === 'table' && world?.meal && served && DRINK[served.kind] ? served : null, bite = !meal && world?.hands.mouthful
  const screen = id === 'sofa' || id === 'bed', on = screen && Boolean(world?.isOn('tv')), fire = Boolean(world?.isOn('fire'))
  useEffect(() => {
    if (!world) return
    world.sit(seat); audio.play(SOUND[id] ?? 'sit', { dur: 1 })
    if (id === 'tub') goals.did('bath'); if (id === 'pond') goals.did('pond')
    return () => { world.stand(); if (id === 'toilet') { world.toggle('shattaf', false); setTimeout(() => world.toggle('lid', false), gone.current ? 3000 : 0) } if (id === 'table') world.toggle(seat === id ? 'chair' : 'chair2', true) }
  }, [world, id, seat])
  useEffect(() => { if (on) goals.did('watch', id) }, [on, id])
  useEffect(() => { if (id === 'sofa' && fire) goals.did('fireside') }, [id, fire])
  // what stands within reach of where you sit: point at it, and it can be picked up, eaten from, or put down again
  const list = world && !shut ? world.here() : [], near = list.find((t) => t.id === prompt), more = list.filter((t) => t.extra).slice(0, 4), name = (t) => world.label(t)
  const use = useRef(null); use.current = (t) => { if (!t) return false; world.press(); if (!t.now) world.touch(world.centre(t)); onUse(t); return true }
  const now = useRef(null); now.current = { near, more }
  const taste = async () => {
    if (busy) return
    setBusy(true)
    const left = Math.max(0, (meal.left ?? 1) - 0.2)
    await world.sip(() => { audio.play(FOOD.includes(meal.kind) ? 'bite' : 'sip'); setServed({ ...meal, left: left < 0.05 ? 0 : left }) })
    setBusy(false)
  }
  // up, lid down, and away it goes
  const gone = useRef(false), flush = async () => { gone.current = true; onClose(); await new Promise((ok) => setTimeout(ok, 350)); world.run('flush'); goals.did('flush'); setTimeout(() => world.hooks.say?.('Now wash your hands'), 2600) }
  const hose = async () => { const on = !world.isOn('shattaf-spray'); if (on) await world.toggle('shattaf', true); await world.toggle('shattaf-spray', on); if (!on) world.toggle('shattaf', false) }
  const loo = useRef(null); loo.current = id === 'toilet' ? { p: () => world.run('paper'), g: hose, f: flush } : id === 'tub' ? { f: () => world.run('duck') } : null
  const clear = () => { audio.play('set-down'); setServed(null) }
  const tv = useCallback((next) => { if (!world || !screen) return; if (next) { if (world.isOn('tv')) world.run('tv', next < 0 ? 'back' : undefined) } else world.toggle('tv') }, [world, screen])
  // eyes shut: the picture stops being drawn, and you go on hearing the house
  useEffect(() => {
    if (!world || !shut) return
    const t = setTimeout(() => { world.blind = true }, 1500), r = setTimeout(() => goals.did('rest', id), 6000)
    return () => { clearTimeout(t); clearTimeout(r); world.blind = false; world.wake() }
  }, [world, shut, id])
  // asleep: the eyes close, the clock goes on, and the light has changed by the time they open. The alarm wakes you if it comes first
  const { sleepTo, toast } = useApp(), [nap, setNap] = useState(false), night = useRef(0)
  useEffect(() => () => clearTimeout(night.current), [])
  const sleep = ([what, , at]) => {
    const a = alarm.get(), ring = a.on && nextAt(a.at) <= at, till = ring ? nextAt(a.at) : at, from = +clock.now()
    if (world.isOn('covers')) world.toggle('covers')
    setNap(false); setShut(true); clearTimeout(night.current)
    night.current = setTimeout(() => {
      sleepTo(till); if (!ring) goals.did('slept', what)
      night.current = setTimeout(() => { setShut(false); const h = Math.round((till - from) / 36e5); toast(`It’s ${hhmm()}. You slept ${h < 1 ? 'a little while' : h === 1 ? 'an hour' : `${h} hours`}`) }, 3000)
    }, 2200)
  }
  const pal = world?.pets.about(), pet = useRef(null); pet.current = pal && !shut ? () => (pal.by ? world.pets.stroke(pal) : world.pets.call(pal)) : null
  const eyes = useRef(null); eyes.current = () => setShut((v) => !v)
  const have = useRef(null); have.current = meal ? (meal.left > 0 ? taste : null) : bite ? () => world.hands.sip() : null
  // the words fade once you've stopped moving
  useEffect(() => {
    let t
    const wake = () => { setShow(true); clearTimeout(t); t = setTimeout(() => setShow(false), 3500) }
    wake()
    const key = (e) => {
      wake(); const k = e.key.toLowerCase(); if (e.repeat) return
      if (nap) { const l = naps(alarm.get()); if (+k > 0 && +k <= l.length) { e.preventDefault(); return sleep(l[k - 1]) } if (k === 'escape' || k === 'z') { e.preventDefault(); return setNap(false) } }
      if (k === 'z' && id === 'bed' && !shut) return setNap(true)
      if (k === 'c' || (shut && (k.length === 1 || k === 'escape' || k === 'enter'))) { e.preventDefault(); return eyes.current() }
      if (loo.current?.[k]) { e.preventDefault(); return void loo.current[k]() }
      if (k === 'p' && pet.current) return pet.current()
      if (k === 'k' && onKnit) return onKnit()
      if (k === 'r' && onDesk) return onDesk()
      if (k === 'b' && id === 'bed') return void world?.toggle('covers')
      if (k === 'f' && have.current) { e.preventDefault(); return void have.current() }
      if (k === 'f' && now.current.more[0]) { e.preventDefault(); return void use.current(now.current.more[0]) }
      if (k === 'e' && now.current.near) { e.preventDefault(); return void use.current(now.current.near) }
      if (k === 't') return tv(false); if (k === 'r') return tv(1); if (k === 'q') return tv(-1)
      if (['escape', 'w', 's', 'a', 'd', 'e'].includes(k)) { e.preventDefault(); onClose() }
    }
    window.addEventListener('pointermove', wake); window.addEventListener('keydown', key)
    return () => { clearTimeout(t); window.removeEventListener('pointermove', wake); window.removeEventListener('keydown', key) }
  }, [onClose, onKnit, onDesk, tv, shut, id, world, nap]) // eslint-disable-line react-hooks/exhaustive-deps
  // the mouse goes on steering, as it does on your feet; Esc gets up. Where that isn't possible, drag.
  useEffect(() => {
    if (!world) return
    const n = el.current
    let d = null, was = false, gone = false
    const down = (e) => { if (document.pointerLockElement === n) return void use.current(now.current.near); d = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; n.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse' && steers()) grab(n) }
    const move = (e) => { if (d && document.pointerLockElement !== n) { drag(world, e, e.clientX - d.x, e.clientY - d.y); Object.assign(d, { x: e.clientX, y: e.clientY }) } }, up = (e) => { const g = d; d = null; if (g && e.type === 'pointerup' && world.handy && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 7) use.current(world.pickAt(e.clientX, e.clientY)) }
    const turn = (e) => { if (document.pointerLockElement === n && Math.abs(e.movementX) < 260 && Math.abs(e.movementY) < 260) world.look(-e.movementX, world.invert ? e.movementY : -e.movementY) }
    const lock = () => { if (document.pointerLockElement === n) { was = true; d = null } else if (was && !gone) onClose() }
    n.addEventListener('pointerdown', down); n.addEventListener('pointermove', move); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up)
    document.addEventListener('mousemove', turn); document.addEventListener('pointerlockchange', lock)
    if (steers()) grab(n).then((ok) => { if (ok && gone && document.pointerLockElement === n) document.exitPointerLock() })
    return () => {
      gone = true
      n.removeEventListener('pointerdown', down)
      n.removeEventListener('pointermove', move)
      n.removeEventListener('pointerup', up)
      n.removeEventListener('pointercancel', up)
      document.removeEventListener('mousemove', turn)
      document.removeEventListener('pointerlockchange', lock)
      if (document.pointerLockElement === n) document.exitPointerLock()
    }
  }, [world, onClose])
  const K = ({ children }) => (coarse ? null : <kbd>{children}</kbd>)
  return (
    <section className="closeup" role="dialog" aria-label={WORDS[id]}>
      <div className="look" ref={el} />
      <div className={`lids ${shut ? 'is-shut' : ''}`} aria-hidden="true"><i /><i /></div>
      {world?.handy && !shut && <i className={`dot ${near ? 'is-on' : ''}`} aria-hidden="true" />}
      {world?.handy && !coarse && <Actions world={world} near={near} more={more} name={name} use={use.current} />}
      {nap && !shut && <div className="naps" role="group" aria-label="Sleep until">{naps(alarm.get()).map((n, i) => <button key={n[0]} type="button" className="btn" onClick={() => sleep(n)}><K>{i + 1}</K>{n[1]}<span className="note">{hhmm(n[2])}</span></button>)}</div>}
      <div className={`seated ${show || nap || meal || bite ? '' : 'is-away'}`} onFocus={() => setShow(true)}>
        {meal && (meal.left > 0 ? <button type="button" className="btn primary" disabled={busy} onClick={taste}><K>F</K>{DRINK[meal.kind].verb}</button> : <button type="button" className="btn primary" onClick={clear}>Clear it away</button>)}
        {coarse && near && <button type="button" className="btn primary" onClick={() => use.current(near)}>{name(near)}</button>}
        {coarse && !bite && more.map((t) => <button key={t.label} type="button" className="btn" onClick={() => use.current(t)}>{t.label}</button>)}
        {bite && coarse && <button type="button" className="btn primary" onClick={() => world.hands.sip()}><K>F</K>{bite}</button>}
        {id === 'toilet' && !shut && <><button type="button" className="btn primary" onClick={flush}><K>F</K>Flush</button><button type="button" className="btn" onClick={() => world.run('paper')}><K>P</K>Use the paper</button><button type="button" className="btn" onClick={hose}><K>G</K>{world?.isOn('shattaf-spray') ? 'Water off' : 'Hand shower'}</button></>}
        {id === 'tub' && !shut && <button type="button" className="btn" onClick={() => world.run('duck')}><K>F</K>{world?.tub?.duck.on ? 'Squeeze the duck' : 'Get the duck'}</button>}
        {onDesk && !shut && <button type="button" className="btn primary" onClick={onDesk}><K>R</K>Use the desk</button>}
        {screen && !shut && <button type="button" className={`btn ${on ? '' : 'primary'}`} onClick={() => tv(false)}><K>T</K>{on ? 'Turn it off' : 'Turn on the television'}</button>}
        {on && !shut && <><button type="button" className="btn" onClick={() => tv(-1)}><K>Q</K>Last view</button><button type="button" className="btn" onClick={() => tv(1)}><K>R</K>Next view</button></>}
        {id === 'bed' && !shut && <button type="button" className="btn" onClick={() => world.toggle('covers')}><K>B</K>{world?.isOn('covers') ? 'Pull up the blanket' : 'Throw off the blanket'}</button>}
        {pal && !shut && <button type="button" className="btn" onClick={() => pet.current()}><K>P</K>{pal.by ? 'Stroke' : 'Call'} {world.pets.name(pal.kind)}</button>}
        {onKnit && !shut && <button type="button" className="btn" onClick={onKnit}><K>K</K>{world?.knit.now ? 'Go on knitting' : 'Knit'}</button>}
        {id === 'bed' && !shut && <button type="button" className="btn primary" aria-expanded={nap} onClick={() => setNap(!nap)}><K>Z</K>{nap ? 'Not yet' : 'Sleep'}</button>}
        {id !== 'table' && <button type="button" className="btn" onClick={() => eyes.current()}><K>C</K>{shut ? 'Open your eyes' : 'Close your eyes'}</button>}
        <button type="button" className="btn" onClick={onClose} autoFocus><K>{near ? 'W' : 'E'}</K>{UP[id] ?? 'Get up'}</button>
      </div>
    </section>
  )
}
