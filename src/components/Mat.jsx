import { useCallback, useEffect, useRef, useState } from 'react'
import { Closeup, Check } from './Shell'
import { useWorld } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'

// each step: what to do, how many seconds, how far in it ends (0 to 1), its sound, and what your body does
const PATTERNS = {
  box: { name: 'Box', about: 'In, hold, out, hold. Four seconds each.', phases: [['Breathe in', 4, 1, 'breath-in'], ['Hold', 4, 1, 'breath-hold'], ['Breathe out', 4, 0, 'breath-out'], ['Hold', 4, 0, 'breath-hold']] },
  long: { name: '4-7-8', about: 'In for four, hold for seven, out for eight.', phases: [['Breathe in', 4, 1, 'breath-in'], ['Hold', 7, 1, 'breath-hold'], ['Breathe out', 8, 0, 'breath-out']] },
  sigh: { name: 'Double sigh', about: 'A breath in, a small top-up, then a long breath out.', phases: [['Breathe in', 2.5, 0.8, 'breath-in'], ['A little more', 1, 1, 'breath-in'], ['Breathe out', 6, 0, 'breath-out']] },
  stretch: { name: 'Stretch', about: 'Arms up, a reach forward, a turn to each side. Move along with the hands you see, only as far as is easy.', phases: [
    ['Breathe in, arms up', 4, 1, 'breath-in', 'up'], ['Breathe out, arms down', 5, 0, 'breath-out', 'up'],
    ['Breathe in, sit tall', 3, 0, 'breath-in', 'fold'], ['Breathe out, reach forward', 5, 1, 'breath-out', 'fold'], ['Stay there', 5, 1, 'breath-hold', 'fold'], ['Breathe in, come back up', 4, 0, 'breath-in', 'fold'],
    ['Breathe out, turn right', 4, 1, 'breath-out', 'right'], ['Breathe in, back to the middle', 4, 0, 'breath-in', 'right'], ['Breathe out, turn left', 4, 1, 'breath-out', 'left'], ['Breathe in, back to the middle', 4, 0, 'breath-in', 'left']] },
}

/** The mat outside: sit down, and breathe or stretch in time. */
export default function Mat({ onClose }) {
  const { world } = useWorld()
  const [pat, setPat] = useState('box')
  const [state, setState] = useState('idle')
  const [phase, setPhase] = useState(0)
  const [left, setLeft] = useState(0)
  const [cues, setCues] = useState(true)
  const cueRef = useRef(cues)
  cueRef.current = cues
  const c = useRef({ i: 0, t: 0, from: 0, last: 0 })
  const raf = useRef(0)
  const P = PATTERNS[pat].phases
  useEffect(() => { if (!world) return; world.sit('mat'); audio.play('sit', { dur: 1 }); return () => { world.body.act = null; world.stand() } }, [world])

  const begin = useCallback((i) => { setPhase(i); if (cueRef.current) audio.play(P[i][3], { dur: P[i][1] }) }, [P])
  const loop = useCallback((now) => {
    const k = c.current
    k.t += Math.min(0.25, (now - k.last) / 1000); k.last = now
    if (k.t >= P[k.i][1]) { k.t -= P[k.i][1]; k.from = P[k.i][2]; k.i = (k.i + 1) % P.length; if (P[k.i][3] === 'breath-in' && P[(k.i || P.length) - 1][3] !== 'breath-in') goals.did('breath'); begin(k.i) }
    const q = Math.min(1, k.t / P[k.i][1]), e = 0.5 - Math.cos(Math.PI * q) / 2
    if (world) { world.body.act = { kind: 'stretch', t: 0, pose: P[k.i][4] ?? 'still', k: k.from + (P[k.i][2] - k.from) * e }; world.wake() }
    setLeft(Math.ceil(P[k.i][1] - k.t))
    raf.current = requestAnimationFrame(loop)
  }, [P, begin, world])
  const stop = useCallback(() => { cancelAnimationFrame(raf.current); setState('idle'); if (world?.body.act?.kind === 'stretch') { world.body.act = null; world.wake() } }, [world])
  const start = () => {
    audio.ensure()
    if (state === 'idle') { c.current = { i: 0, t: 0, from: 0, last: 0 }; begin(0) }
    c.current.last = performance.now()
    setState('running')
    raf.current = requestAnimationFrame(loop)
  }
  useEffect(() => stop, [stop, pat])

  return (
    <Closeup keep label="On the mat" back="Get up" onClose={onClose} side={
      <>
        <h2 aria-live="polite">{state === 'idle' ? 'On the mat' : state === 'paused' ? 'Paused' : P[phase][0]}</h2>
        {state !== 'idle' && <p className="count" aria-hidden="true">{left}</p>}
        {state === 'idle' && <>
          <div className="tabs" role="radiogroup" aria-label="What to do">{Object.entries(PATTERNS).map(([id, p]) => <button key={id} type="button" role="radio" aria-checked={pat === id} onClick={() => setPat(id)}>{p.name}</button>)}</div>
          <p>{PATTERNS[pat].about}</p>
        </>}
        <div className="row">
          {state === 'running' ? <button type="button" className="btn" onClick={() => {
            cancelAnimationFrame(raf.current)
            setState('paused')
          }}>Pause</button> : <button type="button" className="btn primary" onClick={start}>{state === 'paused' ? 'Continue' : 'Start'}</button>}
          {state !== 'idle' && <button type="button" className="btn" onClick={stop}>Stop</button>}
        </div>
        {state === 'idle' && <>
          <Check checked={cues} onChange={setCues}>Hear the breath</Check>
          <p className="note">Stop if you feel dizzy.</p>
        </>}
      </>
    } />
  )
}
