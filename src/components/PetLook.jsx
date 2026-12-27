import { useEffect, useRef, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { Sheet } from './Sheet'
import { BIRDMARKS, CLOTH, COATLENGTH, COATS, EARS, EYES, FEATHERS, HEAD, LOOK, MARKS, NECK, SIZES, isBird } from '../content/petlook'

const some = (o) => { const l = Object.values(o); return l[Math.floor(Math.random() * l.length)] }, key = (o) => some(Object.fromEntries(Object.keys(o).map((k) => [k, k])))

const SHORT = { kitten: 'Kitten', rabbit: 'Rabbit', puppy: 'Puppy', green: 'Budgie', blue: 'Second budgie', parrot: 'Parrot' }
/** What one of them looks like and has on. It sits where you can see it, and changes as you choose. */
export default function PetLook({ kind: first, onClose }) {
  const { world } = useWorld(), [kind, setKind] = useState(first), was = useRef([]), bird = isBird(kind), P = bird ? world.birds : world.pets, coats = bird ? FEATHERS : COATS, marks = bird ? BIRDMARKS : MARKS, [tab, setTab] = useState('coat'), [, again] = useState(0), L = P.looks[kind]
  useEffect(() => { P.pose(kind); return () => P.pose(null) }, [P, kind])
  const home = [[world.pets, ['kitten', 'rabbit', 'puppy']], [world.birds, ['green', 'blue', 'parrot']]].flatMap(([K, l]) => l.filter((k) => !K.out[k]).map((k) => [k, K.names[k]?.trim() || SHORT[k]]))
  const set = (change, keep = true) => { if (keep) was.current.push({ ...L }); P.look(kind, change); world.keep(); world.wake(); again((n) => n + 1) }
  const colours = (name, k, of) => (
    <fieldset><legend>{name}</legend><div className="swatches is-round">
      {Object.entries(of).map(([n, c]) => <button key={n} type="button" style={{ background: c }} aria-label={n} title={n} aria-pressed={L[k].toLowerCase() === c} onClick={() => set({ [k]: c })} />)}
      <label className="own" title="Any colour"><input type="color" value={L[k]} aria-label={`${name}, any colour`} onChange={(e) => set({ [k]: e.target.value })} /></label></div></fieldset>)
  const choice = (name, k, of) => (
    <fieldset><legend>{name}</legend><div className="tabs" role="radiogroup" aria-label={name}>{Object.entries(of).map(([id, n]) => <button key={id} type="button" role="radio" aria-checked={L[k] === id} onClick={() => set({ [k]: id })}>{n}</button>)}</div></fieldset>)
  return (
    <Sheet title={P.names[kind]?.trim() || (kind === 'green' ? 'The budgie' : kind === 'blue' ? 'The second budgie' : `The ${kind}`)} onClose={onClose}>
      {home.length > 1 && <div className="tabs" role="radiogroup" aria-label="Who">{home.map(([k, n]) => <button key={k} type="button" role="radio" aria-checked={k === kind} onClick={() => { was.current = []; setKind(k) }}>{n}</button>)}</div>}
      <label className="petname"><span>Name</span><input type="text" maxLength={20} autoComplete="off" spellCheck="false" placeholder="Give it a name" value={P.names[kind] ?? ''} onChange={(e) => { P.names[kind] = e.target.value; world.keep(); world.emit(); again((n) => n + 1) }} /></label>
      <div className="tabs" role="tablist">{[['coat', bird ? 'Feathers' : 'Coat'], ['face', 'Face and size'], ['wear', 'To wear']].map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={tab === id} aria-checked={tab === id} onClick={() => setTab(id)}>{n}</button>)}</div>
      {tab === 'coat' && <>{colours(bird ? 'Feathers' : 'Coat', 'coat', coats)}{choice('Markings', 'marks', marks)}{(bird || L.marks !== 'plain') && colours(bird ? 'Wings, tail and markings' : 'Colour of the markings', 'second', coats)}{choice(bird ? 'Down' : 'Fur', 'fluff', COATLENGTH)}
        <label className="check"><input type="checkbox" checked={L.bib} onChange={(e) => set({ bib: e.target.checked })} /><span>{bird ? 'Pale face and chest' : 'White chin, chest and paws'}</span></label></>}
      {tab === 'face' && <>{colours('Eyes', 'eyes', EYES)}{choice(bird ? 'Crest' : 'Ears', 'ears', EARS[kind])}{choice('Size', 'size', SIZES)}</>}
      {tab === 'wear' && <>{choice('Round the neck', 'neck', NECK)}{L.neck !== 'none' && colours('Colour', 'neckC', CLOTH)}{choice('On the head', 'head', HEAD)}{L.head !== 'none' && colours('Colour of that', 'headC', CLOTH)}</>}
      <p className="petacts"><button type="button" className="btn" onClick={() => P.turn(kind)}>Turn round</button>
        <button type="button" className="btn" disabled={!was.current.length} onClick={() => set(was.current.pop(), false)}>Undo</button>
        <button type="button" className="btn" onClick={() => set({ coat: some(coats), second: some(coats), marks: key(marks), bib: Math.random() < 0.6, eyes: some(EYES), ears: key(EARS[kind]), fluff: key(COATLENGTH), size: key(SIZES), neck: key(NECK), neckC: some(CLOTH), head: key(HEAD), headC: some(CLOTH) })}>Surprise me</button>
        <button type="button" className="link" onClick={() => set(LOOK[kind])}>As it was at first</button></p>
    </Sheet>
  )
}
