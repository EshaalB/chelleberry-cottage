import { useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, Volume2, VolumeX } from 'lucide-react'
import Settings, { Card, Pick } from './Settings'
import { Goals } from './Menu'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import Logo from './Logo'
import { SKIES, TIMES } from '../content/weather'
import { audio } from '../services/audio'
import { options, PRESETS, SKINS, TONES } from '../services/options'
import { settings } from '../services/storage'
import { useAudio } from '../hooks/useAudio'
import { useOptions } from '../hooks/useOptions'

/** Two branches close to your face, out of focus, so the cottage sits further back. They are only a picture. */
const LEAF = 'M0 0C12 -17 40 -20 74 2C44 18 16 16 0 0Z'
const Branch = ({ n, at }) => <svg className={'near ' + at} viewBox="0 0 400 400" aria-hidden="true">
  <path d="M-20 40Q170 60 330 190" fill="none" stroke="#33463f" strokeWidth="6" />
  {Array.from({ length: n }, (_, i) => { const t = (i + 0.4) / n, x = -20 * (1 - t) ** 2 + 340 * t * (1 - t) + 330 * t * t, y = 40 * (1 - t) ** 2 + 120 * t * (1 - t) + 190 * t * t, s = 1.5 - t * 0.55 + (i % 3) * 0.16, lie = 8 + t * 42
    return <path key={i} d={LEAF} fill={['#2b4d40', '#35593f', '#264743', '#416945', '#2f5340'][i % 5]} transform={`translate(${x} ${y}) rotate(${lie + (i === n - 1 ? 0 : (i % 2 ? -1 : 1) * (38 + (i * 37) % 26))}) scale(${s})`} /> })}
</svg>
const WALK = [['garden', 'Garden'], ['living', 'Living room'], ['kitchen', 'Kitchen']]

/** The cottage from its garden, and what you may want before you go in. */
export default function Start({ onStart }) {
  const { world, failed, progress, started, begin } = useWorld()
  const { status, time, sky, setSky, when, setWhen } = useApp(), sound = useAudio()
  const [page, setPage] = useState(null), [to, setTo] = useState(() => { const at = settings.get('start-at', 'garden'); return WALK.some(([id]) => id === at) ? at : 'garden' })
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  const [who, setWho] = useState(false), s = useOptions()
  const btn = useRef(null)
  const ready = status === 'ready' && Boolean(world?.rooms[to]?.ready), view = Boolean(world?.rooms.garden?.ready) // only where you begin has to be there: the rest is put together behind the shut door
  const [wait, setWait] = useState(false), [level, setLevel] = useState('auto')
  const enter = () => { begin(level); setWait(true) }
  const cut = (name) => { world.go(name); world.blend = null } // another place: there at once, not through the wall
  useEffect(() => { if (!world) return; world.outside(); return () => cut(null) }, [world])
  useEffect(() => { if (wait && ready) { world.hurry = false; onStart(to) } }, [wait, ready])
  useEffect(() => { if (view) cut('home') }, [view])
  useEffect(() => { world?.setMode(time, sky, true) }, [world, time, sky])
  useEffect(() => { if (!page && !who) btn.current?.focus({ preventScroll: true }) }, [page, who])
  useEffect(() => { const f = () => setFull(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  const link = (id, name) => <button type="button" onClick={() => { audio.ensure(); audio.play('soft'); setPage(id) }}><span>{name}</span></button>
  return (
    <main className={`start is-${time} ${view ? 'has-view' : ''}`}>
      <Branch n={20} at="left" /><Branch n={20} at="right" />
      {who ? <form className="who" onSubmit={(e) => { e.preventDefault(); enter() }}>
        <h2>Who’s home?</h2>
        <p>These are the hands and arms you’ll see.</p>
        <fieldset><legend>You are</legend><div className="who-row">{[['woman', 'A woman'], ['man', 'A man']].map(([id, n]) => <label key={id} className="who-pick"><input type="radio" name="build" value={id} required checked={s.build === id} onChange={() => options.set({ build: id })} /><span>{n}</span></label>)}</div></fieldset>
        <fieldset><legend>Skin</legend><div className="who-row">{SKINS.map((c, i) => <label key={c} className="who-tone"><input type="radio" name="skin" value={i} aria-label={TONES[i]} checked={s.skin === i} onChange={() => options.set({ skin: i })} /><span style={{ background: c }} /></label>)}</div></fieldset>
        <button type="submit" className="enter" disabled={!s.build} aria-busy={wait}><span>{wait ? 'Opening the door' : 'Come in'}</span></button>
        <small>Kept on this device. Change it in the menu, under You.</small>
      </form> : <>
        <header><Logo /><p>The world can wait. You’re home.</p></header>
        {failed && <div role="alert">The house couldn’t load. <button className="btn" onClick={() => { options.preset('lightest'); window.location.reload() }}>Retry on Lightest</button></div>}
        <nav className="titles" aria-label="Start">
          <button ref={btn} type="button" onClick={() => { audio.ensure(); if (s.build) enter(); else { begin(level); setWho(true) } }}><span>{wait ? 'Opening the door' : 'Start'}</span></button>
          {link('goals', 'Goals')}{link('day', 'Time and weather')}{link('controls', 'How to play')}{link('settings', 'Settings')}
          {!started && <label className="level"><span>Graphics for this device</span><select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="auto">Automatic</option>{Object.entries(PRESETS).map(([id, p]) => <option key={id} value={id}>{p.name}: {p.note}</option>)}
          </select></label>}
        </nav>
        <div className="start-top">
          <button type="button" className="tile" aria-label={sound.muted ? 'Turn the sound on' : 'Turn the sound off'} title={sound.muted ? 'Sound is off' : 'Sound is on'} onClick={() => { audio.ensure(); audio.toggleMute() }}>{sound.muted ? <VolumeX size={22} /> : <Volume2 size={22} />}</button>
          {document.fullscreenEnabled && <button type="button" className="tile" aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen' : 'Full screen'} onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>{full ? <Minimize size={22} /> : <Maximize size={22} />}</button>}
        </div>
      </>}
      {started && !failed && !ready && status === 'ready' && <div className="loading">
        <progress max="1" value={progress.k} aria-label="Getting the house ready" />
        <p><b>{Math.floor(progress.k * 100)}%</b><span>{progress.what}</span></p>
        {wait && s.preset !== 'lightest' && <button type="button" className="btn retry-light" onClick={() => { options.preset('lightest'); window.location.reload() }}>Restart on Lightest</button>}
      </div>}
      {page && <Settings first={page} onClose={() => setPage(null)} more={[
        { id: 'goals', name: 'Goals', hint: 'Things to do today', node: <Goals /> },
        { id: 'day', name: 'Time and weather', hint: 'What it is like outside, and where you begin', rows: true, node: <Card title="When you go in">
          <Pick label="Time of day" value={when} list={TIMES} onChange={(v) => { audio.ensure(); setWhen(v) }} />
          <Pick label="Weather" value={sky} list={SKIES} onChange={(v) => { audio.ensure(); setSky(v) }} />
          <Pick label="Begin at" value={to} list={WALK} onChange={(v) => { setTo(v); settings.set('start-at', v) }} />
        </Card> },
      ]} />}
    </main>
  )
}
