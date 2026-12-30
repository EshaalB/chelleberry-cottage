import { useEffect, useRef, useState } from 'react'
import { Closeup, Check } from './Shell'
import { useWorld } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { alarm, clock, hhmm, nextAt } from '../services/clock'
import { point } from '../three/plan'

const beep = (world) => audio.play('alarm', world ? world.hear(point('living', [6.4, 2.82, 3.68]), 'living') : {})

/** The clock by the bed, close up: when it should ring. */
export default function Alarm({ onClose }) {
  const { world } = useWorld()
  const [a, setA] = useState(alarm.get), put = (p) => { const n = { ...a, ...p }; setA(n); alarm.set(n); audio.play('switch'); world?.wake() }
  return (
    <Closeup shot="alarm" dim={0.5} label="The alarm clock" onClose={onClose} side={
      <>
        <h2>{a.on ? `It rings at ${a.at}` : 'The alarm is off'}</h2>
        <label className="field">Ring at <input type="time" value={a.at} required onChange={(e) => e.target.value && put({ at: e.target.value, on: true })} /></label>
        <Check checked={a.on} onChange={(on) => put({ on })}>Alarm on</Check>
        <p>It rings every day at this time by the clock in the house, and it wakes you if you’re asleep in the bed.</p>
        <div className="row"><button type="button" className="btn" onClick={() => { audio.ensure(); beep(world) }}>Hear it</button></div>
        <p className="note">It can only ring while the game is open.</p>
      </>
    } />
  )
}

/** Rings when it is time, wherever you are in the house, until you turn it off or a minute has gone. */
export function Bell({ busy }) {
  const { world } = useWorld()
  const [on, setOn] = useState(false), again = useRef(null)
  useEffect(() => {
    let last = +clock.now()
    const look = () => {
      const t = +clock.now(), a = alarm.get()
      if (t > last && ((a.on && +nextAt(a.at, new Date(last)) <= t) || (again.current && again.current <= t))) { again.current = null; setOn(true) }
      last = t
    }
    const t = setInterval(look, 1000), off = clock.subscribe(look)
    return () => { clearInterval(t); off() }
  }, [])
  useEffect(() => { if (busy) setOn(false) }, [busy]) // you are at the clock itself
  useEffect(() => {
    if (!on) return
    const face = world?.alarm?.userData; if (face) face.rings = true
    beep(world); const t = setInterval(() => { beep(world); face?.tell(); world?.wake() }, 1500), end = setTimeout(() => setOn(false), 60000)
    const key = (e) => { const k = e.key.toLowerCase(); if (k !== 'enter' && k !== 'z') return; e.preventDefault(); e.stopImmediatePropagation(); if (k === 'z') again.current = +clock.now() + 6e5; setOn(false) }
    window.addEventListener('keydown', key, true)
    return () => { clearInterval(t); clearTimeout(end); window.removeEventListener('keydown', key, true); if (face) { face.rings = false; face.tell(); world.wake() } }
  }, [on, world])
  if (!on) return null
  const keys = !matchMedia('(pointer: coarse)').matches
  return (
    <div className="ring" role="alertdialog" aria-label="The alarm is ringing">
      <p>It’s {hhmm()}</p>
      <button type="button" className="btn primary" onClick={() => setOn(false)}>{keys && <kbd>Enter</kbd>}Turn it off</button>
      <button type="button" className="btn" onClick={() => { again.current = +clock.now() + 6e5; setOn(false) }}>{keys && <kbd>Z</kbd>}Ten more minutes</button>
    </div>
  )
}
