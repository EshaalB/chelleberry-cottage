import { useEffect, useState } from 'react'
import { Closeup } from './Shell'
import { useWorld, Spot } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'
import { RECIPES } from '../three/recipe'
import { BLENDS } from '../three/blender'

// `is` for one thing, `are` where the name is plural; `with` says exactly what is in it
export const DRINK = {
  tea: { name: 'Chamomile tea', with: 'Chamomile flowers, water, honey', steps: ['Add the tea bag', 'Boil and pour the water', 'Stir in honey'], verb: 'Sip the tea' },
  matcha: { name: 'Matcha', with: 'Green tea powder, water', steps: ['Sift the powder', 'Boil and pour the water', 'Whisk it'], verb: 'Sip the matcha' },
  lemon: { name: 'Lemon and mint water', with: 'Lemon, mint, water', steps: ['Add the lemon', 'Pour the water', 'Add mint'], verb: 'Drink some water' },
  cocoa: { name: 'Hot chocolate', with: 'Cocoa, sugar, water, cinnamon', steps: ['Add the cocoa', 'Boil and pour the water', 'Add cinnamon'], verb: 'Sip the hot chocolate' },
  milk: { name: 'Warm milk', verb: 'Sip the milk' },
  yogurt: { name: 'Yogurt and berries', with: 'Plain yogurt, blueberries, raspberries, oats', steps: ['Spoon in the yogurt', 'Add the berries', 'Add the oats'], verb: 'Eat some yogurt' },
  salad: { name: 'Garden salad', with: 'Lettuce, tomato, cucumber, pumpkin seeds', steps: ['Tear the leaves', 'Add tomatoes and cucumber', 'Scatter the seeds'], verb: 'Eat some salad' },
  soup: { name: 'Vegetable soup', with: 'Carrot, potato, celery, vegetable stock, parsley', steps: ['Add the vegetables and stock', 'Boil and pour the water', 'Add parsley'], verb: 'Eat some soup' },
  ramen: { name: 'Vegetable ramen', with: 'Wheat noodles, vegetable broth, egg, spring onion', steps: ['Add the noodles and broth', 'Boil and pour the water', 'Add egg and spring onion'], verb: 'Eat some ramen' },
  toast: { name: 'Toast and butter', verb: 'Eat some toast' },
}
export const FOOD = ['yogurt', 'salad', 'soup', 'ramen', 'toast']
const DRY = ['yogurt', 'salad']
const MENU = [['To drink', ['tea', 'matcha', 'lemon', 'cocoa']], ['To eat', ['salad', 'yogurt', 'soup', 'ramen']]]
export default function Kitchen({ onClose, setServed, onSit }) {
  const { world } = useWorld()
  const [kind, setKind] = useState(null)
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (world && !world.on_['at:book']) { world.on_['at:book'] = 1; world.keep() } return () => world?.scrap() }, [world])
  const choose = (k) => { audio.ensure(); audio.play('set-down'); setKind(k); setStep(0); world?.cook(k) }
  const go = async () => {
    if (busy) return
    setBusy(true)
    if (step === 0 || DRY.includes(kind)) audio.play(kind === 'matcha' ? 'paper' : 'pick')
    if (step === 2 && !DRY.includes(kind)) setTimeout(() => audio.play(kind === 'matcha' || kind === 'tea' ? 'stir' : 'pick'), 500)
    await world?.cookStep(step, () => audio.play('pour', { dur: 1.9 }))
    if (step === 2) goals.did('made', kind)
    setStep(step + 1); setBusy(false)
  }
  const again = () => { setKind(null); setStep(0); world?.scrap() }
  const take = (at) => {
    audio.play('pick')
    if (world) { world.hands.drop(); if (at === 'hand') world.hands.next = kind }
    setServed({ kind, left: 1, at, made: Date.now() })
    at === 'table' ? onSit() : onClose()
  }
  const d = DRINK[kind]
  const target = step === 1 && !DRY.includes(kind) ? world?.kettle : world?.extra
  return (
    <Closeup shot="kitchen" dim={0.6} label="Recipes" onClose={onClose} strip={
      !d ? <div className="courses">{MENU.map(([t, ks]) => <div key={t} className="row"><span className="note">{t}</span>{ks.map((k) => <button key={k} type="button" className="btn" onClick={() => choose(k)}>{DRINK[k].name}</button>)}</div>)}{world && [['On the hob', RECIPES], ['In the blender', BLENDS]].map(([t, list]) => <div key={t} className="row"><span className="note">{t}</span>{Object.entries(list).map(([k, r]) => <button key={k} type="button" className="btn" onClick={() => { audio.ensure(); audio.play('paper'); world.recipe.start(k); onClose() }}>{r.name}</button>)}</div>)}{world?.recipe.now && <div className="row"><button type="button" className="btn" onClick={() => { world.recipe.stop(); onClose() }}>Put the recipe away</button></div>}</div>
        : step < 3 ? <><p role="status">{d.name}, step {step + 1} of 3 <span className="note">{d.with}</span></p><div className="row"><button type="button" className="btn primary" disabled={busy} onClick={go}>{d.steps[step]}</button><button type="button" className="btn" disabled={busy} onClick={again}>Make something else</button></div></>
          : <><p role="status">{d.name}, ready</p><div className="row"><button type="button" className="btn primary" onClick={() => take(world ? 'hand' : 'desk')}>Take it with you</button><button type="button" className="btn" onClick={() => take('table')}>Sit at the table with it</button><button type="button" className="btn" onClick={again}>Make something else</button></div></>
    }>
      <div className="spots">{world && d && step < 3 && !busy && target && <Spot key={`${kind}-${step}`} id="cook" target={target} label={d.steps[step]} onClick={go} tabIndex={-1} />}</div>
    </Closeup>
  )
}
