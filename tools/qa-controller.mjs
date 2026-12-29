// The controller's own arithmetic and its button table. Run: node tools/qa-controller.mjs
import assert from 'node:assert/strict'
globalThis.document = { documentElement: { style: { setProperty() {} } } }; globalThis.matchMedia = () => ({ matches: false }); const kept = {}; globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v }, removeItem: (k) => { delete kept[k] } }
const { build } = await import('vite'), out = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: 'src/services/controller.js', formats: ['es'] }, rollupOptions: { preserveEntrySignatures: 'strict' } } })
const { stick, controller } = await import('data:text/javascript,' + encodeURIComponent([out].flat()[0].output[0].code))
assert.deepEqual(stick(0.1, 0.1), [0, 0]); assert.deepEqual(stick(0, 0), [0, 0]) // a worn stick at rest does nothing
const [x, y] = stick(0.9, 0.9); assert.ok(Math.hypot(x, y) <= 1.0001) // corners are not faster
const [a, b] = stick(0.3, 0.6); assert.ok(Math.abs(b / a - 2) < 1e-9) // direction is kept
assert.ok(stick(0.5, 0, 2)[0] < stick(0.5, 0)[0]) // the curve is gentle first
const input = {}; controller.world = { input, emit() {} }; controller.moving = true; input.f = 1; controller.letGo(); assert.deepEqual(input, { f: 0, s: 0 }) // unplugged while walking: you stop
console.log('Controller checks passed')
