import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { useWorld } from '../app/WorldProvider'
import { useOptions } from '../hooks/useOptions'
import { KNITS, options } from '../services/options'
import { ofGarment } from '../three/booth'
import { CLOTHES, TOWEL } from '../three/clothes'
import { Dots } from './Dots'
import { Sheet } from './Sheet'
import { Snap } from './Tiles'

const AT = { basket: 'In the basket', drum: 'Being washed', dryer: 'In the dryer', line: 'On the line', loose: 'Left lying about' }
/** The wardrobe, open: what you own, as it hangs. Tap one to wear it. */
export default function Wardrobe({ onClose }) {
  const { world } = useWorld(), s = useOptions(), l = world.laundry, [, again] = useState(0)
  useEffect(() => () => { if (world.isOn('wardrobe')) world.toggle('wardrobe', false) }, [world]) // the doors shut with the card
  return (
    <Sheet title="Wardrobe" onClose={onClose}>
      <div className="tiles">{CLOTHES.map(([n], i) => {
        if (i === TOWEL) return null
        const on = l.worn === i, wet = l.wet[i] > 0.15, note = on ? 'On you' : AT[l.at[i]] ?? (wet ? 'Still wet' : l.dirt[i] > 0.6 ? 'Needs a wash' : '')
        return (
          <button key={i} type="button" className="tile" aria-pressed={on} disabled={!on && (l.at[i] !== 'rail' || wet)} onClick={() => { l.change(i); again((v) => v + 1) }}>
            <Snap id={`wear|${i}`} make={ofGarment(i)} /><span>{n[0].toUpperCase() + n.slice(1)}</span>{note && <b>{note}</b>}{on && <i><Check size={14} strokeWidth={3.5} aria-hidden="true" /></i>}
          </button>)
      })}</div>
      {s.body && <Dots own={false} label="Cardigan" value={s.knit} of={Object.entries(KNITS).map(([id, [n, c]]) => [id, n, c])} onChange={(knit) => options.set({ knit })} />}
    </Sheet>
  )
}
