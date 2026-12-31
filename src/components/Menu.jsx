import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { useApp } from '../app/AppProvider'
import { useWorld } from '../app/WorldProvider'
import { useGoals } from '../hooks/useGoals'
import { goals, guess, REPEATS } from '../services/goals'
import { money } from '../services/purse'
import { ROOMS } from '../three/plan'
import { DECOR } from '../three/props'
import { ofPet, ofPiece, ofShape, photo } from '../three/booth'
import { audio } from '../services/audio'
import PetLook, { PetPick } from './PetLook'
import Settings, { Card, Switch, You } from './Settings'
import { Snap, Tiles } from './Tiles'
import { lightAt, SKIES, TIMES } from '../content/weather'

const HOUSE = ['hall', 'living', 'kitchen', 'bath', 'garden']
const SHOTS = import.meta.glob('../assets/title/*.webp', { eager: true, query: '?url', import: 'default' }), shot = (t) => SHOTS[`../assets/title/${t}-wide.webp`]
// walls have no picture of their own to take
const WALLS = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="#d8cdb9" d="M0 0h8v5H0z"/><path fill="#75846f" d="M0 5h8v3H0z"/></svg>')}`
/** 'pet-kitten' and the like go straight to what that one looks like. */
export const isPage = (p) => ['menu', 'goals', 'settings', 'pets'].includes(p) || Boolean(p?.startsWith('pet-'))

/** The pictures Customize will want, taken while you are still at the front door, so none is waited for. */
export function takeShots(world) {
  for (const t of Object.keys(SHOTS)) if (t.endsWith('-wide.webp')) new Image().src = SHOTS[t]
  for (const id of ['armchair', 'quilt', 'bookcase']) photo(world, `${id}|`, ofPiece(DECOR[id]))
  photo(world, 'bedFrame|spindle|menu', ofShape('bedFrame', 'spindle')); photo(world, 'sofaStyle|loose|menu', ofShape('sofaStyle', 'loose'))

  for (const K of [world.pets, world.birds]) for (const [k, L] of Object.entries(K?.looks ?? {})) photo(world, `${k}|false|${JSON.stringify(L)}`, ofPet(k, L))
}

