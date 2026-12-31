import { useEffect, useRef, useState } from 'react'
import { Closeup } from './Shell'
import { Spot, useWorld } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'

/** The words only ever live in this component. Folding a note clears them; the note in the bowl is blank paper. */
export default function Bowl({ onClose }) {
  const { world } = useWorld()
  const [text, setText] = useState('')
  const [burning, setBurning] = useState(false)
  const [gone, setGone] = useState(0)
  const [flat, setFlat] = useState(0) // notes, where there is no 3D to hold them
  useEffect(() => { audio.ensure() }, [])
  const n = world ? world.worry?.count ?? 0 : flat, full = n >= 12
  const [anim, setAnim] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const after = (ms, fn) => { timer.current = setTimeout(fn, ms) }
  const drop = () => {
    if (!text.trim() || full || burning || anim) return
    setAnim('is-dropping'); setGone(0)
    after(430, () => { setText(''); setAnim(''); world ? world.worry.drop() : setFlat((f) => f + 1) })
  }
  // a match takes what is written in front of you; with an empty sheet, everything in the bowl
  const strike = async () => {
    if (burning || anim) return
    if (text.trim()) {
      audio.play('match'); setAnim('is-alight'); setGone(0)
      after(2300, () => { setText(''); setAnim(''); setGone(1); goals.did('burn') })
      return
    }
    if (!n) return
    setBurning(true)
    if (world) await world.worry.burn(); else { audio.play('match'); setFlat(0) }
    goals.did('burn'); setGone(n); setBurning(false)
  }
  return (
    <Closeup shot="bowl" dim={0.3} label="Worry bowl" onClose={onClose}>
      <div className="spots">{world?.worry && n > 0 && !burning && <Spot id="matches" target={world.worry.box} label="Strike a match" onClick={strike} tabIndex={-1} />}</div>
      <div className="worry">
        <h2>{burning ? 'Burning' : gone ? 'Gone' : 'Burn a worry'}</h2>
        {burning ? <p role="status">Watch it go.</p> : <>
          {gone > 0 && !text && <p role="status">{gone === 1 ? 'That one is ash.' : `All ${gone} are ash.`} If it comes back, write it again.</p>}
          <div className={`worry-paper ${anim}`}>
            <textarea value={text} readOnly={Boolean(anim)} autoFocus={window.matchMedia('(pointer: fine)').matches} onChange={(e) => { setText(e.target.value); setGone(0) }} onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) drop()
            }} aria-label="Your worry" placeholder="Write what is on your mind. Nothing is kept." maxLength={600} spellCheck={false} autoComplete="off" autoCorrect="off" />
          </div>
          <div className="worry-ways">
            <button type="button" disabled={Boolean(anim) || (!text.trim() && !n)} onClick={strike}>
              <svg viewBox="0 0 76 56" aria-hidden="true"><path d="M16 50 52 16" stroke="#d9b27c" strokeWidth="5" strokeLinecap="round" /><ellipse cx="54" cy="14" rx="7" ry="5.500" fill="#a3432f" transform="rotate(-43 54 14)" /><path d="M58 2c8 7 8 14 0 17-6-4-6-10 0-17z" fill="#ffb347" /><path d="M58 9c3 3 3 6 0 8-3-2-3-5 0-8z" fill="#fff0c2" /></svg>
              <span>{text.trim() || !n ? 'Burn it' : 'Burn the bowl'}</span>
            </button>
            <button type="button" disabled={Boolean(anim) || !text.trim() || full} onClick={drop}>
              <svg viewBox="0 0 76 56" aria-hidden="true"><path d="M30 6l20 3-3 15-20-3z" fill="#f1e9d6" /><path d="M8 26h60c-2 16-14 25-30 25S10 42 8 26z" fill="#9a5f45" /><ellipse cx="38" cy="26" rx="30" ry="5" fill="#5e3527" /></svg>
              <span>Drop in the bowl</span>
            </button>
          </div>
          <p className="note" role="status">{full ? 'The bowl is full. Burn it first.' : n ? `${n} in the bowl` : 'The bowl is empty'}</p>
        </>}
      </div>
    </Closeup>
  )
}
