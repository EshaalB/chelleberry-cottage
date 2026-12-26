import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react'
import { useWorld } from '../app/WorldProvider'
import { Closeup } from './Shell'
import { A, GAMES, menu } from '../three/games'
import { audio } from '../services/audio'
import { goals } from '../services/goals'
import { settings } from '../services/storage'
import { listen } from './listen'

const DIR = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }

/** Pick up the old handheld, choose one of its games and play it. */
export default function Play({ onClose }) {
  const { world } = useWorld()
  const [at, setAt] = useState(null) // which game is on, or null for the list
  const list = useMemo(() => GAMES.map((G) => { const g = new G(); g.best = settings.get(`best-${G.id}`, 0); return g }), [])
  const pick = useRef(Math.max(0, GAMES.findIndex((G) => G.id === settings.get('last-game')))), held = useRef(new Map()), k = useRef({ dx: 0, dy: 0, go: false }), now = useRef(at)
  now.current = at

  useEffect(() => {
    if (!world) return
    world.hold('handheld'); world.setDim(0.4)
    let last = performance.now(), raf
    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000), i = now.current, p = k.current, h = [0, 0]; last = t; k.current = { dx: 0, dy: 0, go: false }
      held.current.forEach(([x, y]) => { h[0] = x || h[0]; h[1] = y || h[1] })
      if (i === null) {
        if (p.dy) { pick.current = (pick.current + p.dy + GAMES.length) % GAMES.length; audio.play('tick') }
        if (p.go) { settings.set('last-game', GAMES[pick.current].id); audio.play('soft'); setAt(pick.current) }
        world.blit(world.screens.handheld, (g) => menu(g, pick.current, list.map((q) => q.best)))
      } else {
        const g = list[i], was = g.best, ev = g.step(dt, { x: h[0], y: h[1], ...p })
        if (g.best !== was) settings.set(`best-${GAMES[i].id}`, g.best)
        if (ev) { audio.play(ev); if (GAMES[i].id === 'cairn') goals.did('stones', g.n) }
        world.blit(world.screens.handheld, (c) => g.draw(c, t / 1000))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); world.go(null); world.setDim(1); world.drop('handheld') }
  }, [world, list])
  const press = (id, d) => { held.current.set(id, d); if (d[0]) k.current.dx = d[0]; if (d[1]) k.current.dy = d[1] }, go = () => { k.current.go = true }
  useEffect(() => {
    const key = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const down = (e) => {
      const d = DIR[key(e)]
      if (d) { if (!e.repeat) press(key(e), d) } else if (((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button')) || 'efzxjk'.includes(key(e))) { if (!e.repeat) go() } else return
      e.preventDefault()
    }
    const up = (e) => held.current.delete(key(e)), off = () => held.current.clear()
    return listen([window, { keydown: down, keyup: up, blur: off }])
  }, [])
  const pad = (name, Icon, d) => {
    const up = () => held.current.delete(name)
    return <button type="button" className="btn" aria-label={name} onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      press(name, d)
    }} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => { if (e.key === 'Enter' && !e.repeat) { press(name, d); setTimeout(up, 90) } }}><Icon size={20} strokeWidth={2} /></button>
  }
  // a button you clicked would go on answering to Enter and Space, which are for the game
  const leave = at === null ? onClose : () => { document.activeElement?.blur?.(); held.current.clear(); setAt(null) }
  return (
    <Closeup shot="game" keep label={at === null ? 'Handheld games' : GAMES[at].title} onClose={onClose} onEscape={leave} back={at === null ? 'Put it down' : 'All games'} strip={
      <><p>{at === null ? A === 'A' ? 'Up and down to choose, A to play.' : 'Arrow keys or W A S D to move, Space to play.' : GAMES[at].help}</p><div className="row">{pad('Left', ChevronLeft, [-1, 0])}{pad('Up', ChevronUp, [0, -1])}{pad('Down', ChevronDown, [0, 1])}{pad('Right', ChevronRight, [1, 0])}<button type="button" className="btn primary" onPointerDown={go} onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); go() }
      }}>{A}</button></div></>
    } />
  )
}
