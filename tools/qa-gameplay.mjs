import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { START, free, growth, pick, rain, sow, water } from '../src/services/growth.js'

const now = 2e9, hour = 3600000, plot = free(START)
const planted = sow(START, plot, 'lettuce', now)
assert.equal(growth(planted, now).plots[plot].k, 0)
const watered = water(planted, 0, now)
assert.equal(water(watered, 0, now + 100), watered)
assert.equal(growth(watered, now + 1.75 * hour).plots[plot].fruit[0], 1)
assert.equal(free(pick(watered, plot, 0, now + 2 * hour)), plot)
const rained = rain(planted, 'today')
assert.equal(rain(rained, 'today'), rained)

const code = await readFile(new URL('../src/three/recipe.js', import.meta.url), 'utf8')
// Test the actual plating method without constructing a WebGL world.
const Recipe = vm.runInNewContext(code.replace(/^import .*$/gm, '').replace(/^export /gm, '') + '\nRecipe')
for (const [heat, expected, text] of [[0.25, 'bad', /undercooked/], [1, 'good', /cooked just right/], [1.8, 'bad', /Burnt/]]) {
  const calls = []
  const world = { emit() {}, hooks: { say: (...args) => calls.push(args), did: event => calls.push(event), sound() {} } }
  const recipe = new Recipe(world)
  recipe.cheer = () => calls.push('cheer')
  recipe.start('eggs')
  recipe.served([['egg', heat], ['egg', heat]], {})
  assert.match(calls[0][0], text)
  assert.equal(calls[0][1], expected)
  assert.equal(recipe.end, expected)
  assert.equal(calls.includes('cooked'), expected === 'good')
  assert.equal(calls.includes('cheer'), expected === 'good')
}

globalThis.matchMedia = () => ({ matches: false })
const { GAMES } = await import('../src/three/games.js')
assert.equal(GAMES.length, 6)
for (const Game of GAMES) {
  const game = new Game()
  game.step(1 / 60, { x: 0, y: 0, dx: 0, dy: 0, go: true })
  assert(game.on, Game.title)
  for (let i = 0; i < 1200; i++) {
    const dir = i % 2 ? 1 : -1
    game.step(1 / 60, { x: dir, y: 1, dx: i % 29 === 0 ? dir : 0, dy: i % 37 === 0 ? dir : 0, go: i % 43 === 0 })
    assert(Number.isFinite(game.n) && Number.isFinite(game.best), Game.title)
  }
}
const plan = await import('../src/three/plan.js')
const navSource = await readFile(new URL('../src/three/nav.js', import.meta.url), 'utf8')
const House = vm.runInNewContext(navSource.replace(/^import .*$/gm, '').replace(/^export /gm, '') + '\nHouse', plan)
const house = new House(() => 0)
const clearing = house.on(plan.LEVELS[-1])
const ladder = plan.LADDERS.down
const foot = plan.toWorld('porch', ...ladder.foot)
assert(clearing(...foot), 'The lower ladder can be approached')
assert(!clearing(...plan.toWorld('porch', ladder.x, ladder.z)), 'The rungs block walking')
const player = { x: foot[0], z: foot[1] }
house.move(player, 1, 0, clearing)
assert(player.x < plan.toWorld('porch', ladder.x, ladder.z)[0], 'Walking stops before the ladder')

let showerShut = true
const showerHouse = new House(() => 0, () => showerShut)
const showerEntry = plan.toWorld('bath', 3.17, 1.38)
const showerTray = plan.toWorld('bath', 3.21, 0.66)
assert.equal(showerHouse.path(showerEntry, showerTray).length, 0)
showerShut = false
assert(showerHouse.path(showerEntry, showerTray).length > 0, 'Opening the shower makes its tray reachable')
showerShut = true
assert.equal(showerHouse.path(showerEntry, showerTray).length, 0)

console.log('Gameplay regressions passed, including lower ladder collision and shower navigation')
