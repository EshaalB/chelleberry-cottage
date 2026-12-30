import { DECOR_VERSION } from '../three/layout'
import { money } from '../services/purse'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppProvider, useApp } from './AppProvider'
import { WorldProvider, useWorld } from './WorldProvider'
import Start from '../components/Start'
import Menu, { isPage } from '../components/Menu'
import { DeskShut } from '../components/OldPin'
import { goals } from '../services/goals'
import { useGoals } from '../hooks/useGoals'
import Room from '../components/Room'
import { Guard, Toasts } from '../components/Shell'
import { useLocalState, useStoredState } from '../hooks/usePersistentState'
import { kvGet, listDiaries, loadImage, saveDiary, settings } from '../services/storage'
import { audio } from '../services/audio'
import { fullStyle } from '../content/style'
import { DECOR_DEFAULT, DESK_DEFAULT, THINGS, upgradeDecor } from '../three/world'
import { lineFor } from '../content/lines'
import { BEDS, ONE, START, clear, damp, free, growth, pick, rain, settled, sow, wait, water } from '../services/growth'
import Kitchen, { DRINK } from '../components/Kitchen'
import Alarm, { Bell } from '../components/Alarm'

// panels load when they are first wanted, and all of them once the house is up: nothing you open later depends on the connection
const panels = [], later = (load) => { panels.push(load); return lazy(load) }
const Knit = later(() => import('../components/Knit'))
const Desk = later(() => import('../components/Desk'))
const Mat = later(() => import('../components/Mat'))
const Window = later(() => import('../components/Window'))
const Bowl = later(() => import('../components/Bowl'))
const Wardrobe = later(() => import('../components/Wardrobe'))
const DollView = later(() => import('../components/DollView'))
const Books = later(() => import('../components/Books'))
const Note = later(() => import('../components/Note'))
const Photo = later(() => import('../components/Photo'))
const Decorate = later(() => import('../components/Decorate'))
const Seat = later(() => import('../components/Seat'))
const Play = later(() => import('../components/Play'))
const Seeds = later(() => import('../components/Seeds'))
const Furnish = later(() => import('../components/Furnish'))

export default function App() {
  return <AppProvider><WorldProvider><Shell /></WorldProvider><Toasts /></AppProvider>
}
function Shell() {
  const [inside, setInside] = useState(false)
  const go = useCallback((to) => setInside(to || 'garden'), []), leave = useCallback(() => { audio.stopAllAmbient(); setInside(false) }, [])
  return inside ? <Home to={inside} onLeave={leave} /> : <Start onStart={go} />
}

const FREE = ['photo', 'decorate'], SEAT = ['toilet', 'deskchair', 'sofa', 'windowseat', 'bed', 'table', 'table2', 'bench', 'charpai', 'pond', 'tub', 'swing']
const onDesk = (s) => (s && !['hand', 'table'].includes(s.at) ? s : null)
const today = () => new Date().toLocaleDateString('en-CA')

