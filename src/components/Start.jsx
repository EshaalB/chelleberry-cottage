import { useEffect, useRef, useState } from 'react'
import { Settings as Gear } from 'lucide-react'
import Settings from './Settings'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { APP_NAME } from '../content/personal'
import { audio } from '../services/audio'
import { options, SKINS, TONES } from '../services/options'
import { useOptions } from '../hooks/useOptions'


/** The front step. One button, and a gear in the corner. */
export default function Start({ onStart }) {
  const { world, failed, progress } = useWorld()
  const { status, time, sky } = useApp()
  const [gear, setGear] = useState(false)
  const [going, setGoing] = useState(false), [who, setWho] = useState(false), s = useOptions()
  const btn = useRef(null)
  const ready = status === 'ready' && (world || failed)
  useEffect(() => { if (!world) return; world.outside(); world.go('gate'); return () => world.go(null) }, [world])
  useEffect(() => { world?.setMode(time, sky, true) }, [world, time, sky])
  useEffect(() => { if (going && ready) onStart() }, [going, ready, onStart])
  useEffect(() => { if (!gear && !who) btn.current?.focus({ preventScroll: true }) }, [gear, who])
  return (
    <main className="start">
      {who ? <form className="start-body who" onSubmit={(e) => { e.preventDefault(); setWho(false); setGoing(true) }}>
        <h2>Who’s home?</h2>
        <p>These are the hands and arms you’ll see.</p>
        <fieldset><legend>You are</legend><div className="who-row">{[['woman', 'A woman'], ['man', 'A man']].map(([id, n]) => <label key={id} className="who-pick"><input type="radio" name="build" value={id} required checked={s.build === id} onChange={() => options.set({ build: id })} /><span>{n}</span></label>)}</div></fieldset>
        <fieldset><legend>Skin</legend><div className="who-row">{SKINS.map((c, i) => <label key={c} className="who-tone"><input type="radio" name="skin" value={i} aria-label={TONES[i]} checked={s.skin === i} onChange={() => options.set({ skin: i })} /><span style={{ background: c }} /></label>)}</div></fieldset>
        <button type="submit" className="chunk" disabled={!s.build}><span>Come in</span></button>
        <small>Kept on this device. Change it in the menu, under You and pets.</small>
      </form> : <div className="start-body">
        <h1>{APP_NAME}</h1>
        <p>The world can wait. You’re home.</p>
        <button ref={btn} type="button" className="chunk" aria-busy={going && !ready} onClick={() => { audio.ensure(); s.build ? setGoing(true) : setWho(true) }} style={{ '--k': ready ? 1 : progress }}>
          <span>{going && !ready ? 'Getting the house ready' : 'Start'}</span>
        </button>
      </div>}
      <button type="button" className="round gear" aria-label="Settings" aria-expanded={gear} onClick={() => setGear(!gear)}><Gear size={24} strokeWidth={1.75} /></button>
      {gear && <Settings onClose={() => setGear(false)} />}
    </main>
  )
}
