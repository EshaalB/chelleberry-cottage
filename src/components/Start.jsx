import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Play } from 'lucide-react'
import Settings, { Card, Pick } from './Settings'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import Logo from './Logo'
import { SKIES, TIMES } from '../content/weather'
import { audio } from '../services/audio'
import { options, SKINS, TONES } from '../services/options'
import { settings } from '../services/storage'
import { useOptions } from '../hooks/useOptions'

const WALK = [['garden', 'Garden'], ['living', 'Living room'], ['kitchen', 'Kitchen']]

/** The house at three times of day, photographed in the game (tools/title.js): a picture costs nothing to show, and the real one is built out of sight behind it. */
const PICS = import.meta.glob('../assets/title/*.webp', { eager: true, query: '?url', import: 'default' }), pic = (t, form) => PICS[`../assets/title/${t}-${form}.webp`]
let seen = false // coming back from the game there is nothing to wait for
function Loading({ k, failed, gone }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => { setSlow(false); if (gone) return; const t = setTimeout(() => setSlow(true), 15000); return () => clearTimeout(t) }, [gone])
  const light = () => { options.preset('low'); window.location.reload() }
  return (
    <div className={`load ${gone ? 'is-gone' : ''}`} aria-hidden={gone} inert={gone ? '' : undefined}>
      <Logo />
      <p className="load-line">The world can wait. You’re home.</p>
      {failed ? <div role="alert"><p>The house couldn’t load.</p><button type="button" className="btn" onClick={light}>Try lighter graphics</button></div>
        : <><div className="load-bar" role="progressbar" aria-label="Getting the house ready" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, k) * 100)}><i style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, k))})` }} /></div>
          {slow && !gone && options.s.preset !== 'low' && <button type="button" className="btn" onClick={light}>Taking long? Use lighter graphics</button>}</>}
    </div>
  )
}

/** A short loading, then a picture of the cottage with two buttons: go in, or settings. Pressed before the house stands, the loading comes back until it does. */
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
  useEffect(() => { if (!world) return; world.outside(); world.go(null); world.blend = null; world.paused = true; return () => { world.paused = false } }, [world])
  useEffect(() => { if (world) world.rush = wait }, [world, wait]) // someone is waiting at the door: longer turns
  useEffect(() => { if (!got || shown) return; const t = setTimeout(() => { seen = true; setShown(true) }, Math.max(250, 1400 - performance.now())); return () => clearTimeout(t) }, [got, shown]) // long enough to read the line, no longer
  useEffect(() => { world?.setMode(time, sky, true) }, [world, time, sky])
  useEffect(() => { if (shown && !page && !who) btn.current?.focus({ preventScroll: true, focusVisible: false }) }, [shown, page, who])
  useEffect(() => {
    if (!wait || !ready) return
    // the real house draws itself once behind the picture, then the picture melts into it
    world.shut = !world.whole; world.paused = false; const t = setTimeout(() => { const go = () => onStart(to); document.startViewTransition ? document.startViewTransition(() => flushSync(go)) : go() }, 120)
    return () => clearTimeout(t)
  }, [wait, ready])
  const press = () => { if (wait) return; audio.ensure(); if (s.build) setWait(true); else setWho(true) }, busy = !shown || failed || (wait && !ready)
  return (
    <main className={`start is-${time} ${calm ? 'is-calm' : ''}`}>
      <picture className="title-pic" aria-hidden="true"><source media="(max-aspect-ratio: 3/5)" srcSet={pic(time, 'tall')} /><source media="(max-aspect-ratio: 1/1)" srcSet={pic(time, 'mid')} /><img src={pic(time, 'wide')} alt="" onLoad={() => setGot(true)} onError={() => setGot(true)} /></picture>
      <Loading k={shown ? progress.k / full : got ? 1 : 0.4} failed={failed} gone={!busy} />
      {!shown ? null : who ? <form className="who" onSubmit={(e) => { e.preventDefault(); setWait(true) }}>
        <h2>Who’s home?</h2>
        <p>These are the hands and arms you’ll see.</p>
        <fieldset><legend>You are</legend><div className="who-row">{[['woman', 'A woman'], ['man', 'A man']].map(([id, n]) => <label key={id} className="who-pick"><input type="radio" name="build" value={id} required checked={s.build === id} onChange={() => options.set({ build: id })} /><span>{n}</span></label>)}</div></fieldset>
        <fieldset><legend>Skin</legend><div className="who-row">{SKINS.map((c, i) => <label key={c} className="who-tone"><input type="radio" name="skin" value={i} aria-label={TONES[i]} checked={s.skin === i} onChange={() => options.set({ skin: i })} /><span style={{ background: c }} /></label>)}</div></fieldset>
        <button type="submit" className="enter" disabled={!s.build} aria-busy={wait}><span>{wait ? 'Opening the door' : 'Come in'}</span></button>
        <small>Kept on this device. Change it in the menu, under Customize.</small>
      </form> : <div className="home">
        <Logo />
        <nav className="home-row" aria-label="Start">
          <button ref={btn} type="button" className="enter" aria-busy={wait} onClick={press}><Play size={26} fill="currentColor" strokeWidth={2.5} strokeLinejoin="round" aria-hidden="true" /><span>Start</span></button>
          <button type="button" className="enter is-plain" onClick={() => { audio.ensure(); audio.play('soft'); setPage('settings') }}><span>Settings</span></button>
        </nav>
      </div>}
      {page && <Settings title="Settings" first="play" onClose={() => setPage(null)} more={[
        { id: 'day', name: 'Weather', rows: true, node: <Card title="When you go in">
          <Pick label="Time of day" value={when} list={TIMES} onChange={(v) => { audio.ensure(); setWhen(v) }} />
          <Pick label="Weather" value={sky} list={SKIES} onChange={(v) => { audio.ensure(); setSky(v) }} />
          <Pick label="Begin at" value={to} list={WALK} onChange={(v) => { setTo(v); settings.set('start-at', v) }} />
        </Card> },
      ]} />}
    </main>
  )
}