function Home({ to, onLeave }) {
  const { time, sky, key, reportError } = useApp()
  const { world } = useWorld()
  const [scene, setScene] = useState(null)
  const [picked, setPicked] = useState(null) // the picture you pointed at
  const [panel, setPanel] = useState(null)
  const [decor, setDecor, ready] = useStoredState('decor-3d', null, { onError: reportError })
  const [served, setServed] = useLocalState('served', null)
  const [care, setCare] = useLocalState('care', { date: today(), done: [] })
  const [diaries, setDiaries] = useState([])
  const [style, setStyle] = useStoredState('style', null, { onError: reportError })
  const [house, setHouse, houseReady] = useStoredState('house', null, { onError: reportError })
  const [kept, setGarden] = useLocalState('garden', START)
  const garden = useMemo(() => settled(kept), [kept]), grow = useCallback((fn) => setGarden((g) => fn(settled(g))), [setGarden])
  const [plot, setPlot] = useState(null)
  const { toast } = useApp()
  const cheer = useCallback((text, pts) => { toast(`Done: ${text.charAt(0).toLowerCase()}${text.slice(1)}. ${money(pts)}`, 'good'); audio.play('done') }, [toast])
  useGoals(cheer)
  const place = world?.place ?? 'hall'

  useEffect(() => { const t = setTimeout(() => panels.forEach((load) => load().catch(() => {})), 2500); return () => clearTimeout(t) }, [])
  useEffect(() => { world?.setMode(time, sky) }, [world, time, sky])
  useEffect(() => { if (!world || to === 'garden') return; const t = setTimeout(() => world.visit(to), 900); return () => clearTimeout(t) }, [world, to]) // where you asked to be walked to on the way in

  const look = useMemo(() => fullStyle(style), [style])
  useEffect(() => { const t = setTimeout(() => world?.setStyle(look), 30); return () => clearTimeout(t) }, [world, look])
  // the house as you left it: lamps, doors, drawers
  const restored = useRef(false)
  useEffect(() => {
    if (!world || !houseReady) return
    if (!restored.current) { restored.current = true; try { world.restore(house) } catch (e) { reportError(e, 'Some things couldn’t be put back where you left them') } }
    world.hooks.save = setHouse
    return () => { world.hooks.save = null }
  }, [world, houseReady]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!world) return
    world.hooks.say = toast
    world.hooks.panel = setPanel
    world.hooks.did = (...a) => goals.did(...a); goals.seen = (on) => world.signs.did(on)
    world.hooks.watered = (i) => grow((g) => water(g, i)) // a bed that is still damp is left as it is
    world.hooks.made = (kind) => {
      setServed({ kind, left: 1, at: 'hand', made: Date.now() })
      goals.did('made', kind)
      toast(kind === 'toast' ? 'Toast and butter, by the toaster' : 'Warm milk, by the microwave')
    }
    world.hooks.served = setServed
    // something you arranged yourself, carried somewhere else
    world.hooks.moved = (id, to) => setDecor((l) => l?.map((d) => (d.id === id ? { ...d, ...to, face: undefined } : d)) ?? l)
    // furniture stood somewhere else, seen from above
    world.hooks.stood = (id, to, set) => setDecor((l) => (l?.some((d) => d.id === id) ? l.map((d) => (d.id === id ? { ...d, ...to } : d)) : [...(l ?? []), { id, kind: 'set', preset: set, scale: 1, v: DECOR_VERSION, ...to }]))
    return () => { world.hooks.say = world.hooks.panel = world.hooks.did = world.hooks.made = world.hooks.served = world.hooks.moved = world.hooks.stood = null }
  }, [world]) // eslint-disable-line react-hooks/exhaustive-deps
  // everything out there grows by the clock, a little at a time while you look
  useEffect(() => {
    if (!world) return
    const tell = () => { world.setGarden(growth(garden)); world.setBeds(Array.from({ length: BEDS }, (_, i) => (damp(garden, i) ? 1 : 0))) }
    tell(); if (place !== 'garden') return
    const t = setInterval(tell, 12000); return () => clearInterval(t)
  }, [world, garden, place])
  useEffect(() => { if (sky === 'rain') grow((g) => rain(g, today())) }, [sky]) // eslint-disable-line react-hooks/exhaustive-deps
  const line = useLine({ world, place, sky, served: onDesk(served), garden, quiet: Boolean(scene || panel) })

  // first visit to the 3D room: bring anything hung in the old one with us
  useEffect(() => { if (ready && !decor) kvGet('decor', null).then((old) => setDecor(old ? upgradeDecor(old) : DECOR_DEFAULT)).catch(() => setDecor(DECOR_DEFAULT)) }, [ready, decor, setDecor])
  const urls = useRef({})
  const photo = useCallback(async (id) => {
    if (!key) return null
    try { const p = await loadImage(key, id); return p ? (urls.current[id] ??= URL.createObjectURL(p.blob)) : null } catch (e) { reportError(e, 'One of your photos couldn’t be opened'); return null }
  }, [key, reportError])
  useEffect(() => { if (ready && decor?.length && decor.some((d) => !(d.v >= DECOR_VERSION))) setDecor(upgradeDecor(decor)) }, [ready, decor, setDecor]) // the rooms have grown since
  useEffect(() => { if (world && decor) world.setDecor(decor, photo) }, [world, decor, photo])
  const refresh = useCallback(async () => {
    if (!key) return
    try {
      let l = await listDiaries(key)
      if (!l.length && !settings.get('seeded', false)) {
        settings.set('seeded', true)
        await saveDiary(key, { title: 'Daily Thoughts', color: 'sage', icon: 'leaf', ribbon: 'rose', paper: 'lined', order: Date.now() })
        l = await listDiaries(key)
      }
      setDiaries(l)
    } catch (e) { reportError(e, 'Your diaries couldn’t be opened') }
  }, [key, reportError])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => { if (scene !== 'desk') world?.setDiaries(diaries) }, [world, diaries, scene])
  useEffect(() => { kvGet('desk-3d', null).then((l) => world?.setDesk(l ?? DESK_DEFAULT)).catch(() => {}) }, [world])
  useEffect(() => { world?.setServed(served) }, [world, served])

  const now = care.date === today() ? { ...care, done: care.done.filter((x) => typeof x === 'number') } : { date: today(), done: [] }
  const ticks = now.done.join()
  useEffect(() => { world?.setCare(ticks ? ticks.split(',').map(Number) : []) }, [world, ticks])
  const toggleCare = (i) => setCare({ date: today(), done: now.done.includes(i) ? now.done.filter((x) => x !== i) : [...now.done, i] })

  // leaving: nothing personal stays on show outside
  useEffect(() => () => {
    world?.setDiaries([])
    world?.setDecor(DECOR_DEFAULT)
    world?.setServed(null)
    world?.setCare([])
    Object.values(urls.current).forEach(URL.revokeObjectURL)
    urls.current = {}
  }, [world])

  // one plant at a time: plant it, see how it is doing, or take what is ripe
  const tend = (t) => {
    if (t.state === 'empty') { setPlot(t.plot); setScene('seeds'); return }
    if (t.state === 'growing') { setPlot(t.plot); setScene('seeds'); return }
    const c = t.plot === 'tree' ? 'apples' : t.plot === 'mango' ? 'mangoes' : garden.plots[t.plot]?.c; if (!c || !world.pickFrom(t)) return
    const sown = garden.plots[t.plot]?.at > 0; grow((g) => pick(g, t.plot, t.i)); goals.did('pick', c); if (sown) goals.did('harvest', c)
  }
  const plant = async (c) => {
    const id = plot
    setScene(null)
    await world.sowAt(id)
    grow((g) => sow(g, id, c))
    goals.did('plant', c)
    toast(`${ONE[c].charAt(0).toUpperCase()}${ONE[c].slice(1)} seed is in. It’ll come up on its own; water makes it quicker`)
  }
  const open = (t) => {
    setPanel(null)
    if (t.door) return void world.setDoor(t.door, !world.doors[t.door].open)
    if (t.do) return void t.do()
    if (t.climb) return void world.climb(t.climb)
    if (t.item) return void world.hands.take(t.item)
    if (t.act) return void world.hands.do(t.act)
    if (t.part) { const opening = !world.isOn(t.part); world.toggle(t.part); if (t.part === 'wardrobe' && opening && !world.hands.held) setPanel('wardrobe'); return }
    if (t.run) { world.run(t.run); if (t.bed !== undefined) { if (damp(garden, t.bed)) toast('That bed is still damp'); grow((g) => water(g, t.bed)) } return }
    if (t.id === 'sow') { const id = free(garden); return id ? void tend({ state: 'empty', plot: id }) : toast('Every bed is full. Dig something up, or pick what’s ripe, to make room') }
    if (t.plot) return void tend(t)
    setPicked(t.decor ?? null); setScene(t.scene ?? t.id)
  }
  const close = useCallback(() => setScene((s) => { requestAnimationFrame(() => document.querySelector(`[data-object="${s}"]`)?.focus({ preventScroll: true })); return null }), [])
  const p = { onClose: close }, sat = useRef(false), leaveDesk = () => { if (!sat.current) return close(); sat.current = false; setScene('deskchair') } // from the chair, back to the chair
  return (
    <>
      <Room onOpen={open} busy={Boolean(scene) && !FREE.includes(scene)} free={FREE.includes(scene)} panel={panel} onPanel={setPanel} />
      {isPage(panel) && <Menu page={panel} onClose={() => setPanel(null)} onOpen={open} onStyle={(part) => { setPicked(part); setPanel('style') }} onLeave={onLeave} />}
      <Bell busy={scene === 'alarm'} />
      <p className={`line ${line ? '' : 'is-away'}`} role="status">{line}</p>
      <Guard onReset={close}>
        <Suspense fallback={null}>
          {panel === 'wardrobe' && <Wardrobe onClose={() => setPanel(null)} />}
          {panel === 'style' && <Furnish first={picked} style={look} setStyle={setStyle} onClose={() => setPanel(null)} />}
          {(SEAT.includes(scene) || scene?.startsWith('seat-')) && <Seat id={scene} {...p} onUse={open} onKnit={['bed', 'sofa'].includes(scene) ? () => setScene(`knit-${scene}`) : null} served={served} setServed={setServed} onDesk={scene === 'deskchair' ? () => { sat.current = true; setScene('desk') } : null} />}
          {scene === 'handheld' && <Play {...p} />}
          {scene === 'knit' && <Knit {...p} />}
          {(scene === 'knit-bed' || scene === 'knit-sofa') && <Knit at={scene} onClose={() => setScene(scene.slice(5))} />}
          {scene === 'photo' && <Photo {...p} />}
          {scene === 'doll' && <DollView {...p} first={picked} setDecor={setDecor} />}
          {scene === 'desk' && !key && <DeskShut onClose={leaveDesk} />}
          {scene === 'desk' && key && <Desk onClose={leaveDesk} diaries={diaries} refresh={refresh} care={now} toggleCare={toggleCare} served={onDesk(served)} setServed={setServed} />}
          {scene === 'mat' && <Mat {...p} />}
          {scene === 'alarm' && <Alarm {...p} />}
          {scene === 'window' && <Window {...p} />}
          {scene === 'bowl' && <Bowl {...p} />}
          {scene === 'books' && <Books {...p} />}
          {scene === 'kitchen' && <Kitchen {...p} setServed={setServed} onSit={() => {
            setScene(null)
            const t = THINGS.find((q) => q.id === 'table')
            world.approach(t).then((ok) => ok && setScene('table'))
          }} />}
          {scene === 'note' && <Note {...p} />}
          {scene === 'seeds' && plot && <Seeds {...p} plant={garden.plots[plot]} hours={wait(garden, plot)} grown={growth(garden).plots[plot]?.k ?? 0} onSow={plant} onClear={() => {
            setScene(null)
            audio.play('dig')
            grow((g) => clear(g, plot))
          }} />}
          {scene === 'decorate' && decor && <Decorate {...p} first={picked} decor={decor} setDecor={setDecor} />}
        </Suspense>
      </Guard>
    </>
  )
}

