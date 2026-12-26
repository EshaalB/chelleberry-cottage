import { useEffect, useRef, useState } from 'react'
import { Closeup } from './Shell'
import { useWorld } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { KINDS, LAP, MAKES, YARN } from '../three/knit'
import { listen } from './listen'

const Pick = ({ label, all, value, onPick }) => <div className="picks" role="group" aria-label={label}>{all.map(([id, name]) => <button key={id} type="button" className="btn" aria-pressed={value === id} onClick={() => onPick(id)}>{name}</button>)}</div>

/** Sit in the window, in bed or by the fire with some wool. Press for a stitch, hold for more. */
export default function Knit({ onClose, at = 'knit' }) {
  const { world } = useWorld(), knit = world?.knit
  const [, draw] = useState(0), [what, setWhat] = useState('scarf'), [kind, setKind] = useState('plain'), [yarn, setYarn] = useState('Sage'), [sure, setSure] = useState(false)
  const again = () => draw((n) => n + 1), hold = useRef(false), run = useRef(false), since = useRef(0)
  const now = knit?.now
  useEffect(() => { if (!knit) return; knit.lap = at; knit.show(); again(); return () => { hold.current = false; knit.hide(); world.keep() } }, [knit, world, at])
  // a press is always one stitch, however short; held down it goes on, and finds its pace after a moment
  const go = async () => {
    hold.current = true; since.current = performance.now(); setSure(false); audio.ensure(); if (run.current) return
    run.current = true
    try { do { const r = await knit.stitch(performance.now() - since.current > 900); if (!r) break; again() } while (hold.current) } finally { run.current = false }
  }
  const stop = () => { hold.current = false }
  const latest = useRef(go); latest.current = go
  useEffect(() => listen([window, {
    keydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && knit?.now && !e.target.closest?.('button:not(.is-stitch)')) { e.preventDefault(); if (!e.repeat) latest.current() } },
    keyup: (e) => { if (e.key === ' ' || e.key === 'Enter') stop() }, blur: stop,
  }]), [knit])
  const cast = () => { audio.ensure(); knit.start(what, kind, yarn); again() }
  const wool = (id) => { setYarn(id); if (knit.now) { knit.yarn(id); again() } }
  const finish = () => { const name = MAKES[knit.now.what].name.toLowerCase(); if (knit.off()) { world.hooks.say?.(`A ${name}. It’s ${LAP[at][2]}`); again() } }
  const drop = () => { if (!sure) return setSure(true); setSure(false); knit.drop(); again() }
  const colours = <div className="swatches" role="group" aria-label="Wool">{Object.entries(YARN).map(([id, c]) => <button key={id} type="button" aria-label={id} title={id} aria-pressed={(now?.yarn ?? yarn) === id} style={{ background: c }} onClick={() => wool(id)} />)}</div>
  return (
    <Closeup shot={at} dim={0.6} label="Knitting" onClose={onClose} strip={!knit ? null : now ? <>
      <p role="status">{MAKES[now.what].name}, row {now.rows.length + 1}{now.rows.length < MAKES[now.what].rows ? ` of ${MAKES[now.what].rows}` : ', as long as you like'}</p>
      {colours}
      <div className="row">
        <button type="button" className="btn primary is-stitch" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); go() }} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}>Hold to knit</button>
        <button type="button" className="btn" onClick={() => { knit.unpick(); again() }} disabled={!now.at && !now.rows.length}>Unpick a row</button>
        {knit.can && <button type="button" className="btn" onClick={finish}>Cast off</button>}
        <button type="button" className="btn" onClick={drop} onBlur={() => setSure(false)}>{sure ? 'Unravel all of it?' : 'Start again'}</button>
      </div></> : <>
      <Pick label="What to knit" all={Object.entries(MAKES).map(([id, m]) => [id, m.name])} value={what} onPick={setWhat} />
      <Pick label="Stitch" all={Object.entries(KINDS).map(([id, [n]]) => [id, n])} value={kind} onPick={setKind} />
      {colours}
      <button type="button" className="btn primary" onClick={cast}>Cast on</button></>} />
  )
}