/** The game stops and this opens: a short card in the middle, and from it a page for goals, one for how things look, and one for the options. */
export default function Menu({ page, onClose, onOpen, onStyle, onLeave }) {
  const { world, place } = useWorld(), { when, setWhen, sky, setSky } = useApp(), own = page.startsWith('pet-') && page.slice(4), [who, setWho] = useState(own || null), [view, setView] = useState({ goals: 'goals', settings: 'options', pets: 'custom' }[page] ?? null), was = useRef(null)
  useEffect(() => { world?.setFrozen(!who); return () => world?.setFrozen(false) }, [world, who]) // the one you are dressing may move
  if (who) return <div className="dressing"><PetLook kind={who} onDone={onClose} onClose={() => (own ? onClose() : setWho(null))} /></div>
  const show = (v) => { audio.ensure(); audio.play(`ui-${v === 'custom' ? 'custom' : v === 'goals' ? 'goals' : v === 'options' || v === 'controls' ? 'options' : 'back'}`); was.current = view; setView(v) }, shut = () => { audio.play('ui-close'); onClose() }, back = page === 'menu' ? () => show(null) : null // opened straight at a page, it closes from there
  if (!view) return <Pause at={was.current} show={show} onClose={shut} onLeave={onLeave} onPhoto={() => { audio.play('ui-photo'); onOpen({ id: 'photo' }) }} />
  if (view === 'goals') return <Settings title="Goals" tabs={[{ id: 'goals', name: 'Goals', node: <Goals onWay={(g) => { onClose(); world?.guide(g.where, g.at) }} /> }]} onBack={back} onClose={onClose} />
  if (view === 'controls') return <Settings only="controls" title="Controls" onBack={back} onClose={onClose} />
  if (view === 'options') {
    const things = world ? world.here().filter((t) => t.go) : []
    return <Settings onBack={back} onClose={onClose} walk={
      <Card title="Walk to a room" also="go hall living kitchen bathroom garden">
        <div className="rooms">{HOUSE.map((id) => <button key={id} type="button" className="btn" aria-current={id === place ? 'location' : undefined} onClick={() => { onClose(); world?.visit(id) }}>{ROOMS[id].name.replace(/^The /, '').replace(/^./, (c) => c.toUpperCase())}</button>)}</div>
        {things.length > 0 && <details><summary>Something in this room</summary><div className="rooms">{things.map((t) => <button key={t.id} type="button" className="btn" onClick={async () => { onClose(); if (await world.approach(t)) onOpen(t) }}>{world.label(t)}</button>)}</div></details>}
      </Card>} />
  }
  const fn = (f) => () => { audio.ensure(); audio.play('ui-tile'); f() }
  const piece = (name, D, fnc) => [name, `${D}|`, ofPiece(DECOR[D]), fnc], part = (name, id, key, make) => [name, key, make, () => onStyle(id)]
  const house = [
    piece('Furniture shop', 'armchair', () => onOpen({ id: 'doll', now: true, decor: 'shop' })),
    ...(ROOMS[place].out ? [] : [piece('Decorate', 'quilt', () => onOpen({ id: 'decorate' }))]),
    part('Bed', 'bed', 'bedFrame|spindle|menu', ofShape('bedFrame', 'spindle')), part('Sofa', 'sofa', 'sofaStyle|loose|menu', ofShape('sofaStyle', 'loose')),
    piece('Furniture', 'bookcase', () => onStyle('wood')), ['Walls', WALLS, null, () => onStyle('walls')],
  ]
  return <Settings title="Customize" onBack={back} onClose={onClose} tabs={[
    { id: 'you', name: 'You', node: <You /> },
    { id: 'pets', name: 'Pets', node: <Card><PetPick onPick={(k) => { audio.play('ui-tile'); setWho(k) }} /></Card> },
    { id: 'house', name: 'House', node: <Card><div className="tiles">{house.map(([n, id, make, f]) => <button key={n} type="button" className="tile" onClick={fn(f)}>{make ? <Snap id={id} make={make} /> : <img className="snap" src={id} alt="" />}<span>{n}</span></button>)}</div></Card> },
    { id: 'weather', name: 'Weather', node: <>
      <Tiles label="Time of day" value={when} list={TIMES.map(([v, n]) => [v, n, shot(v === 'now' ? lightAt() : v)])} onChange={(v) => { audio.ensure(); setWhen(v) }} />
      <Tiles label="Sky" value={sky} list={SKIES.map(([v, n]) => [v, n, shot(v === 'clear' ? 'day' : v)])} onChange={(v) => { audio.ensure(); setSky(v) }} />
    </> },
  ]} />
}

