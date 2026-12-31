import { useEffect, useRef, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { Sheet } from './Sheet'
import { Dots } from './Dots'
import { Snap, Tiles } from './Tiles'
import { Check } from 'lucide-react'
import { Switch } from './Settings'
import { useOptions } from '../hooks/useOptions'
import { options } from '../services/options'
import { audio } from '../services/audio'
import { ofPet } from '../three/booth'
import { BIRDMARKS, CLOTH, COATLENGTH, COATS, EARS, EYES, FEATHERS, HEAD, LOOK, MARKS, NECK, SIZES, isBird } from '../content/petlook'

const some = (o) => { const l = Object.values(o); return l[Math.floor(Math.random() * l.length)] }, key = (o) => some(Object.fromEntries(Object.keys(o).map((k) => [k, k])))

const FACE = ['ears', 'neck', 'head'] // seen from close by
const SHORT = { kitten: 'Kitten', rabbit: 'Rabbit', puppy: 'Puppy', green: 'Budgie', blue: 'Second budgie', parrot: 'Parrot' }
/** Everyone who could live here, as they look. Tap the picture to dress one; the tick says whether they are in the house. */
export function PetPick({ now = null, onPick, onGone }) {
  const { world } = useWorld(), s = useOptions(), [, again] = useState(0), K = (k) => (isBird(k) ? world?.birds : world?.pets)
  if (!world?.pets) return null
  const here = (k) => s.pets && !K(k).out[k]
  const set = (k, on) => {
    if (on && !s.pets) { for (const o of Object.keys(SHORT)) K(o).bring(o, false); options.set({ pets: true }) } // turned back on: only the one you ticked
    K(k).bring(k, on); world.keep(); world.wake(); again((n) => n + 1); if (!on && k === now) onGone?.()
  }
  return <div className="pets">{Object.entries(SHORT).map(([k, n]) => { const L = K(k).looks[k], name = K(k).names[k]?.trim() || n; return (
    <div key={k} className="pet">
      <button type="button" className="tile" aria-current={k === now ? 'true' : undefined} aria-label={`Dress ${name}`} onClick={() => { if (!here(k)) set(k, true); onPick(k) }}><Snap id={`${k}|false|${JSON.stringify(L)}`} make={ofPet(k, L)} /><span>{name}</span></button>
      <button type="button" className="tick" role="checkbox" aria-checked={here(k)} aria-label={`${name} lives here`} title="Lives here" onClick={() => { audio.ensure(); audio.play(here(k) ? 'ui-off' : 'ui-pet'); set(k, !here(k)) }}>{here(k) && <Check size={18} strokeWidth={3.5} aria-hidden="true" />}</button>
    </div>) })}</div>
}
/** What one of them looks like and has on. It sits where you can see it, and changes as you choose. */
export default function PetLook({ kind: first, onClose, onDone }) {
  const { world } = useWorld(), [kind, setKind] = useState(first), was = useRef([]), bird = isBird(kind), P = bird ? world.birds : world.pets, coats = bird ? FEATHERS : COATS, marks = bird ? BIRDMARKS : MARKS, [, again] = useState(0), L = P.looks[kind]
  useEffect(() => { P.pose(kind); return () => P.pose(null) }, [P, kind])
  const pick = (k) => { was.current = []; setKind(k) }, one = P.all.find((q) => q.kind === kind), go = (fn) => { fn(); world.keep(); world.wake(); again((n) => n + 1) }
  const set = (change, keep = true) => { if (keep) was.current.push({ ...L }); P.look(kind, change); world.keep(); world.wake(); again((n) => n + 1) }
  const colours = (name, k, of) => <Dots label={name} value={L[k]} of={of} onChange={(c) => set({ [k]: c })} />
  // every choice is shown on the pet itself, with all it has on already
  const choice = (name, k, of) => <Tiles label={name} value={L[k]} list={[...(of instanceof Map ? of : Object.entries(of))].map(([v, n]) => { const q = { ...L, [k]: v }; return [v, n, `${kind}|${FACE.includes(k)}|${JSON.stringify(q)}`, ofPet(kind, q, FACE.includes(k))] })} onChange={(v) => set({ [k]: v })} />
  return (
    <Sheet title={P.names[kind]?.trim() || (kind === 'green' ? 'The budgie' : kind === 'blue' ? 'The second budgie' : `The ${kind}`)} onClose={onClose}>
      <PetPick now={kind} onPick={pick} onGone={onClose} />
      <label className="petname"><span>Name</span><input type="text" maxLength={20} autoComplete="off" spellCheck="false" placeholder="Give it a name" value={P.names[kind] ?? ''} onChange={(e) => { P.names[kind] = e.target.value; world.keep(); world.emit(); again((n) => n + 1) }} /></label>
      {colours(bird ? 'Feathers' : 'Coat', 'coat', coats)}{choice('Markings', 'marks', marks)}{(bird || L.marks !== 'plain') && colours(bird ? 'Wings, tail and markings' : 'Colour of the markings', 'second', coats)}{choice(bird ? 'Down' : 'Fur', 'fluff', COATLENGTH)}
      {choice(bird ? 'Face and chest' : 'Chin, chest and paws', 'bib', new Map([[false, 'Same as the coat'], [true, bird ? 'Pale' : 'White']]))}
      {colours('Eyes', 'eyes', EYES)}{choice(bird ? 'Crest' : 'Ears', 'ears', EARS[kind])}{choice('Size', 'size', SIZES)}
      {choice('Round the neck', 'neck', NECK)}{L.neck !== 'none' && colours('Colour', 'neckC', CLOTH)}{choice('On the head', 'head', HEAD)}{L.head !== 'none' && colours('Colour of that', 'headC', CLOTH)}
      {kind === 'rabbit' && <Switch label="Lives in the garden" value={world.pets.yard} onChange={(v) => go(() => { world.pets.live(v); world.pets.pose(kind) })} />}
      {one && <p className="petacts"><button type="button" className="btn" onClick={() => { onDone(); P.call(one) }}>Call</button>
        <button type="button" className="btn" aria-pressed={Boolean(P.with[kind])} onClick={() => go(() => P.lead(one))}>{P.with[kind] ? 'Following you' : 'Follow me'}</button></p>}
      <p className="petacts"><button type="button" className="btn" onClick={() => P.turn(kind)}>Turn round</button>
        <button type="button" className="btn" disabled={!was.current.length} onClick={() => set(was.current.pop(), false)}>Undo</button>
        <button type="button" className="btn" onClick={() => set({ coat: some(coats), second: some(coats), marks: key(marks), bib: Math.random() < 0.6, eyes: some(EYES), ears: key(EARS[kind]), fluff: key(COATLENGTH), size: key(SIZES), neck: key(NECK), neckC: some(CLOTH), head: key(HEAD), headC: some(CLOTH) })}>Surprise me</button>
        <button type="button" className="link" onClick={() => set(LOOK[kind])}>Reset</button></p>
    </Sheet>
  )
}
