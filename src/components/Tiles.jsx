import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { audio } from '../services/audio'
import { useWorld } from '../app/WorldProvider'
import { photo, taken } from '../three/booth'

/** A picture of one thing, taken by the game. The one before stays until the next is ready. */
export function Snap({ id, make }) {
  const { world } = useWorld(), [src, setSrc] = useState(() => taken(id))
  useEffect(() => { let on = true; const had = taken(id); if (had) setSrc(had); else photo(world, id, make, () => on).then((u) => on && u && setSrc(u)); return () => { on = false } }, [id, world]) // eslint-disable-line react-hooks/exhaustive-deps
  return src ? <img className="snap" src={src} alt="" draggable="false" /> : <span className="snap" />
}
/** Choices you can see before you choose. list: [value, name, picture's id, how to make it] */
export const Tiles = ({ label, value, list, onChange }) => (
  <fieldset><legend>{label}</legend><div className="tiles" role="radiogroup" aria-label={label}>{list.map(([v, n, id, make]) => (
    <button key={v} type="button" className="tile" role="radio" aria-checked={v === value} onClick={() => { audio.ensure(); audio.play('ui-tile'); onChange(v) }}>{make ? <Snap id={id} make={make} /> : <img className="snap is-shot" src={id} alt="" draggable="false" />}<span>{n}</span>{v === value && <i aria-hidden="true"><Check size={14} strokeWidth={3.5} /></i>}</button>))}</div></fieldset>
)
