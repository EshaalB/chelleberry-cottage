import { useEffect, useRef, useState } from 'react'
import { Gamepad2, ListChecks, Maximize, Minimize, Settings as Gear, Volume2, VolumeX } from 'lucide-react'
import Settings, { Pick } from './Settings'
import { Goals } from './Menu'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { APP_NAME } from '../content/personal'
import { SKIES, TIMES } from '../content/weather'
import { audio } from '../services/audio'
import { options, SKINS, TONES } from '../services/options'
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
const WALK = [['porch', 'Front door'], ['living', 'Living room'], ['kitchen', 'Kitchen'], ['garden', 'Garden']]

/** The cottage from its garden, and what you may want before you go in. */
export default function Start({ onStart }) {
  const { world, failed, progress } = useWorld()
  const { status, time, sky, setSky, when, setWhen } = useApp(), sound = useAudio()
  const [page, setPage] = useState(null), [to, setTo] = useState(() => settings.get('start-at', 'porch'))
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  const [going, setGoing] = useState(false), [who, setWho] = useState(false), s = useOptions()
  const btn = useRef(null)
  const ready = status === 'ready' && (world || failed), view = Boolean(world?.rooms.garden?.ready) // until the garden stands there is only sky
  const cut = (name) => { world.go(name); world.blend = null } // another place: there at once, not through the wall
  useEffect(() => { if (!world) return; world.outside(); return () => cut(null) }, [world])
  useEffect(() => { if (view) cut('home') }, [view])
  useEffect(() => { world?.setMode(time, sky, true) }, [world, time, sky])
  useEffect(() => { if (going && ready) onStart(to) }, [going, ready, onStart, to])
  useEffect(() => { if (!page && !who) btn.current?.focus({ preventScroll: true }) }, [page, who])
  useEffect(() => { const f = () => setFull(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  const link = (id, Icon, name) => <button type="button" className="tile" onClick={() => { audio.ensure(); audio.play('soft'); setPage(id) }}><Icon size={22} strokeWidth={2} aria-hidden="true" />{name}</button>
  return (
    <main className={`start is-${time} ${view ? 'has-view' : ''}`}>
      <Branch n={20} at="left" /><Branch n={20} at="right" />
      {who ? <form className="who" onSubmit={(e) => { e.preventDefault(); setWho(false); setGoing(true) }}>
        <h2>Who’s home?</h2>
        <p>These are the hands and arms you’ll see.</p>
        <fieldset><legend>You are</legend><div className="who-row">{[['woman', 'A woman'], ['man', 'A man']].map(([id, n]) => <label key={id} className="who-pick"><input type="radio" name="build" value={id} required checked={s.build === id} onChange={() => options.set({ build: id })} /><span>{n}</span></label>)}</div></fieldset>
        <fieldset><legend>Skin</legend><div className="who-row">{SKINS.map((c, i) => <label key={c} className="who-tone"><input type="radio" name="skin" value={i} aria-label={TONES[i]} checked={s.skin === i} onChange={() => options.set({ skin: i })} /><span style={{ background: c }} /></label>)}</div></fieldset>
        <button type="submit" className="enter" disabled={!s.build}><span>Come in</span></button>
        <small>Kept on this device. Change it in the menu, under You.</small>
      </form> : <>
        <header><h1>{APP_NAME}</h1><p>The world can wait. You’re home.</p></header>
        <div className="start-go">
          <button ref={btn} type="button" className="enter" aria-busy={going && !ready} onClick={() => { audio.ensure(); s.build ? setGoing(true) : setWho(true) }} style={{ '--k': ready ? 1 : progress }}>
            <span>{going && !ready ? 'Getting the house ready' : 'Start'}</span>
          </button>
          <nav className="tiles" aria-label="Before you go in">{link('controls', Gamepad2, 'How to play')}{link('goals', ListChecks, 'Goals')}{link('graphics', Gear, 'Settings')}</nav>
          <div className="dock">
            <Pick label="Time of day" value={when} list={TIMES} onChange={(v) => { audio.ensure(); setWhen(v) }} />
            <Pick label="Weather" value={sky} list={SKIES} onChange={(v) => { audio.ensure(); setSky(v) }} />
            <Pick label="Walk me to" value={to} list={WALK} onChange={(v) => { setTo(v); settings.set('start-at', v) }} />
          </div>
        </div>
        <div className="start-top">
          <button type="button" className="tile" aria-label={sound.muted ? 'Turn the sound on' : 'Turn the sound off'} title={sound.muted ? 'Sound is off' : 'Sound is on'} onClick={() => { audio.ensure(); audio.toggleMute() }}>{sound.muted ? <VolumeX size={22} /> : <Volume2 size={22} />}</button>
          {document.fullscreenEnabled && <button type="button" className="tile" aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen' : 'Full screen'} onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>{full ? <Minimize size={22} /> : <Maximize size={22} />}</button>}
        </div>
      </>}
      {page && <Settings first={page} onClose={() => setPage(null)} more={page === 'goals' ? [{ id: 'goals', name: 'Goals', hint: 'Things to do today', Icon: ListChecks, node: <Goals /> }] : []} />}
    </main>
  )
}
