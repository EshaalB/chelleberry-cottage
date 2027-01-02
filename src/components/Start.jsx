import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Settings, { Card, Pick, You } from './Settings'
import { takeShots } from './Menu'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { SKIES, TIMES } from '../content/weather'
import { audio } from '../services/audio'
import { options, SKINS, TONES } from '../services/options'
import { settings } from '../services/storage'
import { useOptions } from '../hooks/useOptions'
import { APP_NAME } from '../content/personal'

const WALK = [['garden', 'Garden'], ['living', 'Living room'], ['kitchen', 'Kitchen']]

/** The house at three times of day, photographed in the game (tools/title.js): a picture costs nothing to show, and the real one is built out of sight behind it. */
const PICS = import.meta.glob('../assets/title/*.webp', { eager: true, query: '?url', import: 'default' }), pic = (t, form) => PICS[`../assets/title/${t}-${form}.webp`]
let seen = false // coming back from the game there is nothing to wait for
const DOING = ['Opening the curtains', 'Putting the kettle out', 'Letting the grass grow', 'Lighting the lamps']
/** One lit window in the dark, warming from the sill up as the house is built. Done, its four panes open outwards into the picture behind. */
function Loading({ k, failed, gone }) {
  const [slow, setSlow] = useState(false), [, turned] = useState(0)
  useEffect(() => { setSlow(false); if (gone) return; const t = setTimeout(() => setSlow(true), 15000); return () => clearTimeout(t) }, [gone])
  useEffect(() => { const f = () => turned((n) => n + 1); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const light = () => { options.preset('low'); window.location.reload() }
  // over the window of the house in the wide picture (1440 by 810, kept 72% along); in the middle when the screen is upright
  const W = window.innerWidth, H = window.innerHeight, s = Math.max(W / 1440, H / 810), wide = W > H, cx = wide ? (W - 1440 * s) * 0.72 + 1098 * s : W / 2, cy = wide ? (H - 810 * s) / 2 + 470 * s : H * 0.56
  const p = Math.max(20, Math.min(W, H) * 0.045), g = p * 0.18, [count, setCount] = useState(0), goal = useRef(0); goal.current = k
  useEffect(() => { if (gone || failed) return; const t = setInterval(() => setCount((n) => Math.max(n, Math.min(goal.current >= 1 ? 1 : 0.99, goal.current + 0.12, n + Math.max(0.002, Math.min(0.012, (goal.current - n) * 0.08))))), 100); return () => clearInterval(t) }, [gone, failed])
  const done = gone ? 1 : count, tall = 2 * p + g
  const panes = (gone ? [[0, 0, cx, cy], [cx, 0, W - cx, cy], [0, cy, cx, H - cy], [cx, cy, W - cx, H - cy]] : [[cx - p - g / 2, cy - p - g / 2], [cx + g / 2, cy - p - g / 2], [cx - p - g / 2, cy + g / 2], [cx + g / 2, cy + g / 2]].map((q) => [...q, p, p]))
    .map(([x, y, w, h]) => ({ x: `${x}px`, y: `${y}px`, width: `${w + 0.6}px`, height: `${h + 0.6}px` }))
  return (
    <div className={`load ${gone ? 'is-gone' : ''}`} aria-hidden={gone} inert={gone ? '' : undefined}>
      <svg className="veil" aria-hidden="true">
        <defs>
          <mask id="veil-open" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="#fff" />{panes.map((r, i) => <rect key={i} fill="#000" style={r} />)}</mask>
          <linearGradient id="veil-warm" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe6b8" /><stop offset="1" stopColor="#f0a85c" /></linearGradient>
          <clipPath id="veil-rise"><rect x="0" width="100%" style={{ y: `${cy + tall / 2 - tall * done}px`, height: `${tall * done}px` }} /></clipPath>
        </defs>
        <rect className="veil-dark" width="100%" height="100%" mask="url(#veil-open)" />
        <g className="veil-glow" fill="url(#veil-warm)" clipPath={gone ? undefined : 'url(#veil-rise)'}>{panes.map((r, i) => <rect key={i} style={r} />)}</g>
      </svg>
      {failed ? <div role="alert"><p>The house couldn’t load.</p><button type="button" className="btn" onClick={light}>Try lighter graphics</button></div>
        : <div className="load-at"><p role="progressbar" aria-label="Getting the house ready" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)}><b>{Math.round(done * 100)}%</b> {done >= 1 ? 'Come in' : DOING[Math.floor(done * DOING.length)]}</p>
          <i className="load-run" aria-hidden="true" />
          {slow && !gone && options.s.preset !== 'low' && <button type="button" className="btn" onClick={light}>Taking long? Use lighter graphics</button>}</div>}
    </div>
  )
}