/** Something you planted yourself, ready or on its way. */
const grown = (g) => {
  const k = growth(g).plots, mine = Object.keys(k).filter((id) => g.plots[id].at > 0)
  return { ready: k[mine.find((id) => k[id].fruit.some((f) => f >= 1))]?.c, coming: k[mine.find((id) => k[id].k > 0.05 && k[id].k < 1)]?.c }
}
/** At most one quiet line on coming into a room, and not every time. */
function useLine({ world, place, sky, served, garden, quiet }) {
  const [line, setLine] = useState('')
  const said = useRef(new Set())
  const [away] = useState(() => { const t = settings.get('last-here', 0); settings.set('last-here', Date.now()); return t ? (Date.now() - t) / 86400000 : 0 })
  const now = useRef(null)
  now.current = { sky, served, quiet, drink: served && DRINK[served.kind]?.name, ...grown(garden), wet: world?.sky.wet ?? 0, away }
  useEffect(() => {
    if (!world || said.current.has(place)) return
    let off
    const t = setTimeout(() => {
      if (now.current.quiet) return
      const turn = settings.get('lines', {}), n = turn[place] ?? 0
      said.current.add(place); settings.set('lines', { ...turn, [place]: n + 1 })
      setLine(lineFor(place, { ...now.current, turn: n }) ?? '')
      off = setTimeout(() => setLine(''), 6500)
    }, 1600)
    return () => { clearTimeout(t); clearTimeout(off); setLine('') }
  }, [world, place])
  return quiet ? '' : line
}
