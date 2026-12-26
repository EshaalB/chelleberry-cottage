import { useCallback, useEffect, useRef, useState } from 'react'
import { Closeup, Check } from './Shell'
import { useWorld } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'

const PATTERNS = {
  box: { name: 'Box', about: 'In, hold, out, hold. Four seconds each.', phases: [['Breathe in', 4, 1, 'breath-in'], ['Hold', 4, 1, 'breath-hold'], ['Breathe out', 4, 0, 'breath-out'], ['Hold', 4, 0, 'breath-hold']] },
  long: { name: '4-7-8', about: 'In for four, hold for seven, out for eight. Good before sleep.', phases: [['Breathe in', 4, 1, 'breath-in'], ['Hold', 7, 1, 'breath-hold'], ['Breathe out', 8, 0, 'breath-out']] },
  sigh: { name: 'Double sigh', about: 'A breath in, a small top-up, then a long breath out. Quick to do when you’re tense.', phases: [['Breathe in', 2.5, 0.8, 'breath-in'], ['A little more', 1, 1, 'breath-in'], ['Breathe out', 6, 0, 'breath-out']] },
}

export default function Lantern({ onClose }) {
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

  const begin = useCallback((i) => { setPhase(i); if (cueRef.current) audio.play(P[i][3], { dur: P[i][1] }) }, [P])
  const loop = useCallback((now) => {
    const k = c.current
    k.t += Math.min(0.25, (now - k.last) / 1000); k.last = now
    if (k.t >= P[k.i][1]) { k.t -= P[k.i][1]; k.from = P[k.i][2]; k.i = (k.i + 1) % P.length; if (!k.i) goals.did('breath'); begin(k.i) }
    const q = Math.min(1, k.t / P[k.i][1]), e = 0.5 - Math.cos(Math.PI * q) / 2
    if (world) { world.breath = k.from + (P[k.i][2] - k.from) * e; world.wake() }
    setLeft(Math.ceil(P[k.i][1] - k.t))
    raf.current = requestAnimationFrame(loop)
  }, [P, begin, world])
  const stop = useCallback(() => { cancelAnimationFrame(raf.current); setState('idle'); if (world) world.breath = 0.45 }, [world])
  const start = () => {
    audio.ensure()
    if (state === 'idle') { c.current = { i: 0, t: 0, from: 0.15, last: 0 }; begin(0) }
    c.current.last = performance.now()
    setState('running')
    raf.current = requestAnimationFrame(loop)
  }
  useEffect(() => stop, [stop, pat])

  return (
    <Closeup shot="lantern" dim={0.22} label="Breathing with the lantern" onClose={onClose} side={
      <>
        <h2 aria-live="polite">{state === 'idle' ? 'Breathe with the flame' : state === 'paused' ? 'Paused' : P[phase][0]}</h2>
        {state !== 'idle' && <p className="count" aria-hidden="true">{left}</p>}
        <div className="tabs" role="radiogroup" aria-label="Pattern">{Object.entries(PATTERNS).map(([id, p]) => <button key={id} type="button" role="radio" aria-checked={pat === id} onClick={() => setPat(id)}>{p.name}</button>)}</div>
        <p>{PATTERNS[pat].about}</p>
        <div className="row">
          {state === 'running' ? <button type="button" className="btn" onClick={() => {
            cancelAnimationFrame(raf.current)
            setState('paused')
          }}>Pause</button> : <button type="button" className="btn primary" onClick={start}>{state === 'paused' ? 'Continue' : 'Start'}</button>}
          {state !== 'idle' && <button type="button" className="btn" onClick={stop}>Stop</button>}
        </div>
        <Check checked={cues} onChange={setCues}>Hear the breath</Check>
        <p className="note">Stop if you feel dizzy or uncomfortable, and breathe normally.</p>
      </>
    } />
  )
}