/** A short loading, then a picture of the cottage with its name and a few words to choose from. Play pressed before the house stands, the loading comes back until it does. */
export default function Start({ onStart }) {
  const { world, failed, progress, begin } = useWorld()
  const { status, time, sky, setSky, when, setWhen, calm } = useApp()
  const [page, setPage] = useState(null), [to, setTo] = useState(() => { const at = settings.get('start-at', 'garden'); return WALK.some(([id]) => id === at) ? at : 'garden' })
  const [who, setWho] = useState(false), s = useOptions()
  const btn = useRef(null)
  const ready = status === 'ready' && Boolean(world?.rooms[to]?.ready && world.rooms.hall?.ready) // where you begin, and the first room behind the door: the rest is built behind drawn curtains
  const full = { living: 0.63, kitchen: 0.8 }[to] ?? 0.45 // how much of the whole house that is
  const [wait, setWait] = useState(false), [got, setGot] = useState(seen), [shown, setShown] = useState(seen)
  useEffect(() => begin('auto'), []) // the first visit too: the house is put up while you look at its picture
  useEffect(() => { import('zzfx') }, []) // the button sound's maker takes most of a second to wake: better here than on your first press
  useEffect(() => { if (!world) return; world.outside(); world.go(null); world.blend = null; world.paused = true; return () => { world.paused = false } }, [world])
  useEffect(() => { if (world) world.rush = wait }, [world, wait]) // someone is waiting at the door: longer turns
  useEffect(() => { if (!got || !(ready || failed) || shown) return; const t = setTimeout(() => { seen = true; setShown(true) }, Math.max(250, 1400 - performance.now())); return () => clearTimeout(t) }, [got, ready, failed, shown]) // one wait, here: the title comes when the house behind it stands
  useEffect(() => { world?.setMode(time, sky, true) }, [world, time, sky])
  useEffect(() => { if (shown && !page && !who) btn.current?.focus({ preventScroll: true, focusVisible: false }) }, [shown, page, who])
  useEffect(() => {
    if (!wait || !ready) return
    // the real house draws itself once behind the picture, then the picture melts into it
    world.shut = !world.whole; world.paused = false; const t = setTimeout(() => { const go = () => onStart(to); document.startViewTransition ? document.startViewTransition(() => flushSync(go)) : go() }, 120)
    return () => clearTimeout(t)
  }, [wait, ready])
  // as soon as the rooms they are photographed in stand; nothing tells us when, so look once a second
  useEffect(() => { if (!world) return; const t = setInterval(() => { if (world.rooms.living?.ready && world.pets && world.birds) { clearInterval(t); takeShots(world) } }, 1000); return () => clearInterval(t) }, [world])
  const press = () => { if (wait) return; audio.ensure(); if (s.build) setWait(true); else setWho(true) }, busy = !shown || failed || (wait && !ready)
  return (
    <main className={`start is-${time} ${calm ? 'is-calm' : ''}`}>
      <picture className="title-pic" aria-hidden="true"><source media="(max-aspect-ratio: 3/5)" srcSet={pic(time, 'tall')} /><source media="(max-aspect-ratio: 1/1)" srcSet={pic(time, 'mid')} /><img src={pic(time, 'wide')} alt="" onLoad={() => setGot(true)} onError={() => setGot(true)} /></picture>
      <Loading k={Math.min(1, progress.k / full)} failed={failed} gone={!busy} />
      {!shown ? null : who ? <form className="who" onSubmit={(e) => { e.preventDefault(); setWait(true) }}>
        <h2>Who’s home?</h2>
        <p>These are the hands and arms you’ll see.</p>
        <fieldset><legend>You are</legend><div className="who-row">{[['woman', 'A woman'], ['man', 'A man']].map(([id, n]) => <label key={id} className="who-pick"><input type="radio" name="build" value={id} required checked={s.build === id} onChange={() => options.set({ build: id })} /><span>{n}</span></label>)}</div></fieldset>
        <fieldset><legend>Skin</legend><div className="who-row">{SKINS.map((c, i) => <label key={c} className="who-tone"><input type="radio" name="skin" value={i} aria-label={TONES[i]} checked={s.skin === i} onChange={() => options.set({ skin: i })} /><span style={{ background: c }} /></label>)}</div></fieldset>
        <button type="submit" className="enter" disabled={!s.build} aria-busy={wait}><span>{wait ? 'Opening the door' : 'Come in'}</span></button>
        <small>Kept on this device. Change it in the menu, under Customize.</small>
      </form> : <div className="home">
        <h1>{APP_NAME}</h1>
        <p className="tag">The world can wait. You’re home.</p>
        <nav className="words" aria-label="Start">
          <button ref={btn} type="button" className="is-main" aria-busy={wait} onClick={press}>Play</button>
          {[['custom', 'Customize'], ['settings', 'Settings'], ['controls', 'Controls']].map(([id, n]) => <button key={id} type="button" onClick={() => { audio.ensure(); audio.play('soft'); setPage(id) }}>{n}</button>)}
        </nav>
      </div>}
      {page === 'custom' && <Settings title="Customize" onClose={() => setPage(null)} tabs={[
        { id: 'you', name: 'You', node: <You /> },
        { id: 'day', name: 'Weather', rows: true, node: <Card>
          <Pick label="Time of day" value={when} list={TIMES} onChange={(v) => { audio.ensure(); setWhen(v) }} />
          <Pick label="Sky" value={sky} list={SKIES} onChange={(v) => { audio.ensure(); setSky(v) }} />
          <Pick label="Begin at" value={to} list={WALK} onChange={(v) => { setTo(v); settings.set('start-at', v) }} />
        </Card> },
      ]} />}
      {page === 'settings' && <Settings onClose={() => setPage(null)} />}
      {page === 'controls' && <Settings only="controls" title="Controls" onClose={() => setPage(null)} />}
    </main>
  )
}