/** Everything you might want when you stop for a moment, and what there is to do today. at: the page you came back from. */
function Pause({ at, show, onClose, onLeave, onPhoto }) {
  const ref = useRef(null)
  useEffect(() => { (ref.current.querySelector(`[data-to="${at}"]`) ?? ref.current).focus({ preventScroll: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const act = useRef(null); act.current = (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return onClose() }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return
    e.preventDefault(); e.stopPropagation(); const l = [...ref.current.querySelectorAll('button')], i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + d + l.length) % l.length].focus()
  }
  useEffect(() => { const k = (e) => act.current(e); window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [])
  const go = (name, fn, to) => <button type="button" data-to={to} onClick={fn}>{name}</button>
  return (
    <aside ref={ref} className="gset pause" role="dialog" aria-modal="true" aria-label="Paused" tabIndex={-1}>
      <nav className="words" aria-label="Menu">
        <h2>Paused</h2>
        <button type="button" className="is-main" onClick={onClose}>Continue</button>
        {go('Goals', () => show('goals'), 'goals')}{go('Customize', () => show('custom'), 'custom')}{go('Take a photo', onPhoto)}{go('Settings', () => show('options'), 'options')}{go('Controls', () => show('controls'), 'controls')}{go('Exit to start screen', onLeave)}
      </nav>
    </aside>
  )
}

export function Goals({ onWay }) {
  const s = useGoals(), { key } = useApp(), [form, setForm] = useState(null), dialog = useRef(null), all = goals.list()
  useEffect(() => { if (form && !dialog.current.open) dialog.current.showModal() }, [form])
  const save = (e) => { e.preventDefault(); if (!form.text.trim()) return; goals.write(form); audio.play('ui-add'); setForm(null) }
    const edit = (g) => { const o = s.own.find((q) => q.id === g.id); setForm({ id: o.id, text: o.text, repeat: o.repeat ?? 'once', pts: o.pts ?? null }) }
  return (
    <>
      <Switch label="Show goals while I play" value={s.show} onChange={(v) => goals.show(v)} />
      <ul className="goals">{all.map((g) => (
        <li key={g.id} className={g.done ? 'is-done' : ''}>
          {g.own ? <button type="button" className="tickbox" role="checkbox" aria-checked={Boolean(g.done)} aria-label={g.text} onClick={() => { audio.ensure(); audio.play(g.done ? 'ui-off' : 'ui-done'); goals.tick(g.id) }} /> : <i className="tickbox is-auto" aria-hidden="true" />}
          <span>{g.text}{g.done && !g.own ? <span className="sr-only">, done</span> : null}</span>
          <em>{g.far && !g.done ? `${g.far[0]} of ${g.far[1]}, ` : ''}{money(g.pts)}</em>
          {onWay && !g.done && g.where && <button type="button" className="link" onClick={() => onWay(g)}>Show the way</button>}
          {g.own ? <button type="button" className="icon" aria-label={`Change ${g.text}`} onClick={() => edit(g)}><Icon name="pencil-simple" /></button>
            : !g.done && !g.daily && <button type="button" className="icon" aria-label={`Remove ${g.text}`} onClick={() => goals.drop(g.id)}><Icon name="x" /></button>}
        </li>))}</ul>
      <div className="row is-tight goalacts">
        <button type="button" className="btn primary" onClick={() => { audio.ensure(); audio.play('ui-press'); setForm({ text: '', repeat: 'once', pts: null }) }}><Icon name="plus" /> Add a goal</button>
        <button type="button" className="btn" onClick={() => { audio.ensure(); audio.play('ui-shuffle'); goals.shuffle() }}><Icon name="shuffle" /> Shuffle</button>
      </div>
      {!key && <p className="note">They won’t be kept after you close this page.</p>}
      {form && <dialog ref={dialog} className="goalbox" aria-label={form.id ? 'Change a goal' : 'Add a goal'} onClose={() => setForm(null)}>
        <form className="goalform" onSubmit={save}>
          <label><span>What</span><input value={form.text} maxLength={90} autoFocus autoComplete="off" placeholder="Read ten pages" onChange={(e) => setForm({ ...form, text: e.target.value })} /></label>
          <label><span>How often</span><select value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })}>{REPEATS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
          <label><span>Reward</span><input type="number" inputMode="numeric" min={1} max={100} value={form.pts ?? ''} placeholder={`${guess(form.text, form.repeat)} coins`} onChange={(e) => setForm({ ...form, pts: e.target.value === '' ? null : Number(e.target.value) })} /></label>
          <div className="row is-tight"><button type="submit" className="btn primary" disabled={!form.text.trim()}>{form.id ? 'Save' : 'Add it'}</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>{form.id && <button type="button" className="btn" onClick={() => { goals.remove(form.id); setForm(null) }}>Delete</button>}</div>
        </form>
      </dialog>}
    </>
  )
}
