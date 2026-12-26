import { useEffect, useState } from 'react'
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
  const fold = () => { if (!text.trim() || full || burning) return; setText(''); setGone(0); world ? world.worry.drop() : setFlat(flat + 1) }
  const burn = async () => {
    if (!n || burning) return
    setBurning(true)
    if (world) await world.worry.burn(); else { audio.play('match'); setFlat(0) }
    goals.did('burn'); setGone(n); setBurning(false)
  }
  return (
    <Closeup shot="bowl" dim={0.3} label="Worry bowl" onClose={onClose} side={
      <>
        <h2>{burning ? 'Burning' : gone ? 'Gone' : 'Burn a worry'}</h2>
        {burning ? <p role="status">Watch it go.</p> : gone ? <p role="status">{gone === 1 ? 'That one is ash.' : `All ${gone} are ash.`} If one comes back later, you can burn it again.</p> : <p>Write one down, fold it and drop it in. Add as many as you like, then light them. The words are gone once you fold the paper, and nothing is saved.</p>}
        {!burning && <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) fold()
          }} aria-label="Your worry" rows={5} maxLength={600} spellCheck={false} autoComplete="off" autoCorrect="off" />
          <div className="row">
            <button type="button" className={`btn ${text.trim() || !n ? 'primary' : ''}`} disabled={!text.trim() || full} onClick={fold}>Fold it and drop it in</button>
            <button type="button" className={`btn ${!text.trim() && n ? 'primary' : ''}`} disabled={!n} onClick={burn}>Strike a match</button>
          </div>
          <p className="note" role="status">{full ? 'The bowl is full. Light them first.' : n ? `${n} in the bowl` : 'The bowl is empty'}</p>
        </>}
      </>
    }>
      <div className="spots">{world?.worry && n > 0 && !burning && <Spot id="matches" target={world.worry.box} label="Strike a match" onClick={burn} tabIndex={-1} />}</div>
    </Closeup>
  )
}
