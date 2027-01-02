// The house as one place: six rooms and a front step, each its own small scene with its own light,
// joined at the doorways. React talks to this through plain methods.
import * as THREE from 'three'
import { CopyShader } from 'three/addons/shaders/CopyShader.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js'
import { Pass } from 'three/addons/postprocessing/Pass.js'
import { N8AOPass } from 'n8ao'
import { surfaces } from './textures'
import { craft, craftIn, ports, base, cut, keep, bake, makeMaterials, dyed, Slots, lite, alike, kinds } from './materials'
import { bakeRoom } from './bake'
import { Kit, box, cyl, lathe, noise, detail, V, sheet, fbm, tint, clamp, damp, ease, turn } from './geo'
import * as S from './set'
import * as LV from './living'
import { bedroomParts } from './bedroom'
import { Television, TV, VIEWS, remote } from './tv'
import { Plots, plotAt } from './plants'
import * as KT from './kitchen'
import * as HL from './hall'
import * as P from './props'
import { prop } from './library'
import { bring } from './nature'
import { fetchYou } from './figure'
import { PLACE, digital, microwave, kettle } from './placed'
import * as B from './bath'
import * as G from './garden'
import { kit, part, wallSwitch, spill, bubbles, soap } from './fittings'
import { House, R } from './nav'
import { hose, LENGTH } from './hose'
import { leavesOnTheWind } from './way'
import { simply, around } from './simple'
import { inkFor } from './petbody'
import { beam } from './air'
import { TAAPass } from './taa'
import { LOOKS, options } from '../services/options'
import { settings } from '../services/storage'
import { COLD, HOB, ROOMS, DOORS, WINDOWS, PORCH, SWING, rect as rectOf, T, toWorld, toLocal, point, vector, worldBox, side, seated, LOFT } from './plan'
import { arrive } from '../content/weather'
import { light, mix, LAMPS, lampOn, graded, crisp, sunAt } from './modes'
import { SHOTS, SEATS, TOPS, grown, moved, swapped, outward, inward, flush, FACE, onBreast, DESK_DEFAULT, DECOR_DEFAULT, upgradeDecor, wider, movedIn } from './layout'
import { Knitting } from './knit'
import { Laundry, TOWEL } from './clothes'
import { Grub, muddy } from './grub'
import { Blender } from './blender'
import { Bin, cleaningCupboard, cleaningParts, cleaningThings } from './cleaning'
import { THINGS, DOOR_THINGS, PLACES } from './things'
import { SETS, Sets, stood, unstood, quarter } from './sets'
import { Recipe } from './recipe'
import { makeDoors } from './doors'
import { inWay, clash, shoulders, shut, bump } from './ajar'
import { Hands, FILL } from './hands'
import { Outline } from './outline'
import { Doll } from './doll'
import { Body } from './body'
import * as CZ from './cosy'
import { Pets } from './pets'
import { Birds } from './birds'
import { Yard } from './yard'
import { Aim } from './aim'
import * as DI from './dishes'
import { Worry } from './worry'
import { Together } from './together'
import { GUIDES } from '../content/guides'
import { clock } from '../services/clock'
import { goals } from '../services/goals'
import { PIGMENT, ROOM_PIGMENT, STYLE_DEFAULT } from '../content/style'
import { View, wetGlass, canvasTex, sparks, time, air } from './fx'
import { Weather, wx, foot, ripple } from './weather'
import { Signs } from './signs'
import { Prints } from './prints'

/** How far to carry the eye so that the big window looks out of its copy in the garden's wall, and what of the garden to fold away. */
const backView = () => { const [a] = toWorld('living', (WINDOWS.living.x0 + WINDOWS.living.x1) / 2, 0); return { dx: toWorld('garden', (WINDOWS.back.x0 + WINDOWS.back.x1) / 2, 0)[0] - a } } // nothing is cut away: the garden's own wall has no inside to see, and folding it down drags the porch roof across the glass
export { THINGS, PLACES, DESK_DEFAULT, DECOR_DEFAULT, upgradeDecor }
/** From one view to another, e of the way: your head turns evenly, the short way round. Blending the points looked at would whip it round halfway. */
const turned = (a, b, e) => {
  const [p, q] = [a, b].map(({ pos, tgt }) => { const [x, y, z] = tgt.map((v, i) => v - pos[i]), l = Math.hypot(x, y, z); return [Math.atan2(x, z), Math.asin(y / l), l] }), d = q[0] - p[0]
  const yaw = p[0] + Math.atan2(Math.sin(d), Math.cos(d)) * e, up = p[1] + (q[1] - p[1]) * e, l = p[2] + (q[2] - p[2]) * e
  return [Math.sin(yaw) * Math.cos(up) * l, Math.sin(up) * l, Math.cos(yaw) * Math.cos(up) * l]
}
/** Getting into the bath: when, where your eyes are, and which way they look. Beside it, one leg over, standing in it; before that where you stood, after it lying down. */
const INTO = [[0.22, [1.76, 1.5, 1.24], [-0.3, -0.75, -0.55]], [0.5, [1.82, 1.55, 0.9], [-0.6, -0.75, -0.2]], [0.7, [1.88, 1.5, 0.58], [-1, -0.85, 0]]]
/** Up the ladder to bed: beside its foot, on it, over the edge of the loft. Positions are in the living room. */
const CLIMB = [[0.22, [5.06, 1.55, 2.55], [0, 0.25, 1]], [0.5, [5.06, 2.45, 2.62], [0.1, 0.1, 1]], [0.74, [5.3, 3.14, 3.35], [0.6, -0.3, 0.8]]]
/** One smooth line through all of that, k of the way along from view a to view b (Hermite: the speed at each point is the slope between its neighbours, so it never stops on the way). */
const over = (a, b, k, way = INTO, room = 'bath') => {
  const at = (t, p, d) => [t, ...p, Math.atan2(d[0], d[2]), Math.asin(d[1] / Math.hypot(...d))], view = (t, v) => at(t, v.pos, v.tgt.map((q, i) => q - v.pos[i]))
  const pts = [view(0, a), ...way.map(([t, p, d]) => { const o = point(room, p); return at(t, o.toArray(), point(room, p.map((v, i) => v + d[i])).sub(o).toArray()) }), view(1, b)]
  for (let i = 1; i < pts.length; i++) pts[i][4] = pts[i - 1][4] + turn(pts[i - 1][4], pts[i][4])
  const i = Math.min(pts.length - 2, Math.max(0, pts.findIndex((p) => p[0] > k) - 1 + (k >= 1 ? pts.length : 0))), A = pts[i], B = pts[i + 1], h = B[0] - A[0], u = clamp((k - A[0]) / h, 0, 1), slope = (n, j) => (n > 0 && n < pts.length - 1 ? (pts[n + 1][j] - pts[n - 1][j]) / (pts[n + 1][0] - pts[n - 1][0]) : 0)
  const [x, y, z, yaw, up] = [1, 2, 3, 4, 5].map((j) => (2 * u ** 3 - 3 * u * u + 1) * A[j] + (u ** 3 - 2 * u * u + u) * h * slope(i, j) + (3 * u * u - 2 * u ** 3) * B[j] + (u ** 3 - u * u) * h * slope(i + 1, j)), c = Math.cos(up)
  return { pos: [x, y, z], tgt: [x + Math.sin(yaw) * c, y + Math.sin(up), z + Math.cos(yaw) * c] }
}
/** Where you begin: on the garden path, facing the house. */
/** How much of the all-round light each room keeps, so that you do not step from a dim one into a glaring one. */
const EVEN = { living: 0.75, kitchen: 0.5, hall: 0.7, bath: 1.05 }
const GATE = { x: toWorld('garden', G.pathX(6.9), 0)[0], z: toWorld('garden', 0, 6.9)[1], yaw: Math.PI, pitch: 0.02 }
const WEST = { dx: 0 } // the far wall of the living room looks straight out into the pines
const DESK_CLEAR = { lamp: 0.66, pens: 0.42, candle: 0.48 } // how far from the wall each may come, as a share of the desk
const CHEW = 2.6 // how long a mouthful takes, in seconds
const FEET = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] // where the soles are tried
const EYE = 1.52, LOW = 0.95, WALK = 1.7, RUN = 3.2, CREEP = 0.95, LEAP = 2.7, G9 = 9.8 // metres and seconds
/** The markers on the sill. */
const PENS = { blue: '#2f6fb0', red: '#c8402f', yellow: '#e0a91e', green: '#3f8a4c', white: '#f4efe2' }
const FINGER = 30, FULL = [-1, -1, 1, 1], TB = LV.TABLE
const only = import.meta.env?.DEV && new URLSearchParams(location.search).get('only') // the test page can build just the rooms it needs
const ORDER = ['garden', 'hall', 'living', 'kitchen', 'bath'].filter((id, i) => i < 2 || !only || only.includes(id))
// what the house keeps as you left it (water, flames and appliances are not left running)
/** Strings of lights: what each colour is called, and the colour of the bulbs, one after the other. */
const TONES = [['warm gold', [1, 0.6, 0.27]], ['soft pink', [1, 0.42, 0.5]], ['sea blue', [0.3, 0.62, 1]], ['leaf green', [0.42, 0.95, 0.4]], ['many colours', [1, 0.6, 0.27], [1, 0.3, 0.34], [0.32, 0.62, 1], [0.45, 0.95, 0.42]]]
const WICK = V(0.34, 1.16, 2.33), EMBER = new THREE.Color(1, 0.62, 0.3) // the candle by the basin: a little out from the wall, or it burns a white spot on the tiles
const KEEP = [...LAMPS, 'curtains', 'curtains-desk', 'pen-gate', 'blind', 'fire', 'tv', 'wardrobe', 'robe-drawer', 'robe-under', 'robe-socks', 'bedside', 'nook-1', 'nook-2', 'nook-3', 'desk-left', 'desk-right', 'cupboard', 'cupboard-low', 'pantry', 'cleaning', 'cabinet', 'lid', 'shower-door', 'bath-plug', 'basin-plug', 'hall-drawer', 'covers', 'washer-door', 'dryer-door']

/** No graphics chip at all, or one the browser has been told not to use: the processor draws everything. */
const chipless = (r) => {
  const g = r.getContext(), i = g.getExtension('WEBGL_debug_renderer_info')
  return Boolean(i) && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)))
}
/** How fast is this graphics chip, really? Paints a heavy square a few times and takes the best time, in ms. */
function trial(r) {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, depthBuffer: false }), px = new Uint16Array(4), scene = new THREE.Scene(), cam = new THREE.Camera()
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 v; uniform float k; void main(){ vec3 a = vec3(v, k); for (int i = 0; i < 220; i++) { a = fract(sin(a.yzx * 12.99 + a * 78.2) * 437.5) + a * .5; } gl_FragColor = vec4(a, 1.); }' })
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; scene.add(q)
  const go = (n) => {
    const t = performance.now()
    r.setRenderTarget(rt)
    for (let i = 0; i < n; i++) { m.uniforms.k.value = i * 0.1; r.render(scene, cam) }
    r.readRenderTargetPixels(rt, 0, 0, 1, 1, px)
    return (performance.now() - t) / n
  }
  go(1); let best = go(1), spent = best
  while (spent < 90 && best < 40) { const t = go(4); best = Math.min(best, t); spent += t * 4 } // chips doze: give it a moment to wake up
  r.setRenderTarget(null); rt.dispose(); m.dispose(); q.geometry.dispose()
  return best
}
const MILK = new THREE.Color('#fdf8f4'), NOON = new THREE.Color('#eef0f6')
/** Where the furniture stands, from above, blurred: see `base` in materials.js. */
function footOf(id, solids) {
  const N = 128, [x0, z0, x1, z1] = rectOf(id, ROOMS[id].size), w = x1 - x0, d = z1 - z0; let a = new Float32Array(N * N)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + ((i + 0.5) / N) * w, z = z0 + ((j + 0.5) / N) * d; if (solids.some((s) => (s[4] ? ((x - s[0]) / s[2]) ** 2 + ((z - s[1]) / s[3]) ** 2 < 1 : x > s[0] && x < s[2] && z > s[1] && z < s[3]))) a[j * N + i] = 1 }
  for (let pass = 0; pass < 6; pass++) { const along = pass % 2, r = Math.max(1, Math.round((0.11 * N) / (along ? d : w))), b = new Float32Array(N * N)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let t = 0; for (let k = -r; k <= r; k++) { const x = along ? i : i + k, y = along ? j + k : j; if (x >= 0 && y >= 0 && x < N && y < N) t += a[y * N + x] } b[j * N + i] = t / (r * 2 + 1) } a = b }
  const map = new THREE.DataTexture(Uint8Array.from(a, (v) => v * 255), N, N, THREE.RedFormat); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true
  return { map, at: new THREE.Vector4(x0, z0, 1 / w, 1 / d) }
}
/** Where daylight comes into each room: the middle of its two biggest openings, and how much each lets in. */
const DAY = { living: [[[3.75, 1.6, 0], 1.15], [[7.2, 1.6, 2.1], 0.8]], hall: [[[1.02, 1.5, 0], 0], [[1.02, 1.5, 5.4], 0.9]], kitchen: [[[2.69, 1.65, 0], 1.8], [[2.69, 1.65, 0], 0]], bath: [[[1.5, 1.7, 0], 1.15], [[1.5, 1.7, 0], 0]] }
const BELOW = new THREE.Color(0.72, 0.64, 0.54) // what a wooden floor sends back up
const MADE = ['hall', 'living', 'bath', 'kitchen', 'garden'] // rooms drawn as if made by hand
const SOFT = ['knit', 'knit-bed', 'knit-sofa', 'bowl', 'alarm', 'focus'] // close looks at one thing, with nothing to read around it
const INPUT = ['pointermove', 'pointerdown', 'pointerup', 'keydown', 'wheel', 'touchmove'] // any of these: somebody is playing
const SLOW = 10 // ms for the trial above which only Low will do
const FAST = 3 // and below which a computer starts at High (a Radeon 780M takes about 2)
const PIXELS = [1.5e6, 2e6, 3e6] // the most each level will draw, however big the screen is
function pickTier(r) {
  const q = new URLSearchParams(location.search).get('quality')
  if (import.meta.env.DEV && q) return Number(q)
  if (options.detail) return options.detail // chosen by hand
  if (chipless(r)) return -1
  if (options.detail === 0) return 0
  // what an earlier visit settled on. 'mhut.judged': once, forget the guesses made before High could be given at the start
  const last = localStorage.getItem('mhut.judged') ? Number(localStorage.getItem('mhut.auto') ?? NaN) : NaN
  if (last >= 0 && last <= 2) return last
  const phone = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory ?? 8, cores = navigator.hardwareConcurrency ?? 4
  // the best this device can be expected to hold; #pace takes it down if the frames say otherwise. A phone stops at Medium: heat
  const ms = mem <= 2 || cores <= 2 || (phone && mem <= 4) ? Infinity : trial(r), t = ms > SLOW ? 0 : !phone && mem >= 8 && cores >= 8 && ms < FAST ? 2 : 1
  try { localStorage.setItem('mhut.auto', String(t)); localStorage.setItem('mhut.judged', '1') } catch { /* fine */ }
  return t
}
/** First step of the picture: every room you can see from here, furthest first, into one buffer. */
class RoomsPass extends Pass {
  constructor(world) { super(); this.world = world; this.needsSwap = false } // needsSwap is read by the composer: it says the picture is already in the right buffer
  /** Smooth edges cost only while there are edges to draw: the rooms get a sheet of their own for it, and every step after that works on a plain copy. */
  render(r, _, read) {
    const w = this.world, t = w.crisp; if (!t.samples) return w.drawRooms(read)
    w.drawRooms(t); this.quad ??= new FullScreenQuad(new THREE.ShaderMaterial({ ...CopyShader, uniforms: { tDiffuse: { value: null }, opacity: { value: 1 } }, depthTest: false, depthWrite: false }))
    this.quad.material.uniforms.tDiffuse.value = t.texture; r.setRenderTarget(read); this.quad.render(r); r.setRenderTarget(null)
  }
}

const NOWHERE = new THREE.PerspectiveCamera(1, 1, 0.01, 0.02); NOWHERE.position.y = -500
/** Lets one picture be drawn before going on. */
let house // the one being built: while the start screen's picture hides it, there is no movement to keep smooth, so no waiting for the screen either
const breathe = () => new Promise((ok) => (house?.unseen ? setTimeout(ok) : document.hidden ? setTimeout(ok, 16) : (requestAnimationFrame(() => setTimeout(ok)), setTimeout(ok, 50)))) // covered by another window, a browser draws once a second: the house doesn't wait for that
export class World {
  constructor(canvas) {
    house = this; this.canvas = canvas; this.coarse = matchMedia('(pointer: coarse)').matches; this.fine = this.coarse ? 2 : 4 // a phone's dots are small enough to do with half the edge smoothing
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: matchMedia('(pointer: coarse)').matches ? 'default' : 'high-performance', stencil: false }))
    // asking after every shader makes the browser stop and wait for it: only when looking for a fault (?shaders)
    r.debug.checkShaderErrors = import.meta.env.DEV && /[?&]shaders/.test(location.search)
    if (import.meta.env.DEV && window.cold) window.cold(r.getContext())
    this.auto = pickTier(r); this.tier = Math.max(0, this.auto); if (import.meta.env.DEV) this.trial = () => trial(r)
    this.opt = options.all(this.auto); this.simple = Boolean(this.opt.simple); this.off = options.on(() => this.setOptions()); this.bare = !this.opt.outside; this.way = leavesOnTheWind()
    detail.k = this.simple ? 0.42 : [0.7, this.coarse ? 0.7 : 0.85, 1][this.tier]; lite.on = this.tier === 0
    r.toneMapping = THREE.NeutralToneMapping // painted colours should come out as they were mixed
    r.shadowMap.enabled = !this.simple
    r.shadowMap.type = THREE.VSMShadowMap
    r.shadowMap.autoUpdate = false
    r.info.autoReset = false
    r.setClearColor(0x000000, 1)
    this.scale = 1; this.count = 0
    this.envSize = this.tier === 2 ? 128 : 64
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.05, 480)
    this.slots = new Slots()
    this.slots.own = (name, v, room) => (MADE.includes(room) && v === STYLE_DEFAULT.color[name] ? ROOM_PIGMENT[room]?.[name] ?? PIGMENT[name] : null)
    for (const [k, v] of Object.entries(STYLE_DEFAULT.color)) this.slots.set(k, v, STYLE_DEFAULT.pattern[k])
    this.hot = new Map(); this.listeners = new Set(); this.tweens = new Set(); this.hooks = {}
    this.rooms = {}; this.parts = {}; this.doors = makeDoors(); this.glass = []; this.dirty = new Set(); this.todo = new Set(); this.todo.add = (id) => { const o = this.rooms[id]; if (o?.half) { o.half.dispose(); o.half = null } return Set.prototype.add.call(this.todo, id) } /* a lamp switched between the two halves of the relighting left the old one to be built on: the same room, lit differently each time */; this.busyIds = new Set(); this.loops = new Map(); this.timers = {}
    this.on_ = { fire: true, 'bath-plug': true }; this.want = {}
    this.laundry = new Laundry(this); this.grub = new Grub(this); this.bin = new Bin(this); this.jug = new Blender(this); this.knit = new Knitting(this); this.body = new Body(this); this.pets = new Pets(this); this.signs = new Signs(this); this.prints = new Prints(this); this.doll = new Doll(this); this.birds = new Birds(this); this.yard = new Yard(this)
    this.house = new House((id) => this.doors[id].k, () => (this.parts['shower-door']?.k ?? 0) < 0.6, (id) => this.doors[id].way)
    this.sets = new Sets(this)
    this.me = { ...GATE }
    this.place = 'garden'
    this.input = { f: 0, s: 0, t: 0 }
    this.dim = this.dimTo = 1
    this.bowlGlow = 0; this.lastMove = 0; this.went = 0; this.touched = 0; this.onTouch = () => { this.touched = performance.now() }; for (const k of INPUT) addEventListener(k, this.onTouch, { passive: true, capture: true }); this.cost = 0 // lastMove: when anything last moved. went: when you did
    this.bathful = 0; this.soapful = 1; this.foam = 0; this.mist = 0; this.boost = 0
    this.vel = 0; this.stride = 0; this.soles = 0; this.lean = { now: V(0, 0, 0), to: V(0, 0, 0), t: 0 }
    this.sky = new Weather(); this.hands = new Hands(this); this.recipe = new Recipe(this); this.aim = new Aim(this)
    this.eye = EYE; this.aloft = false; this.up = 0; this.vy = 0; this.dip = 0; this.low = false // eye height, how far off the ground, how fast, the give in your knees
    this.stuck = 0; this.clocks = []; this.things = {}; this.diaries = []; this.decor = new Map(); this.screens = {}; this.swap = {}
  }

  /* -------------------------------------------------------------- build */
  get unseen() { return !this.ready || Boolean(this.paused) }
  async build(onProgress = () => {}) {
    const rest = () => new Promise((ok) => setTimeout(ok))
    const letters = Promise.all([`40px ${P.HAND}`, `500 30px ${P.SERIF}`].map((f) => document.fonts.load(f).catch(() => {}))) // fetched beside the surfaces, not before them
    await new Promise((ok) => setTimeout(ok, 40)) // let the loading screen appear first
    // how far along it is: a tenth for the surfaces, the rest shared between the rooms, two thirds of each for building it and one for its light
    const share = 0.88 / ORDER.length; this.tell = (id, k, what) => onProgress(0.1 + share * (ORDER.indexOf(id) + k), what)
    onProgress(0, 'Unpacking paint and fabric')
    ;[this.tex] = await Promise.all([surfaces(this.r, this.tier, (n, of) => onProgress((0.1 * n) / of, `Unpacking paint and fabric, ${n} of ${of}`)), bring(), fetchYou(), letters])
    if (this.gone) return
    performance.mark('room:paint'); await rest()
    this.view = new View(this.r)
    this.pm = new THREE.PMREMGenerator(this.r)
    this.to = this.cur = structuredClone(light(...arrive())); this.mode = 'dark'; this.view.paint(this.cur.view, this.cur.snow, this.cur.out.sunC)
    this.#post()
    this.wear = makeMaterials(Object.fromEntries(Object.entries(this.tex).filter(([k]) => !k.startsWith('scan-'))), this.tier, this.slots, false, 'living') // what you wear and carry looks the same wherever you are
    // the garden first: that is where you begin, and enough to be let in
    await this.#room('garden', rest); if (this.gone) return; this.resize(); await this.#settle('garden')
    // the first full picture is the slowest one, so it is drawn here, behind the welcome, and not on your first step
    await rest(); this.step(1 / 60); await rest(); if (this.gone) return
    this.ready = true; this.hurry = true // nobody is walking about yet
    this.clock = performance.now()
    this.raf = requestAnimationFrame(this.#loop)
    // the rest of the house is put together quietly behind the shut doors
    // … a few milliseconds in every frame, without waiting for you to stand still: you reach the doors sooner than you would think. What comes after that can wait until you do.
    const idle = async () => { await breathe(); for (let i = 0; i < 40 && this.whole && !this.gone && performance.now() - this.went < 350; i++) await new Promise((ok) => setTimeout(ok, 100)) }
    this.later = (async () => {
      for (const id of ORDER.slice(1)) { await this.#room(id, idle); if (this.gone) return; await this.#settle(id, idle); if (this.gone) return; this.#fit(id); this.emit() }
      this.whole = true; this.hurry = false; onProgress(1, 'Opening the door')
      setTimeout(async () => { for (const o of Object.values(this.rooms)) { if (this.gone) return; await this.#ready(o.scene) } }, 1500) // what moved in since: the pets, their bowls, what the wind carries
      this.emit()
      for (const id of ORDER.slice(1)) { await idle(); if (this.gone) return; await this.#gather(id) }
      for (const left = [...ORDER]; left.length;) {
        await idle()
        if (this.gone) return
        const here = left.indexOf(this.place)
        await this.hands.read(left.splice(Math.max(0, here), 1)[0], idle)
      }
    })()
  }
  /** Draws everything in a room that keeps still in as few goes as possible. */
  async #gather(id) {
    const o = this.rooms[id]; if (!o || ROOMS[id].out || o.together) return
    const T = new Together(o.scene, this.simple ? 1.6 : 0); let t = performance.now()
    for (const list of T.lists) { T.join(list); if (performance.now() - t > 6) { await breathe(); if (this.gone) return; t = performance.now() } }
    T.done(); o.together = T; this.dirty.add(id); this.wake()
  }
  async #room(id, rest) {
    const scene = new THREE.Scene(), root = new THREE.Group(), { p, r } = ROOMS[id]
    root.position.set(p[0], 0, p[1]); root.rotation.y = r; scene.add(root)
    scene.fog = new THREE.FogExp2(0x000000, 0.02)
    if (import.meta.env?.DEV && !window.__tune) { window.__tune = true; import('three/addons/libs/lil-gui.module.min.js').then(({ GUI }) => { const g = new GUI({ title: 'Try the look (temporary)' }); g.add(this.r, 'toneMapping', { 'now (gentle)': THREE.NeutralToneMapping, 'film (ACES)': THREE.ACESFilmicToneMapping, 'camera (AgX)': THREE.AgXToneMapping }).name('colour').onChange(() => { for (const o of Object.values(this.rooms)) if (o.ready) this.dirty.add(o.id ?? this.eyeRoom); this.wake() }); g.add(wx.uRelief, 'value', 0, 6, 0.1).name('surface relief'); g.add(wx.uDense, 'value', 0, 2.5, 0.05).name('fog').onChange(() => { for (const o of Object.values(this.rooms)) if (o.ready) this.#env(o); this.wake() }); g.add(wx.uAmbient, 'value', 0.15, 1.3, 0.05).name('room brightness').onChange(() => { for (const o of Object.values(this.rooms)) if (o.ready) this.#env(o); this.wake() }); g.close() }) } // TEMP
    const M = makeMaterials(this.tex, this.tier, this.slots, ROOMS[id].out, id), o = (this.rooms[id] = { id, scene, root, M, L: {}, zone: { n: root } })
    if (id === 'garden' && this.tier) G.wallArt.map = M.drystone.map
    for (const [k, S] of Object.entries(SETS)) if (S.room === id) root.add((o.zone[k] = new THREE.Group()))
    o.ok = new Promise((done) => (o.done = done))
    const jobs = await this[`_${id}`](o), said = ROOMS[id].name.replace(/^The /, 'the ')
    for (const [n, [job, zone]] of jobs.entries()) { this.tell?.(id, (0.66 * n) / jobs.length, `Building ${said}${jobs.length > 1 ? `, ${n + 1} of ${jobs.length} parts` : ''}`); const K = new Kit(M), it = job(K); if (it?.next) { let t = performance.now(); while (!it.next().done) if (performance.now() - t > (!this.ready || this.rush ? 60 : this.paused ? 24 : 6)) /* behind the start screen's picture nobody is looking round: longer turns, fewer waits */ { await breathe(); if (this.gone) return; t = performance.now() } } { const z = o.zone[zone]; z?.updateMatrix(); this.sets.carve(id, K, z?.matrix, zone) } (o.zone[zone] ?? root).add(K.build()); await rest(); if (this.gone) return }
    await this[`_${id}2`]?.(o, rest)
    for (const g of (await PLACE[id]?.(o, this)) ?? []) (o.zone[g.userData.zone] ?? root).add(g)
    if (this.gone) return
    this.#lights(o)
    for (const d of Object.values(this.doors)) if (d.def.a === id || d.def.b === id) d.hang(id, scene, M)
    if (DAY[id] && this.tier && !new URLSearchParams(location.search).has('nobake')) this.#bake(id, root)
    this.laundry.build(id, o); this.grub.build(id); this.jug.build(id, o); this.knit.build(id, o); this.pets.build(id, o); this.birds.build(id, o); root.updateMatrixWorld(true); this.sets.gather(id); await this.hands.learn(o); this.bin.settle()
  }
  async #settle(id, rest) {
    const o = this.rooms[id]; this.tell?.(id, 0.66, `Lighting ${ROOMS[id].name.replace(/^The /, 'the ')}`)
    alike(o.scene); if (!ROOMS[id].out) o.scene.add(kinds())
    if (this.simple) simply(o.scene)
    this.#bulbs(o); this.#apply()
    // compile in the background, so nothing stutters when the door opens
    this.blank ??= (() => { const s = new THREE.Scene(); s.background = new THREE.Color(0.05, 0.05, 0.05); return this.pm.fromScene(s, 0, 0.1, 10, { size: this.envSize }) })()
    o.scene.environment = this.blank.texture
    const you = new THREE.Group(); you.userData.air = true; for (const m of [...this.body.all(), this.way]) { const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, m.material, 1) : new m.constructor(m.geometry, m.material); c.instanceColor = m.instanceColor; c.receiveShadow = m.receiveShadow; you.add(c) } // you, and the leaves on the wind, come into every room: their shaders are made with its own, or the first look at your hands takes seconds
    o.scene.add(you); await this.#ready(o.scene); you.removeFromParent()
    kinds().removeFromParent()
    await rest?.()
    if (this.gone) return
    for (const half of ROOMS[id].out ? [undefined] : [0, 1]) { this.bounce(id, half); if (!half) await breathe() }
    if (this.gone) return
    o.ready = true; o.done(); performance.mark(`room:${id}`); this.laundry.settle(); if (this.simple) this.#gather(id) // merged at once: here every separate thing is felt
  }
  /** Every shader a room needs. Browsers that can't compile in the background (Firefox) are asked now and then, or the page would freeze for many seconds. */
  async #ready(scene) {
    const r = this.r, aim = (f) => {
      const was = r.getRenderTarget()
      r.setRenderTarget(this.ao?.beautyRenderTarget ?? this.crisp)
      try { return f() } finally { r.setRenderTarget(was) }
    }
    const par = r.extensions.has('KHR_parallel_shader_compile')
    if (par && !this.rooms.garden?.ready) {
      await aim(() => r.compileAsync(scene, this.cam)).catch(() => {}); while (!this.gone && r.info.programs.some((p) => !p.isReady())) await breathe() // it only waits for one version of each material
      const all = new Set(); let t = performance.now()
      scene.traverse((m) => { for (const x of [m.material].flat()) if (x) all.add(x) })
      for (const x of all) { r.properties.get(x).currentProgram?.getUniforms(); if (performance.now() - t > 60) { await breathe(); if (this.gone) return; t = performance.now() } } // asking a new shader what it needs takes a moment each: not all in one frame
      return
    }
    if (!this.rooms.garden?.ready) { // nobody is walking about yet: hand over everything, then wait for a flag behind it in the queue
      const g = r.getContext(); aim(() => r.compile(scene, this.cam)); const flag = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush()
      for (const end = performance.now() + 30000; flag && !this.gone && performance.now() < end && g.getSyncParameter(flag, g.SYNC_STATUS) !== g.SIGNALED;) await new Promise((ok) => setTimeout(ok, 60))
      return g.deleteSync(flag)
    }
    const seen = new Set(), list = []
    scene.traverse((m) => {
      if (m.material) { const k = [m.material].flat().map((x) => x.uuid).join() + Boolean(m.isInstancedMesh) + Boolean(m.receiveShadow); if (!seen.has(k)) { seen.add(k); list.push(m) } }
    })
    for (let i = 0, t = performance.now(); i < list.length && !this.gone; i++) {
      const m = list[i], kids = m.children; m.children = [] // this one alone, not what hangs from it
      try {
        aim(() => r.compile(m, this.cam, scene))
        if (par) { m.children = kids; while (!this.gone && r.info.programs.filter((p) => !p.isReady()).length > (this.unseen ? 64 : this.hurry ? 16 : 5)) await breathe() } // a few at a time: whatever needs a new one meanwhile has to queue behind them
        else for (const x of [m.material].flat()) r.properties.get(x).currentProgram?.getUniforms()
      } catch { /* it is made when first drawn */ } finally { m.children = kids }
      if (performance.now() - t > (this.unseen ? 40 : par ? 6 : 40)) { await breathe(); t = performance.now() }
    }
    if (!par) return
    while (!this.gone && r.info.programs.some((p) => !p.isReady())) await breathe()
    let t = performance.now(); for (const m of list) for (const x of [m.material].flat()) { r.properties.get(x).currentProgram?.getUniforms(); if (x.map?.image) r.initTexture(x.map); if (performance.now() - t > 6) { await breathe(); if (this.gone) return; t = performance.now() } } // the questions and the pictures too, a little in each frame
  }
  // each room: `_name` returns its fixed furniture, `_name2` adds what moves
  _hall() { return [[HL.hall], [CZ.hall], [cleaningCupboard]] }
  _hall2(o) {
    this.#lamp(o, [1.02, 2.3, 2.75], 0.09, 'hall-light')
    this.clock3 = HL.clock(o.M, 0.15); this.clock3.position.set(0.004, 1.72, 1.42); this.clock3.rotation.y = Math.PI / 2; o.root.add(this.clock3)
    this.#parts(o, { ...HL.hallParts(o.M), ...cleaningParts(o.M) }); o.root.add(HL.hallKeys(o.M), ...cleaningThings(o.M))
  }
  _living(o) { for (const [k, z] of Object.entries(LV.ZONE)) if (k !== 'n') { const g = (o.zone[k] = new THREE.Group()); g.position.set(...z.p); g.rotation.y = z.r; o.root.add(g) } return LV.jobs }
  /** A pair of unlined linen curtains on an iron pole, along x and facing +z. Answers the group, and how to draw them: 0 gathered at the ends, 1 meeting in the middle. */
  #drapes(o, { x0, x1 }, { top, drop, reach, over }) {
    const w = x1 - x0, cx = (x0 + x1) / 2, group = new THREE.Group(); group.userData.curtains = true
    const ironMat = new THREE.MeshStandardMaterial({ color: '#56504a', roughness: 0.46, metalness: 0.1 })
    const curtainMat = o.M.slot('linen', 'curtain') // the colour and pattern you picked
    const FALL = 0.235 /* how far off the wall the cloth hangs: clear of the sill, or the wood showed through it */
    const long = w + 2 * reach + 0.11, poleGeo = cyl(0.011, 0.011, long, 14); poleGeo.applyMatrix4(new THREE.Matrix4().compose(V(cx, top, FALL - 0.005), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), V(1, 1, 1)))
    group.add(new THREE.Mesh(poleGeo, ironMat))
    for (const s of [-1, 1]) {
      const end = new THREE.Mesh(new THREE.SphereGeometry(0.022, 18, 14), ironMat); end.position.set(cx + s * (long / 2 + 0.01), top, FALL - 0.005); group.add(end)
      const arm = new THREE.Mesh(cyl(0.008, 0.008, FALL, 10), ironMat); arm.position.set(cx + s * (long / 2 - 0.025), top, FALL / 2); arm.rotation.x = Math.PI / 2; group.add(arm) // the bracket that holds the pole
      const edge = cx + s * (w / 2 + reach), inner = cx + s * (w / 2 - over)
      const g = new THREE.Group()
      const sheetGeo = tint(sheet(150, 44, (u, v) => {
        const open = 1 - 0.16 * Math.sin(v * Math.PI) * u
        const x = edge + (inner - edge) * u * open
        const ph = u * 46 + fbm(u * 5, v * 0.7, s * 4, 2) * 2.4
        const amp = 0.022 + v * 0.016
        return V(x + Math.cos(ph) * 0.006, top - 0.015 - v * drop, FALL + Math.sin(ph) * amp + fbm(u * 3, v * 2, s, 3) * 0.02)
      }, { lu: 1.3, lv: drop }), '#fff') // tint hands back a new piece; without its colours the cloth is drawn black
      const sheetMesh = new THREE.Mesh(sheetGeo, curtainMat); sheetMesh.userData.curtainSheet = true; sheetMesh.userData.side = s; sheetMesh.castShadow = sheetMesh.receiveShadow = true; g.add(sheetMesh)
      for (let i = 0; i < 8; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0025, 8, 18), ironMat); ring.position.set(edge + ((inner - edge) * i) / 7.4, top - 0.007, FALL - 0.005); ring.rotation.set(0, Math.PI / 2 + 0.2, 0); g.add(ring)
      }
      group.add(g)
    }
    o.root.add(group)
    const gathered = reach + over, spread = ((w / 2 + reach) / gathered) * 1.04 - 1
    const set = (v) => {
      for (const g of group.children) { if (!g.children) continue; const s = g.children.find((m) => m.userData.curtainSheet); if (!s) continue; const wide = 1 + spread * v, edge = cx + s.userData.side * (w / 2 + reach), P = s.geometry.attributes.position, was = (s.userData.was ??= P.array.slice()); g.scale.x = wide; g.position.x = edge * (1 - wide) // each half spreads from its own end of the pole until they meet
        for (let i = 0; i < P.count; i++) { const q = i * 3, down = Math.min(1, Math.max(0, (top - 0.015 - was[q + 1]) / drop)), slim = 1 - 0.16 * Math.sin(down * Math.PI) * Math.min(1, Math.abs(was[q] - edge) / gathered); P.array[q] = edge + (was[q] - edge) * (1 + (1 / slim - 1) * v) } P.needsUpdate = true } // gathered they are narrow at the waist; drawn they hang straight, or light would stand between them
    }
    return { group, set }
  }
  async _living2(o, rest) {
    const M = o.M
    o.root.add((this.roof = LV.roof(M))); this.roof.traverse((m) => { m.userData.moves = true })
    await this.#bedEnd(o); await rest()
    this.setPiece('sofa', this.want.style?.sofaStyle ?? 'loose')
    this.#window(o.root)
    const big = this.#drapes(o, WINDOWS.living, { top: WINDOWS.living.y1 + 0.17, drop: 1.6, reach: 0.42, over: 0.02 }); this.curtains = big.group
    const far = Object.fromEntries([['curtains-desk', WINDOWS.desk, 0.1]].map(([id, win, up]) => { // the far wall's one: short, and turned to face the room
      const d = this.#drapes(o, win, { top: win.y1 + up, drop: up + win.y1 - win.y0 + 0.07, reach: 0.17, over: 0.12 }); d.group.position.x = ROOMS.living.size[2]; d.group.rotation.y = -Math.PI / 2
      return [id, part(d.group, d.set, { sec: 1, on: 'open', off: 'close', live: false })] }))
    if (this.tier) o.root.add((this.beam = beam(WINDOWS.living, [3.35, -3.8, 6.4]))) // the way the sun lamp shines
    const put = (...a) => this.#put(o, ...a)
    for (const w of [WINDOWS.desk]) { const g = KT.pane(w); g.position.set(ROOMS.living.size[2] + 0.115, (w.y0 + w.y1) / 2, (w.x0 + w.x1) / 2); g.rotation.y = -Math.PI / 2; o.root.add(g) }
    put('bowl', P.worryBowl(M), [11.83, 0.45, 0.62], 0, 'fire')
    this.worry = new Worry(this, M, o.zone.fire, [11.83, 0.45, 0.62])
    put('fireplace', P.hearthFire(M), [0, 0, 0], 0, 'fire')
    put('booklets', P.guides(M, GUIDES), [0, 0, 0], 0, 'books')
    put('sparks', sparks(this.tier ? 90 : 40), [11.83, 0.49, 0.62], 0, 'fire')
    put('standLamp', LV.shade(M), [LV.LAMP.x, 1.46, LV.LAMP.z], 0, 'lamp'); this.#sw(this.standLamp, 'stand-light')
    const lights = CZ.string([[[5.32, 2.08, 3.0], [6.24, 2.08, 3.0]], [[6.24, 2.08, 3.0], [7.15, 2.08, 3.0]], [[4.64, 2.08, 3.1], [4.64, 2.08, 4.22]], [[4.64, 2.08, 4.22], [4.64, 2.08, 5.35]]], { n: 9, sag: 0.07 }); this.#sw(lights, 'string-light'); const glow = CZ.halo(0.95, 1.7); glow.name = 'fireglow'; glow.position.set(...LV.zoned('fire', [S.HEARTH.cx, 0.55, 0.5]).toArray()); o.root.add(lights, glow)
    const flames = this.fireplace.children.at(-1), hy = flames.scale.y, hx = flames.scale.x
    this.flames = (k) => { flames.visible = k > 0.04; glow.visible = k > 0.04; glow.material.opacity = k * (1 + this.boost * 0.3); flames.scale.y = hy * k * (1 + this.boost * 0.35); flames.scale.x = hx * (0.6 + 0.4 * k) }
    this.#parts(o, { fire: part(new THREE.Group(), (k) => {
      this.fireK = k
      this.flames(k)
    }, { sec: 2.4, on: 'light-fire', off: 'embers', live: false }), ...Object.fromEntries(['stand-light', 'string-light'].map((k) => [k, part(new THREE.Group(), () => {}, { sec: 0.1, on: 'switch', off: 'switch', live: false })])), ...far, curtains: part(this.curtains, big.set, { sec: 1, on: 'open', off: 'close', live: false }), tv: part(new THREE.Group(), (k) => { this.telly?.set(k) }, { sec: 0.5, on: 'switch', off: 'switch', live: false }) })
    this.telly = new Television(M, this.r, this.tier); this.telly.view = this.want.view ?? 0; this.telly.set(this.parts.tv.k)
    put('tv', this.telly.g, [TV.x, TV.y, TV.z]); put('remote', remote(M), [TB.x - 0.22, TB.y, TB.z - 0.13], 0, 'low')
    // the old handheld, switched off
    const tex = canvasTex(160, 144, (g) => { g.fillStyle = '#8f9a70'; g.fillRect(0, 0, 160, 144) })
    tex.generateMipmaps = false
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.NearestFilter
    this.screens.handheld = tex
    const d = put('handheld', P.handheld(M, tex), [TB.x - 0.22, TB.y + 0.016, TB.z + 0.09], 0, 'low'); d.rotation.set(-Math.PI / 2, 0, Math.PI / 2); d.userData.home = { p: d.position.clone(), q: d.quaternion.clone() }
  }
  async #bedEnd(o) {
    const M = o.M
    this.setPiece('bedFrame', this.want.style?.bedFrame ?? 'spindle')
    const put = (...a) => this.#put(o, ...a)
    for (const [i, p] of [[3.14, 0.961, 0.07], [7.17, 0.921, 3.85]].entries()) { const g = P.succulent(M); g.position.set(...p); g.scale.setScalar(1.15); g.userData.loose = { id: `sill-plant-${i + 1}`, name: 'little plant' }; o.root.add(g) }
    put('alarm', digital(M), [0.34, 0.614, 1.72], Math.PI / 2, 'bed'); this.clocks.push(this.alarm); const cv = S.covers(M); this.#parts(o, { covers: cv, ...LV.sideboardParts(M), ...LV.deskParts(M), ...LV.nookParts(M), ...LV.penGate(M) }); this.#gate(); for (const p of S.pillows(M)) { p.position.y += LOFT.top; o.root.add(p) }
    cv.g.position.y += LOFT.top
    // whatever lies on the blanket goes with it
    let ride = null, k0 = cv.k
    const lies = (i) => i.room === 'living' && i.g.position.y > S.MATTRESS.y && i.g.position.x > S.MATTRESS.box[0] && i.g.position.x < S.MATTRESS.box[2] && i.g.position.z > S.MATTRESS.box[1] && i.g.position.z < S.MATTRESS.box[3]
    cv.g.userData.ride = (k) => {
      ride ??= [...this.hands.items.values()].filter((i) => lies(i) && S.carried(unstood('bunk', i.g.position.toArray())[0], k0, 1 - k0)).map((i) => ({ i, at: unstood('bunk', i.g.position.toArray()) }))
      for (const { i, at: [x, y, z] } of ride) { const c = S.carried(x, k0, k); if (c) i.g.position.set(...stood('bunk', [x + c[0], y + c[1] + Math.sin(k * Math.PI) * 0.05, z])) }
      if (k === 0 || k === 1) { if (k !== k0) { for (const { i } of ride) this.hands.moved(i); this.hands.forget('living') } k0 = k; ride = null }
    }; cv.g.userData.ride(cv.k)
    put('pins', P.pinned(M), [0, 0, 0], 0, 'desk')
    this.unGoals?.(); const board = () => { this.pins.userData.show(goals.list()); this.wake() }; this.unGoals = goals.subscribe(board); board()
    this.deskThings = new THREE.Group(); o.zone.desk.add(this.deskThings)
    for (const [id, fn] of Object.entries({ lamp: P.deskLamp, pens: P.pens, candle: P.focusCandle })) this.#thing(id, fn(M))
    this.deskLamp = this.things.lamp; this.#sw(this.deskLamp, 'lamp-light')
    this.#thing('mug', this.#plainMug()); this.things.mug.visible = false // only there when a drink was put on the desk
    const ch = new THREE.Group(); ch.add(kit(M, S.deskChair)); this.#parts(o, { ...bedroomParts(M), deskchair: part(ch, (k) => ch.position.set(7.28, 0, 4.64 - k * 0.32), { sec: 0.7, on: 'chair', off: 'chair' }), 'lamp-light': part(new THREE.Group(), () => {}, { sec: 0.1, on: 'switch', off: 'switch', live: false }) })
  }
  _kitchen() { return [...KT.jobs, [CZ.kitchen]] }
  async _kitchen2(o, rest) {
    const M = o.M
    this.#parts(o, KT.kitchenParts(M, await microwave())); o.root.add(KT.pane(), (this.rafters = KT.rafters(M))); await rest()
    this.bin.look()
    this.kettle = kettle(o.M)
    this.kettle.position.set(...KT.PREP.kettle)
    this.kettle.userData.loose = { id: 'kettle', name: 'kettle' }
    this.kettleHome = this.kettle.position.clone()
    o.root.add(this.kettle)
    this.#parts(o, { dispenser: DI.dispenser(M) })
    this.suds = bubbles(60)
    this.drops0 = spill()
    o.root.add(this.suds, this.drops0)
    this.kettle.add(this.parts['kettle-switch'].g) // the switch goes where the kettle goes
    this.pendant = P.pendant(M); this.pendant.position.set(KT.DINE.x, 1.72, KT.DINE.z); this.#sw(this.pendant, 'kitchen-light'); this.pendant.add(CZ.halo(0.85))
    this.cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.92, 6).translate(0, -0.46, 0), new THREE.MeshStandardMaterial({ color: '#3b3430', roughness: 0.9 })); this.cord.position.set(KT.DINE.x, 2.72, KT.DINE.z); for (const g of [this.pendant, this.cord]) g.traverse((m) => (m.userData.moves = true)); o.zone.dine.add(this.pendant, this.cord, this.parts.chair.g, this.parts.chair2.g) // it hangs over the table, wherever that is
    this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0022, 1, 10).translate(0, -0.5, 0), M.glass.clone())
    this.stream.material.opacity = 0.55; this.stream.visible = false; o.root.add(this.stream)
  }
  _bath() { return [[B.bathroom]] }
  _bath2(o) {
    const w = WINDOWS.bath, p = (this.tub = B.bathProps(o.M)); o.root.add(p.g); p.pump(this.soapful); this.#parts(o, p.parts); this.shattaf = this.parts.shattaf.head; this.parts.shattaf.home = point('bath', [5.8, 0, 2.2])
    const g = wetGlass(this.view, w.x1 - w.x0 - 0.08, w.y1 - w.y0 - 0.08); g.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, -0.115); g.userData.frost = 0.86; this.glass.push(g); o.root.add(g)
    this.#lamp(o, [2.6, 2.52, 1.5], 0.09, 'bath-light')
  }
  _garden() { return [[G.gardenSet]] }
  async _garden2(o, rest) {
    const f = G.foliage(o.M, this.tier); this.lawns = f.userData.lawns; this.#sow(); o.root.add(f); await rest()
    this.plots = new Plots(o.M); this.spill = spill(); o.root.add(this.plots.g, this.spill)
    const cable = (this.cable = G.cable())
    this.#sw(cable, 'garden-light'); this.panes = G.panes(); o.root.add(...this.panes) // drawn curtains, until the room behind them is there
    for (const [z, s] of [[4.3, -1], [6.1, 1], [7.9, 1], [9.6, 1], [11.4, -1], [13.2, 1], [15.0, -1], [16.8, 1]]) { const l = CZ.pathLight(o.M), x = G.pathX(z) + s * 0.5; l.position.set(x, G.ground(x, z) + 0.01, z); l.rotation.y = z; this.#sw(l, 'garden-light'); o.root.add(l) }
    this.can = G.can(await prop('watering-can', { out: true }))
    this.can.name = 'can'
    this.can.userData.loose = { id: 'can', name: 'watering can', up: 'can', down: 'can-down' }
    o.root.add(this.can, this.can.userData.drops)
    o.root.add(G.pondWater(), G.waterfall(), G.lilies(o.M), cable)
    this.#lamp(o, [0.98, 2.44, 0.6], 0.075, 'garden-light'); this.bench = G.swing(o.M); this.sash = G.sash(o.M); this.sash.traverse((m) => (m.userData.moves = true)); o.root.add(this.bench, this.sash); this.yard.build(o); this.hose = hose(o.M)
    o.root.add(this.hose.root, this.hose.nozzle)
    this.#parts(o, { 'garden-light': wallSwitch(o.M, [-1.66, 1.27, 0.004]) })
    this.#rain(o)
  }
  fix(o, list) { this.#parts(o, list) }
  // the pet pen's gate is in the way only while it is shut
  #gate() {
    const p = this.parts['pen-gate'], set = p.set, block = (k) => this.house.put('pen-gate', 'living', k > 0.5 ? [5.52, 1.68, 5.58, 2.32] : null)
    p.set = (k) => { set(k); block(k) }; block(p.k ?? 0)
  }
  #parts(o, list) { for (const [id, p] of Object.entries(list)) { p.room = o.id; p.id = id; this.parts[id] = p; if (p.travel || p.swing) { const set = p.set; p.set = (k) => { set(k); this.hands.slide(id, k) } } o.root.add(p.g); if (KEEP.includes(id) && this.isOn(id)) { p.k = 1; p.set(1) } } }
  #sw(g, id) { g.traverse((q) => { if (q.name === 'bulb' || q.name === 'shade') q.userData.sw = id }) }
  #put(o, name, g, p, ry = 0, zone = 'n') { g.position.set(...p); g.rotation.y = ry; g.name = name; o.zone[zone].add(g); this[name] = g; return g }
  #lamp(o, p, r, sw) { const m = HL.globe(r, 1.7); m.userData.sw = sw; m.position.set(...p); o.root.add(m) }
  #rain(o) { const w = G.weather(), u = w.userData.sky.material.uniforms; o.weather = w.userData; o.root.add(w); o.root.traverse((q) => { const p = q.material?.userData?.u; if (p?.uTop) for (const k of ['uTop', 'uLow', 'uStars', 'uCloud', 'uSun', 'uSunC']) p[k] = u[k] }) }
  // a saved arrangement can arrive before the room it belongs to
  #fit(id) {
    const w = this.want
    if (id === 'living') { this.setDesk(w.desk ?? DESK_DEFAULT); if (w.diaries) this.setDiaries(w.diaries) }
    if (id === 'living' || id === 'kitchen') { if ('served' in w) this.setServed(w.served) }
    if (id === 'garden') { if (w.garden) this.setGarden(w.garden); if (w.beds) this.sky.can = w.beds }
    if (w.decor) this.setDecor(...w.decor)
  }
  setPiece(what, style) {
    const o = this.rooms.living
    if (!o || this.swap[what]?.style === style) return
    const K = new Kit(o.M)
    ;({ bedFrame: S.bedFrame, sofa: LV.sofa })[what](K, style)
    const g = K.build(); if (what === 'bedFrame') g.position.set(LV.ZONE.bed.p[0], LOFT.top, 0)
    if (this.swap[what]) { this.swap[what].g.removeFromParent(); this.swap[what].g.traverse((q) => q.geometry?.dispose()) }
    ;(o.zone[what === 'bedFrame' ? 'bunk' : what] ?? o.root).add(g); this.swap[what] = { style, g }; this.hands.forget(o.id)
    if (o.ready) this.refresh(o.id, true)
  }
  /** Colours, cloth patterns and furniture styles, all at once. */
  setStyle(s) {
    this.want.style = s
    for (const [slot, v] of Object.entries(s.color)) this.slots.set(slot, v, s.pattern[slot])
    this.setPiece('bedFrame', s.bedFrame); this.setPiece('sofa', s.sofaStyle)
    for (const id of Object.keys(this.rooms)) if (this.rooms[id].ready) this.todo.add(id)
    this.wake()
  }
  #window(g) {
    const win = WINDOWS.living, f = 0.05, gw = win.x1 - win.x0 - f * 2, ty = win.y1 - 0.36
    this.ink = canvasTex(1280, 800, (q, w, h, lines = [], strokes = []) => {
      q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.fillStyle = q.strokeStyle = '#fff'; q.textAlign = 'center'
      const size = Math.min(215, 3050 / Math.max(10, ...lines.map((l) => l.length)))
      q.font = `${size}px ${P.HAND}`; q.lineWidth = 5; q.lineJoin = 'round'
      const y0 = h * 0.5 - ((lines.length - 1) * size * 0.8) / 2 + size * 0.26
      lines.forEach((l, i) => {
        const y = y0 + i * size * 0.8
        q.fillText(l, w / 2, y)
        q.strokeText(l, w / 2, y)
        const tw = q.measureText(l).width
        for (let k = 0; k < 4; k++) {
          const x = w / 2 - tw / 2 + ((k * 0.27 + 0.11 + i * 0.07) % 1) * tw, len = 16 + ((k * 53 + i * 31) % 60)
          if (q.getImageData(x, y - 3, 1, 1).data[0] > 120) { q.lineWidth = 4.5; q.beginPath(); q.moveTo(x, y - 4); q.lineTo(x + 1, y + len); q.stroke(); q.lineWidth = 5 }
        }
      })
      q.lineWidth = FINGER
      q.lineCap = 'round'
      for (const s of strokes) {
        q.beginPath()
        q.moveTo(s[0] * w, s[1] * h)
        if (s.length < 4) q.lineTo(s[0] * w + 0.5, s[1] * h)
        for (let i = 2; i < s.length; i += 2) q.lineTo(s[i] * w, s[i + 1] * h)
        q.stroke()
      }
    }, false)
    this.ink.generateMipmaps = false; this.ink.minFilter = THREE.LinearFilter
    this.penned = canvasTex(1280, 800, (q, w, h, m) => {
      if (!m) return
      q.lineCap = q.lineJoin = 'round'
      for (const s of m.strokes) this.#stroke(q, w, h, s, 0)
      if (m.lines.length) {
        const size = Math.min(190, 2700 / Math.max(10, ...m.lines.map((l) => l.length))); q.font = `${size}px ${P.HAND}`; q.textAlign = 'center'; q.fillStyle = q.strokeStyle = m.color; q.lineWidth = 6
        m.lines.forEach((l, i) => { const y = h * 0.5 - ((m.lines.length - 1) * size * 0.8) / 2 + size * 0.26 + i * size * 0.8; q.fillText(l, w / 2, y); q.strokeText(l, w / 2, y) })
      }
    })
    this.penned.premultiplyAlpha = true; this.penned.generateMipmaps = false; this.penned.minFilter = THREE.LinearFilter
    const y0 = win.y0 + f, my = (y0 + ty - 0.02) / 2, big = wetGlass(this.view, gw, ty - 0.02 - y0, this.ink, [0, my])
    big.position.set(3.75, my, -0.15)
    const all = [big]; this.pane = big; big.userData.u.uPen.value = this.penned
    // the markers, in a jar on the sill; the one you draw with is out of it and in your fingers
    const M = this.rooms.living.M, stick = (K, c) => { K.add(cyl(0.0062, 0.0062, 0.086, 18), 'wax', '#ece7da', { p: [0, 0.062, 0] }); K.add(cyl(0.0068, 0.0068, 0.034, 18), 'wax', c, { p: [0, 0.122, 0] }); K.add(cyl(0.0064, 0.0068, 0.004, 18), 'wax', c, { p: [0, 0.0175, 0] }) }
    const pot = kit(M, (K) => { K.add(lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.085], [0.0335, 0.085], [0.0325, 0.006], [0, 0.006]], { seg: 36 }), 'glass', '#fff'); Object.values(PENS).forEach((c, i) => K.at({ p: [Math.cos(i * 1.26) * 0.017, 0.005, Math.sin(i * 1.26) * 0.017], r: [Math.sin(i * 1.26) * 0.12, 0, -Math.cos(i * 1.26) * 0.12] }, () => stick(K, c))) })
    pot.position.set(win.x1 - 0.32, win.y0 + 0.012, 0.03); g.add(pot)
    this.nib = new THREE.Group(); this.nib.visible = false; this.nib.userData.air = true; this.nibs = Object.fromEntries(Object.entries(PENS).map(([k, c]) => { const m = kit(M, (K) => { stick(K, c); K.add(cyl(0.0024, 0.0034, 0.012, 14), 'linen', c, { p: [0, 0.009, 0] }) }); m.visible = false; this.nib.add(m); return [k, m] }))
    this.nibs.rub = kit(M, (K) => { K.add(box(0.075, 0.045, 0.02, { r: 0.004 }), 'linen', '#4c5158', { p: [0, 0, 0.012] }); K.add(box(0.077, 0.047, 0.018, { r: 0.005 }), 'wood', '#a9825a', { p: [0, 0, 0.03] }) }); this.nibs.rub.visible = false; this.nib.add(this.nibs.rub); g.add(this.nib)
    for (let i = -1; i <= 1; i++) {
      const w = (win.x1 - win.x0) / 3 - 0.03, dx = (i * (win.x1 - win.x0)) / 3, q = wetGlass(this.view, w, 0.3, null, [dx, win.y1 - 0.19])
      q.position.set(3.75 + dx, win.y1 - 0.19, -0.15)
      all.push(q)
    }
    for (const q of all) { q.material.transparent = true; q.material.depthWrite = false; q.userData.u.uThru.value = 1 }
    this.glass.push(...all); g.add(...all)
    const kept = settings.get('window') // what was written or drawn last time
    if (kept?.pens) { this.pens = kept.pens; this.draw0({ lines: kept.pens.lines }) }
    if (kept?.marks) { this.marks = kept.marks; if (this.marked) this.mist0(false) }
  }
  #plainMug() { const K = new Kit(this.rooms.living.M); S.mug(K, [0, 0, 0], '#75846f', 0, '#2f1a10'); return K.build() }
  #thing(id, g) {
    const old = this.things[id]
    if (old) { this.deskThings.remove(old); old.userData.dispose?.(); g.position.copy(old.position); g.rotation.copy(old.rotation) }
    g.name = id; this.things[id] = g; this.deskThings.add(g)
  }
  find(name) { for (const o of Object.values(this.rooms)) { const q = o.root.getObjectByName(name); if (q) return q } return null }

  /* -------------------------------------------------------------- light */
  #shadow(l, near, far, size, radius = 4, bias = -0.0012, nb = 0.012) {
    l.shadow.blurSamples = 12
    if (this.simple || (this.tier === 0 && (l.isPointLight || far < 5))) return l // on Low only the sun and the light from the window throw shadows
    this.shades = [...(this.shades ?? []), l]
    l.castShadow = true; l.shadow.intensity = this.opt.shadows ? l.userData.deep ?? 1 : 0 // always counted, so switching shadows never has every shader made again (that froze the page for seconds)
    l.shadow.mapSize.set(size, size)
    l.shadow.camera.near = near
    l.shadow.camera.far = far
    l.shadow.radius = radius
    l.shadow.bias = bias
    l.shadow.normalBias = nb
    return l
  }
  // Every small room has the same four lamps, so they can share shaders. The living room has a longer list.
  #lights(o) {
    const full = this.tier === 2, hi = full ? 1024 : 512, warm = 0xffc48a, L = o.L, id = o.id
    const add = (k, l, p, t) => { L[k] = l; if (!l.isDirectionalLight) l.color.lerp(MILK, 0.88) // lamps that are orange make every wall orange
      l.position.set(...p); o.root.add(l); if (l.target) { l.target.position.set(...t); o.root.add(l.target) } return l }
    if (ROOMS[id].out) { // the sun or moon, where it shines, two lamps, and how far the second one reaches
      const [to, a, b, reach] = [[4.3, 0, 9.2], [-0.9, 2.1, 4.4], [0.98, 2.3, 0.6], 6], from = sunAt('day')
      const s = add('sun', this.#shadow(Object.assign(new THREE.DirectionalLight(0xffffff, 1), { userData: { deep: 0.82 } }), 1, 44, full ? 2048 : 1024, 2.5, -0.0008, 0.03), from, to)
      Object.assign(s.shadow.camera, { left: -13.5, right: 13.5, top: 13.5, bottom: -13.5 })
      add('a', new THREE.PointLight(0xffb070, 1, 9, 2), a); add('b', new THREE.PointLight(0xffb070, 1, reach, 2), b)
      return
    }
    const hearth = LV.zoned('fire', [S.HEARTH.cx, 0.56, 0.78]).toArray() // at the mouth, so the stone sides do not fence the light in
    const at = {
      hall: { main: [1.02, 2.2, 2.75], fill: [1.25, 2.3, 2.1], sky: [[1.02, 2.9, 7.8], [1.02, 0.2, 3.9]] }, // daylight comes in by the front door, the only glass the hall has
      bath: { main: [3.1, 2.36, 1.8], fill: [0.36, 2.16, 1.92], sky: [[1.5, 3.0, -1.7], [1.6, 0.3, 1.6]] },
      kitchen: { main: [KT.DINE.x, 1.71, KT.DINE.z], fill: [3.0, 2.1, 2.0], sky: [[2.69, 3.2, -1.9], [3.0, 0.3, 2.0]] },
      living: { main: hearth, fill: [3.4, 2.8, 2.7], sky: [[3.4, 3.35, -2.3], [3.7, 0.3, 1.9]], a: [5.6, 1.85, 3.9], b: [TV.x, TV.y - 0.1, 0.65], lamp: [[LV.LAMP.x, 1.46, LV.LAMP.z], [1.7, 0, 2.3]], desk: [[7.63, 1.2, 5.0], [7.53, 0.75, 4.9]], sun: [[0.4, 5.4, -6.4], [3.75, 1.6, 0]] },
    }[id]
    const big = id === 'living'
    add('main', this.#shadow(Object.assign(new THREE.PointLight(big ? 0xff9654 : 0xffd2a0, 1, big ? 6 : 8, 2), { userData: { deep: big ? 0.45 : 1 } }), id === 'kitchen' ? 0.02 : 0.06, 8, 256, 1, -0.0012, 0.03), at.main)
    add('fill', new THREE.PointLight(big ? 0xffd2a4 : 0xffcf9a, 1, big ? 11 : 9, 1.6), at.fill)
    add('sky', this.#shadow(Object.assign(new THREE.SpotLight(0xffffff, 1, 0, 0.72, 0.5, 2), { userData: { deep: 0.75 } }), 0.5, 11, hi, 7), ...at.sky)
    if (this.tier > 0 || !big) add('key', // dark most of the time: the light of the fridge, the hood, the oven or a close look, whichever is on. Every room has it, so they can share shaders
      full ? this.#shadow(new THREE.SpotLight(0xffd3a1, 0, 5, 0.42, 0.9, 2), 0.3, 4, hi, 3) : new THREE.SpotLight(0xffd3a1, 0, 5, 0.42, 0.9, 2), at.fill, at.main)
    if (!big) return
    add('lamp', this.#shadow(new THREE.SpotLight(warm, 1, 5, 1.25, 0.85, 2), 0.04, 4, hi, 4), ...at.lamp)
    // a: the string of lights over the bed. b: the television, or the candle while you sit with it. desk: the lamp there
    add('a', new THREE.PointLight(0xffb06c, 1, 4.6, 2), at.a); add('b', new THREE.PointLight(0xffffff, 0, 6, 1.8), at.b); this.tvAt = V(...at.b)
    if (this.tier > 0) { add('desk', new THREE.SpotLight(warm, 1, 4, 1.25, 0.85, 2), ...at.desk) }
    if (!this.simple) add('sun', this.#shadow(new THREE.SpotLight(0xffdcae, 1, 0, 0.16, 0.02, 0), 5, 16, full ? 2048 : 1024, 2.5, -0.0004, 0.006), ...at.sun)
  }
  /** What every material asks of the room it is in: how it is made, where the floor is in shade, and what comes in through the windows. */
  #own(id, on) {
    craft.value = MADE.includes(id) ? 1 : 0; wx.uDap.value = ROOMS[id].out ? this.cur.out.dap : 0
    if (craft.value) { const { size: [, , l, d] } = ROOMS[id], a = point(id, [0, 0, 0]), b = point(id, [l, 0, d]); craftIn.value.set(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)) }
    { const f = (this.rooms[id].foot ??= footOf(id, this.house.rooms.find((q) => q.id === id).s)); base.map.value = f.map; base.at.value.copy(f.at); base.k.value = this.ao?.enabled ? 0 : 1 }
    ports.k.value = DAY[id] && on ? this.cur.amb : 0; ports.sky.value.fromArray(this.cur.port); const lit = this.bakes[id]; bake.k.value = lit ? 1 : 0; if (lit) { bake.map.value = lit.map; bake.min.value.copy(lit.min); bake.inv.value.copy(lit.inv); bake.to.value.copy(lit.to) } DAY[id]?.forEach(([p, w], i) => { const v = point(id, p); ports.at.value[i].set(v.x, v.y, v.z, w) })
  }
  /** Every window as a sheet of daylight, there only while a room's reflection is taken: so the light in it comes from where the window is, and shiny things have a window to catch. */
  #panes(id) {
    const c = this.cur, k = 0.12 + c.amb * { bath: 2.5, hall: 4, kitchen: 0.8, living: 2.6 }[id], g = new THREE.Group(), m = (this.sheet_ ??= new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false })), q = (this.quad_ ??= new THREE.PlaneGeometry())
    m.color.setRGB(c.sky[0] * k, c.sky[1] * k, c.sky[2] * k)
    for (const n of { living: ['living', 'desk'] }[id] ?? [id]) { const w = WINDOWS[n]; if (!w) continue /* the hall has none */; const p = new THREE.Mesh(q, m), far = n === 'desk', mid = (w.x0 + w.x1) / 2; p.position.copy(point(id, far ? [ROOMS.living.size[2] + 0.05, (w.y0 + w.y1) / 2, mid] : [mid, (w.y0 + w.y1) / 2, -0.05])); p.rotation.y = far ? Math.PI / 2 : 0; p.scale.set(w.x1 - w.x0, w.y1 - w.y0, 1); g.add(p) }
    return g
  }
  /** Light the room twice from its own reflection, so lamplight comes back off the walls. */
  bounce(id = this.place, half) { // half: 0 the lamps alone, 1 the same with what comes back off the walls; left out, both at once
    const o = this.rooms[id]; if (!o) return
    if (this.simple) { this.#env(o); this.dirty.add(id); return } // nothing there is drawn with reflections
    const r = this.r, s = o.scene, tm = r.toneMapping, D = this.doll, on = D.on, open = D.out ? D.shut() : null; D.on = false; cut.value = 99; keep.value.set(-1e3, -1e3, 1e3, 1e3) // the light in a room is the light with its walls up
    r.toneMapping = THREE.NoToneMapping
    this.#env(o); s.fog.density = 0; this.#levels(o, time.value); this.#own(id, true)
    const [x0, z0, x1, z1] = ROOMS[id].size, at = point(id, id === 'garden' ? [0, 1.8, 4.5] : [(x0 + x1) / 2, 1.4, (z0 + z1) / 2])
    const small = []; s.traverseVisible((m) => { if (m.isMesh && !m.isInstancedMesh && !['bulb', 'shade'].includes(m.name) && !m.geometry.isInstancedBufferGeometry) { const g = m.geometry; g.boundingSphere ?? g.computeBoundingSphere(); if (g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() < 0.22) small.push(m) } }) // sampled from among the leaves, every shadow on the house came out lime
    for (const m of small) m.visible = false // a cup makes no difference to the light in a room, and there are hundreds
    if (id === 'garden') this.lawns?.[0].step(0, 1.8, 4.5) // it looks every way at once
    r.shadowMap.needsUpdate = true
    const panes = ROOMS[id].out ? null : this.#panes(id); if (panes) s.add(panes)
    const last = ROOMS[id].out ? 0 : 1
    for (const i of half === undefined ? (last ? [0, 1] : [0]) : [half]) { s.environmentIntensity = i // start from the lamps alone each time, or light feeds on itself
      s.environment = (i && o.half ? o.half : this.blank).texture // from nothing, never from its own last picture: one bad dot in there would come back for good
      const n = this.pm.fromScene(s, 0.02, 0.1, 60, { size: this.envSize, position: at }); o.half?.dispose(); o.half = null
      if (i === last) { o.env?.dispose(); o.env = n; s.environment = n.texture } else { o.half = n; if (o.env) s.environment = o.env.texture } } // until the second half is done it keeps the light it had, or the room would go dark for a frame
    for (const m of small) m.visible = true; panes?.removeFromParent()
    r.toneMapping = tm; D.on = on; open?.(); this.#env(o); this.dirty.add(id)
  }
  /** The room's light, worked out once in the background when everything in it has arrived. */
  bakes = {}
  async #bake(id, root) {
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
    let s = null; while (!this.gone && !(s = this.rooms[id].ready && this.hands.space(id))) await wait(400) // it can only be read once the room is up
    if (this.gone) return
    const lit = await bakeRoom(s, ROOMS[id].size, DAY[id].filter(([, w]) => w).map(([p]) => p), () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok() }; c.port2.postMessage(0) })) // a timer would be slowed to a crawl in a tab left in the background
    if (this.gone) return lit.map.dispose()
    root.updateMatrixWorld(true); lit.to = root.matrixWorld.clone().invert(); this.bakes[id]?.map.dispose(); this.bakes[id] = lit; this.dirty.add(id); this.wake()
  }
  /** Draws something that stands in no room: nothing cut away, no floor under it to be in shade. */
  alone(fn) { const was = [cut.value, keep.value.clone(), craft.value, base.k.value, ports.k.value, bake.k.value]; bake.k.value = 0; cut.value = 99; keep.value.set(-1e3, -1e3, 1e3, 1e3); craft.value = base.k.value = ports.k.value = 0; try { fn() } finally { cut.value = was[0]; keep.value.copy(was[1]); craft.value = was[2]; base.k.value = was[3]; ports.k.value = was[4]; bake.k.value = was[5] } }
  /** time: day, sunset, night. sky: clear, rain, snow. waiting: you are still outside the door, and the lamps are on for you. */
  setMode(time, sky, waiting = false) {
    const first = this.mode === 'dark' && !waiting
    if (this.sky.first) this.sky.begin(sky)
    this.mode = waiting ? 'dark' : time; this.time = time; this.raining = sky === 'rain'; this.bright = !waiting && time === 'day' && sky !== 'rain'; this.to = light(time, sky)
    const from = structuredClone(this.cur)
    let swapped = false
    return this.animate(this.calm ? 0.01 : first ? 2.6 : 1.1, (k) => {
      this.cur = mix(from, this.to, ease(k)); this.view.paint(this.cur.view, this.cur.snow, this.cur.out.sunC); this.#apply()
      if (!swapped && k > 0.6) { swapped = true; this.todo.add(this.place) }
      if (k === 1) { for (const o of Object.values(this.rooms)) if (o.ready) this.todo.add(o.id); this.emit() }
    }, 'mode')
  }
  #env(o) {
    const c = this.cur, out = ROOMS[o.id].out, q = out ? c.out : c
    o.scene.fog.color.setRGB(...q.fog); o.scene.fog.density = q.fogD * (out && this.tier < 2 ? 2.2 : 1)
    o.scene.environmentIntensity = q.env * (out ? 1 : (0.35 + 0.65 * this.dim) * wx.uAmbient.value * (EVEN[o.id] ?? 1) * (this.time === 'night' ? 0.7 : 1)) * (o.id === 'bath' ? 0.92 : o.id === 'kitchen' && !this.simple ? 1.2 + 0.2 * Math.min(1, c.sun / 30) : 1) // white tiles throw it back at each other; dark cupboards swallow the light; the lightest setting has none of that
  }
  lit(id) { return lampOn(this.on_, id, this.bright) }
  #bulbs(o) {
    o.bulbs = []
    o.root.traverse((q) => {
      if (q.name === 'bulb' || q.name === 'shade') {
        if (!q.userData.own && q.name === 'bulb') { const m = q.material; q.material = m.clone(); q.material.onBeforeCompile = m.onBeforeCompile; q.material.customProgramCacheKey = m.customProgramCacheKey; q.userData.own = true } // a copy drops its own shader otherwise
        if (q.isInstancedMesh && q.userData.sw && !q.instanceColor) { q.userData.string = true; q.material.color.setScalar(q.material.color.r); this.#tone(q, 0) } // a string: every bulb has its own colour
        q.userData.base ??= q.material.color.clone()
        o.bulbs.push(q)
      }
    })
  }
  /** Everything that follows the weather and the switches but not the flicker. */
  #apply() {
    const c = this.cur
    this.beyond = (this.beyond ?? new THREE.Color()).setRGB(...c.out.low)
    this.r.toneMappingExposure = c.exp; wx.uDay.value.set(...c.leaf); soap.uLight.value = c.soap
    const room = [0.07 * c.bulb + 0.01, 0.045 * c.bulb + 0.008, 0.022 * c.bulb + 0.006]
    this.glass.forEach((g) => { const u = g.userData.u; u.uRain.value = Math.max(c.rain, this.sky.wet * 0.4); u.uFog.value = g.userData.frost ?? c.mist; u.uRoom.value.setRGB(...room) })
    for (const o of Object.values(this.rooms)) {
      this.#env(o)
      o.bulbs?.forEach((q) => {
        const on = q.userData.sw ? this.lit(q.userData.sw) : !this.bright, k = on ? c.bulb : 0.012 + 0.34 * c.amb
        if (q.name === 'shade') q.material.emissiveIntensity = on ? 0.4 * c.bulb : 0; else q.material.color.copy(q.userData.base).multiplyScalar(k)
        if (q.userData.string) this.#tone(q, this.on_[`tone:${q.userData.sw}`] ?? 0)
      })
      const L = o.L
      if (L.sky) { L.sky.color.setRGB(c.sky[0], c.sky[1], c.sky[2]); L.sky.intensity = c.sky[3] * ({ hall: 1.7, bath: 1.15, kitchen: 1.6 }[o.id] ?? 1) * (o.id === 'living' ? 1 - 0.7 * (this.parts.curtains?.k ?? 0) : o.id === 'kitchen' ? 1 - 0.7 * (this.parts.blind?.k ?? 0) : 1) }
      if (L.sun && !ROOMS[o.id].out) { L.sun.intensity = c.sun; if (this.time === 'sunset') L.sun.color.setRGB(1, 0.42, 0.18); else L.sun.color.setRGB(1, 0.86, 0.66) }
      if (o.weather) {
        const q = c.out, u = o.weather.sky.material.uniforms
        u.uTop.value.setRGB(...q.top)
        u.uLow.value.setRGB(...q.low)
        u.uStars.value = q.stars
        u.uCloud.value = q.cloud
        u.uSunC.value.setRGB(...q.sunC)
        u.uSun.value.set(...sunAt(this.time)); if (L.sun) { const y = L.sun.position.y; L.sun.position.copy(L.sun.target.position).add(u.uSun.value); if (y !== L.sun.position.y) this.dirty.add(o.id) } u.uSun.value.normalize()
        const f = o.weather.rain, w = f.material.uniforms; f.visible = c.rain + c.snow > 0.05; w.uA.value = Math.max(c.rain, c.snow); w.uSnow.value = c.snow > c.rain ? 1 : 0
        o.weather.flies.visible = q.fly > 0.05
        if (o.weather.pollen) o.weather.pollen.visible = q.sunC[0] > 0.5
      }
      if (o.id === 'garden' && L.sun) {
        const q = c.out, g = this.lit('garden-light') ? 1 : 0
        L.sun.color.setRGB(q.dir[0], q.dir[1], q.dir[2])
        L.sun.intensity = q.dir[3]
        L.a.intensity = q.lamp * g
        L.b.intensity = q.lamp * 0.5 * g
      }
    }
  }
  #tone(q, n) { if (q.userData.tone === n) return; q.userData.tone = n; const [, ...cs] = TONES[n], c = new THREE.Color(); for (let i = 0; i < q.count; i++) q.setColorAt(i, c.setRGB(...cs[i % cs.length])); q.instanceColor.needsUpdate = true }
  /** How much soft light a room has, 0 to 1: daylight through the window, and whatever is lit in it. All of it off at night leaves only the moon. */
  #soft(id) {
    const on = (k) => (this.lit(k) ? 1 : 0), a = Math.max(0.24, this.cur.amb) // never pitch dark: after a moment your eyes find their way by the moon
    return a + (1 - a) * (id === 'living' ? Math.min(1, on('stand-light') * 0.4 + on('lamp-light') * 0.2 + on('string-light') * 0.15 + (this.fireK ?? 1) * 0.35 + (this.telly?.glow ?? 0) * 0.12) : on(`${id}-light`)) * 0.6
  }
  #levels(o, t) {
    const c = this.cur, L = o.L, d = this.dim, n = (s, f, a) => 1 + (this.calm ? 0 : noise(t * f, s) * a), on = (id) => (this.lit(id) ? 1 : 0)
    const soft = this.#soft(o.id); if (o.id === this.eyeRoom) air.value.setRGB(0.9, 0.93, 0.95).multiplyScalar(0.42 + 0.62 * soft)
    if (ROOMS[o.id].out) return
    if (o.id === 'hall') { const k = on('hall-light'); L.main.intensity = c.hall * (this.bright ? 0.32 : 0.6) * k * d; L.fill.intensity = (c.fill * 0.4 * soft + c.hall * 0.13 * k) * d }
    if (o.id === 'bath') { // the lamp over the basin and the candle beside it are one light, that moves down to the flame when it is lit
      const k = on('bath-light'), q = this.wickK = damp(this.wickK ?? 0, on('bath-candle'), 4, this.dt ?? 0.016), F = L.fill; F.userData.home ??= [F.position.clone(), F.color.clone()]
      L.main.intensity = c.bath * (this.bright ? 0.35 : 1.4) * k * d
      F.position.lerpVectors(F.userData.home[0], WICK, q); F.color.copy(F.userData.home[1]).lerp(EMBER, q * 0.8)
      F.intensity = ((c.fill * 0.1 * soft + (this.bright ? 0.25 : 0.45) * k) * (1 - q) + q * (this.bright ? 0.9 : 1.7) * n(4, 3.6, 0.13) * n(6, 0.8, 0.06)) * d; this.tub?.candle(q)
    }
    if (o.id === 'kitchen') { // by day, with the lamp off, its light stands in the window instead, so whatever is on the worktop throws a shadow away from the glass
      const k = on('kitchen-light'), shut = this.parts.blind?.k ?? 0; if (L.main.userData.at !== k) { L.main.userData.at = k; L.main.decay = k ? 2 : 1.1; L.main.position.set(...(k ? [KT.DINE.x, 1.71, KT.DINE.z] : [2.69, 2.05, 0.07])); L.main.color.setHex(k ? 0xffd2a0 : 0xf2f5ff).lerp(MILK, k ? 0.88 : 0); this.dirty.add('kitchen') }
      L.main.intensity = (k ? c.pendant * (this.bright ? 0.6 : 1) : c.fill * 0.8 * this.cur.amb * (1 - 0.75 * shut)) * d; L.fill.color.setHex(0xfdf3ea).lerp(NOON, soft * (1 - k * 0.7)); L.fill.intensity = (c.fill * (k ? 0.5 : 0.24) * soft * (1 - 0.35 * shut) + c.under * 1.9 * k * (this.bright ? 0.4 : 1)) * (0.4 + 0.6 * d) }
    if (o.id === 'living') {
      const f = this.fireK ?? 1, k = on('stand-light')
      L.main.intensity = (0.12 + f * 0.88) * c.fire * (1 + this.boost * 0.5) * (1 + (n(2, 2.6 + this.draught * 4, 0.08 + this.draught * 0.3) * n(5, 0.9, 0.05) - 1) * f) * (this.shot === 'bowl' ? 1 : d)
      L.fill.intensity = c.fill * (this.bright ? 1.15 : 2.2) * soft * (0.3 + 0.7 * d); L.lamp.intensity = c.stand * 1.7 * k * d
      L.a.intensity = (c.fairy * 0.5 * on('string-light')) * d; if (L.desk) L.desk.intensity = c.lamp * on('lamp-light') * d
      const glow = this.telly.glow
      if (this.candleOn) {
        L.b.position.copy(this.candleAt)
        L.b.color.setHex(0xffa865)
        L.b.intensity = 0.5 * n(3, 4.2, 0.12)
      } else { L.b.position.copy(this.tvAt); L.b.color.setRGB(...this.telly.now.col); L.b.intensity = glow * 2.2 * n(7, 0.7, 0.16) * d }
      this.bowl.userData.glow(this.bowlGlow)
    }
    // the light that comes from nowhere in particular: turned well down, and further at night with the lamps off
    if (L.fill) L.fill.intensity *= Math.min(1.2, wx.uAmbient.value * 1.15) * (EVEN[o.id] ?? 1) * (this.time === 'night' ? 0.5 + 0.5 * Math.min(1, [L.lamp, L.desk, L.a].reduce((n, l) => n + (l?.intensity ?? 0), o.id === 'living' ? 0 : 8) / 8) * (o.id === 'living' ? 0.4 : 1) : 1) // the living room's is strong: left alone at night it lit the whole floor as if by day
    if (o.id === 'living') { if (L.sun) L.sun.intensity = c.sun * 1.35; if (L.lamp) L.lamp.intensity *= 1.25; if (L.desk) L.desk.intensity *= 1.25 }
    if (this.doll.on) { L.fill.intensity += { day: 4.5, night: 0.5 }[this.time] ?? 2 // with the roof off, light falls in from above
    }
    if (L.key) {
      const s = this.shot && SHOTS[this.shot], key = s?.room === o.id && s.key, at = !key && o.id === 'kitchen' && this.#stove()
      const sig = key ? this.shot : at?.[0] ?? null, move = sig && o.keyFor !== sig // it goes out before it is somewhere else
      if (move && (o.keyI ?? 0) < 0.03) {
        o.keyFor = sig
        if (key) { L.key.position.copy(this.#spot(s, key[0])); L.key.target.position.copy(this.#spot(s, s.c)) } else { L.key.position.set(...at[1]); L.key.target.position.set(...at[2]) }
        L.key.userData.was ??= [L.key.color.clone(), L.key.angle]; if (at?.[4]) L.key.color.set(at[4]); else L.key.color.copy(L.key.userData.was[0]); L.key.angle = at?.[5] ?? L.key.userData.was[1]
        this.dirty.add(o.id)
      }
      o.keyI = damp(o.keyI ?? 0, move && o.keyFor !== sig ? 0 : key ? key[1] * (this.bright ? 0.5 : 1) : at ? at[3] : 0, move ? 12 : 3.5, this.dt ?? 0.016)
      L.key.intensity = o.keyI
    }
    this.#env(o)
  }
  /** What in the kitchen has a light of its own on just now: [which, from, to, how strong, colour, how wide]. */
  #stove() {
    const cold = ['fridge', 'freezer'].find((k) => this.parts[k]?.k > 0.05); if (cold) return [cold, [1.0, 1.95, COLD[cold].z], [0.2, 0.95, COLD[cold].z], cold === 'fridge' ? 2.2 : 1.5]
    const hot = this.hands.oven > 60, ring = HOB.findIndex((_, i) => this.on_[`hob-${i}`])
    if (hot && (this.parts.oven.k > 0.05 || !this.on_.hood)) return ['oven', [0.52, 0.7, 1.35], [0.2, 0.36, 1.35], 2.6 * Math.min(1, this.hands.oven / 180), '#ff9d5c', 1.0]
    if (this.on_.hood) return ['hood', [0.3, 1.57, 1.35], [0.3, 0.9, 1.35], 4.5, '#ffe2b4', 1.15]
    return ring < 0 ? null : [`gas-${ring}`, [HOB[ring][2] + 0.1, 0.96, -HOB[ring][1]], [0, 1.2, -HOB[ring][1]], 0.5, '#7fa8ff', 1.2]
  }
  // a shot's coordinates, out of its zone and into its room
  #spot(s, p) { return s.zone ? LV.zoned(s.zone, p) : V(...p) }

  /* -------------------------------------------------------------- picture */
  #post() {
    this.crisp = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, resolveDepthBuffer: false, samples: this.tier < 2 && this.opt.edges ? this.fine : 0 })
    const c = (this.composer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }))) // four looks at every edge: without them thin grooves break up into dashes as you move
    if (this.tier === 2) {
      const ao = (this.ao = new N8AOPass(new THREE.Scene(), this.cam, 4, 4))
      ao.beautyRenderTarget.samples = this.opt.edges ? this.fine : 0
      Object.assign(ao.configuration, { aoRadius: 0.42, distanceFalloff: 0.7, intensity: 2.6, aoSamples: 16, denoiseSamples: 8, denoiseRadius: 10, halfRes: true, gammaCorrection: false, autoRenderBeauty: false }) // we fill its buffer ourselves
      ao.configuration.autoDetectTransparency = ao.configuration.transparencyAware = false
      ao.configuration.color = new THREE.Color(0.012, 0.007, 0.004)
      c.addPass(ao)
      this.plain = new RoomsPass(this); this.plain.enabled = false; c.addPass(this.plain) // stands in for the corner shading if that proves too much
    } else c.addPass(new RoomsPass(this))
    this.film = graded(this.tier, this.tier < 2 && !this.simple)
    if (this.tier === 2 && !this.simple) c.addPass((this.taa = new TAAPass(this.cam, this.film.uniforms.tDepth))) // before the glow, so that a shimmering glint does not make one that flickers
    if (this.simple) { c.addPass(this.film); c.addPass(crisp(new FXAAPass())); return this.setOptions(true) }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.7, 1.35); const sized = this.bloom.setSize.bind(this.bloom); this.bloom.setSize = (w, h) => sized(w / 2, h / 2) // a glow has no detail in it: a quarter of the dots look the same
    if (this.coarse) { const b = this.bloom, size = b.setSize; b.setSize = (w, h) => size.call(b, w / 2, h / 2) } // glow is a blur anyway
    c.addPass(this.bloom); c.addPass(this.film)
    c.addPass(crisp(new FXAAPass())) // edges are smoothed again once the light has its final brightness
    this.setOptions(true)
  }
  /** What was chosen in the settings, at once, without building anything again. */
  setOptions(first) {
    if (!this.film) { this.opt = options.all(this.auto); return } // chosen on the front step, before there is a picture
    const was = this.opt, o = (this.opt = options.all(this.auto)), u = this.film.material.uniforms, [, sat, warm, con, mono, grain] = LOOKS[o.look] ?? LOOKS.house, eq = (...k) => !first && k.every((q) => was[q] === o[q])
    u.uLook.value.set(sat, warm, con, mono); u.uPrint.value.set(o.bright, 0.35 * grain * o.grain); this.sky.k = o.wind
    if (!eq('sharp', 'ao', 'glow', 'edges', 'outside', 'adapt', 'preset')) { // a fresh start for whatever had been given up along the way
      this.shut = this.stark = this.cpuBound = this.noFine = false; this.top = 1; this.tried = this.rising = null; this.recent = []; this.bare = !o.outside; if (this.bloom) this.bloom.enabled = o.glow
      if (this.ao) {
        this.ao.enabled = o.ao
        this.plain.enabled = !o.ao
        const n = o.edges ? this.fine : 0, b = this.ao.beautyRenderTarget
        if (b.samples !== n) { b.samples = n; b.dispose() }
        if (!o.ao || this.crisp.samples) this.#samples(o.ao ? 0 : n)
      } else if (this.crisp.samples !== (o.edges ? this.fine : 0)) this.#samples(o.edges ? this.fine : 0)
      this.scale = 1; if (!first) { const b = this.blend; this.resize(); this.blend = b }
    }
    if (first && this.bloom) Object.assign(this.bloom, { strength: 0.32, radius: 0.9, threshold: 1.08 }) // light spreads like it does through mist
    if (!eq('grass')) this.#sow()
    if (!eq('shadows')) { for (const l of this.shades ?? []) l.shadow.intensity = o.shadows ? l.userData.deep ?? 1 : 0; for (const id of Object.keys(this.rooms)) this.dirty.add(id) }
    if (!first) this.wake()
  }
  #sow() { for (const g of this.lawns ?? []) if (g && (g.much ?? 1) !== this.opt.grass) { g.much = this.opt.grass; g.plant(g.much) } }
  /** The wind shows the way: leaves blow from where you stand towards something in the house. False if it can't be led to from here. */
  guide(room, id, at) {
    const t = THINGS.find((q) => q.room === room && q.id === id), m = this.me
    if (!room) return false
    const pts = this.house.path([m.x, m.z], at ?? toWorld(room, ...(t ? t.stand : PLACES[room][0]))), y = (this.foot ?? 0) + 1.15, d = [Math.sin(m.yaw), Math.cos(m.yaw)]
    if (!pts?.length) return false
    this.way.userData.send([V(m.x - d[0] * 0.5, y + 0.25, m.z - d[1] * 0.5), ...(Math.hypot(pts[0][0] - m.x, pts[0][1] - m.z) > 1.4 && (pts[0][0] - m.x) * d[0] + (pts[0][1] - m.z) * d[1] < 0 ? [V(m.x + d[0] * 0.9, y, m.z + d[1] * 0.9)] : []), ...pts.map(([a, b]) => V(a, y, b))])
    this.sky.push = 0.5; this.hooks.sound?.('rustle'); this.wake(); return true
  }
  /** One frame as a picture, exactly as it stands. */
  snap() { this.draw(); return new Promise((ok, no) => this.canvas.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png')) }
  resize = () => {
    const el = this.canvas.parentElement, w = (this.w = el.clientWidth || 1), h = (this.h = el.clientHeight || 1)
    const pr = Math.min(devicePixelRatio || 1, [1.35, 1.6, 2][this.tier], Math.sqrt(PIXELS[this.tier] / (w * h))) * this.scale * this.opt.sharp
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false)
    this.composer?.setPixelRatio(pr); this.composer?.setSize(w, h); this.crisp?.setSize(this.canvas.width, this.canvas.height)
    this.cam.aspect = w / h; this.portrait = w / h < 0.85
    this.px = h * pr; wx.uPix.value = 1.2 / this.px; if (this.film) this.film.uniforms.uAspect.value = w / h; if (this.film?.lens) this.film.lens.value = 0.5 / Math.tan((this.cam.fov * Math.PI) / 360) // how much of the picture a metre fills, a metre away
    this.pose = null; this.blend = null
    this.emit()
  }
  // the part of the screen an opening covers, cut where it passes behind you
  #cover(box) {
    const m = (this.pvm ??= new THREE.Matrix4()).multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse), e = 0.03
    const c = (this.corners ??= Array.from({ length: 8 }, () => new THREE.Vector4()))
    for (let i = 0; i < 8; i++) c[i].set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z, 1).applyMatrix4(m)
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9
    const add = (x, y, w) => { x0 = Math.min(x0, x / w); x1 = Math.max(x1, x / w); y0 = Math.min(y0, y / w); y1 = Math.max(y1, y / w) }
    for (let i = 0; i < 8; i++) {
      if (c[i].w > e) add(c[i].x, c[i].y, c[i].w)
      for (const b of [1, 2, 4]) {
        const j = i | b
        if (j === i || (c[i].w > e) === (c[j].w > e)) continue
        const k = (e - c[i].w) / (c[j].w - c[i].w)
        add(c[i].x + (c[j].x - c[i].x) * k, c[i].y + (c[j].y - c[i].y) * k, e)
      }
    }
    return x0 > x1 ? null : [x0, y0, x1, y1]
  }
  /** Which rooms can be seen from here, through open doors and glass, and through how much of the screen. */
  #sight() {
    this.portals ??= [...Object.values(this.doors).map((d) => ({ a: d.def.a, b: d.def.b, box: d.box, see: () => d.k > 0.001 || d.def.glass })), ...[WINDOWS.kitchen].map((w) => ({ a: 'kitchen', b: 'garden', box: worldBox('kitchen', [w.x0, w.y0, -T], [w.x1, w.y1, 0]), see: () => true })), { a: 'living', b: 'garden', slide: backView(), box: worldBox('living', [WINDOWS.living.x0, WINDOWS.living.y0, -T], [WINDOWS.living.x1, WINDOWS.living.y1, 0]), see: () => true }, ...[['curtains-desk', WINDOWS.desk]].map(([id, w]) => ({ a: 'living', b: 'garden', slide: WEST, box: worldBox('living', [ROOMS.living.size[2], w.y0, w.x0], [ROOMS.living.size[2] + T, w.y1, w.x1]), see: () => (this.parts[id]?.k ?? 0) < 0.99 })) /* drawn shut, the pines are not drawn at all */, { a: 'garden', b: 'living', slide: { dx: -backView().dx }, box: worldBox('garden', [WINDOWS.back.x0, WINDOWS.back.y0, -T], [WINDOWS.back.x1, WINDOWS.back.y1, 0]), see: () => true }]
    // slide: the garden is outside this window too, but not where you stand: the big one is west of the fence, so it borrows the view from the garden's own wall
    const seen = []
    const visit = (id, rect, from, depth) => {
      const old = seen.find((s) => s.id === id && !s.slide)
      if (old) { old.rect = [Math.min(old.rect[0], rect[0]), Math.min(old.rect[1], rect[1]), Math.max(old.rect[2], rect[2]), Math.max(old.rect[3], rect[3])] } else seen.push({ id, rect, depth })
      if (depth > 2 || (id === 'garden' && depth)) return // from indoors you can look out, but never out and back in: that room's picture would be painted over this one
      for (const p of this.portals) {
        const to = p.a === id ? p.b : p.b === id && !p.slide ? p.a : null
        if (!to || to === from || !this.rooms[to]?.ready || !p.see() || (this.shut && id === 'garden' && to !== 'hall')) continue
        const c = this.#cover(p.box); if (!c) continue
        const q = [Math.max(rect[0], c[0]), Math.max(rect[1], c[1]), Math.min(rect[2], c[2]), Math.min(rect[3], c[3])]
        if (q[2] - q[0] > 0.004 && q[3] - q[1] > 0.004) p.slide ? seen.push({ id: to, rect: q, depth: depth + 1, slide: p.slide }) : visit(to, q, id, depth + 1)
      }
    }
    visit(this.rooms[this.eyeRoom]?.ready ? this.eyeRoom : this.place, FULL, null, 0)
    return seen.sort((a, b) => b.depth - a.depth)
  }
  /** Moves the eye to where a window's view is taken from. Answers how to put it back. */
  #slid({ slide }) {
    if (!slide) return null
    const c = this.cam, was = c.position.clone()
    c.position.x += slide.dx; c.updateMatrixWorld()
    return () => { c.position.copy(was); c.updateMatrixWorld() }
  }
  /** Narrows the lens to the part of the picture a room is seen in, [x, y, w, h] in dots. What falls outside the doorway is then never drawn. Answers how to widen it again. */
  #narrow([x, y, w, h], W, H) {
    const p = this.cam.projectionMatrix, was = p.clone(), sx = W / w, sy = H / h, m = new THREE.Matrix4().set(sx, 0, 0, (W - 2 * x - w) / w, 0, sy, 0, (H - 2 * y - h) / h, 0, 0, 1, 0, 0, 0, 0, 1)
    p.premultiply(m); return () => p.copy(was)
  }
  drawRooms(rt) {
    this.film.uniforms.tDepth.value = rt.depthTexture ?? null
    const r = this.r, W = rt.width, H = rt.height, auto = r.autoClear
    r.autoClear = false
    // a place that isn't built yet is plain sky through the window, never a black hole
    rt.scissorTest = false; r.setRenderTarget(rt); const far = r.state.buffers.depth
    const D = this.doll; r.setClearColor(ROOMS[this.eyeRoom]?.out ? this.beyond ?? 0 : 0x241b14, 1); far.setClear(0.999995); r.clear(); far.setClear(1); r.setClearColor(0, 1) // indoors the only empty places are the hairs round a shut door, and those are dark. Just short of infinity, which the corner shading would paint black
    if (D.out) D.draw(r, this.cam)
    const hid = {}
    // a door hangs in both its rooms, in each one's light: of two in the same place, only the nearer room's is drawn, or they flicker through each other
    for (const d of Object.values(this.doors)) {
      const both = d.copies.filter((c) => this.seen.some((s) => s.id === c.room && !s.slide)), near = both.length > 1 ? (side(d.def, this.cam.position.x, this.cam.position.z) < 0 ? d.def.a : d.def.b) : null // the one on your side of the wall: a room seen through its window has no say
      for (const c of d.copies) for (const { g } of c.set) { g.visible = !near || c.room === near; if (!g.visible) (hid[c.room] ??= []).push(g) }
    }
    for (const s of this.seen) {
      const [x0, y0, x1, y1] = s.rect, a = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * W) - 2), b = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * H) - 2)
      const box = [a, b, Math.min(W, Math.ceil((x1 * 0.5 + 0.5) * W) + 2) - a, Math.min(H, Math.ceil((y1 * 0.5 + 0.5) * H) + 2) - b], part = s.rect !== FULL && box[2] > 0 && box[3] > 0
      rt.scissor.set(...box); rt.scissorTest = s.rect !== FULL
      const stale = (r.shadowMap.needsUpdate = this.dirty.delete(s.id) && this.opt.shadows); this.rooms[s.id].together?.check(); if (this.simple) this.#around(s.id); r.setRenderTarget(rt)
      // it still has to throw its shadow there: those are drawn first, through a camera that sees nothing
      if (stale && hid[s.id]) { for (const g of hid[s.id]) g.visible = true; r.render(this.rooms[s.id].scene, NOWHERE); for (const g of hid[s.id]) g.visible = false }
      this.#own(s.id, !D.out)
      if (s.id === 'garden') { const hid = (id) => !s.slide && ((this.shut && id !== 'hall') /* the hall is built before you can start: no curtain over the front door */ || !this.rooms[id]?.ready); this.sash.visible = hid('living'); for (const q of this.panes) q.visible = hid(q.userData.room) }
      const back = this.#slid(s); keep.value.set(...(D.out && !back && ROOMS[s.id].out ? D.yard(s.id) : [-1e3, -1e3, 1e3, 1e3])); cut.value = D.out && !ROOMS[s.id].out ? D.cut : 99; const F = this.rooms[s.id].scene.fog, fd = F.density; if (D.out) F.density = fd * 0.3
      const wide = part && this.#narrow(box, W, H); if (part) { rt.viewport.set(...box); r.setRenderTarget(rt); inkFor(this.w, (this.h * box[3]) / H) }
      r.render(this.rooms[s.id].scene, this.cam); F.density = fd; back?.(); if (part) { wide(); rt.viewport.set(0, 0, W, H); inkFor(this.w, this.h) }
    }
    rt.scissorTest = false; r.setRenderTarget(null); r.autoClear = auto
  }
  // what the room's own reflections would have given, for the picture that goes without them
  #around(id) {
    const o = this.rooms[id], c = this.cur, k = o.scene.environmentIntensity, out = ROOMS[id].out, d = c.out.dir, a = around.uAbove.value, b = around.uBelow.value
    if (out) {
      a.setRGB(d[0], d[1], d[2]).multiplyScalar(k * (0.16 + 0.05 * d[3]))
      b.copy(a); b.r *= 0.42; b.g *= 0.85; b.b *= 0.3 // what comes up off grass is green
    } else {
      const l = (this.lit(`${id === 'living' ? 'stand' : id}-light`) ? 1 : 0) * 0.26, s = (0.08 + c.fill * 0.042) * (0.15 + 0.85 * this.#soft(id))
      a.setRGB(s * c.sky[0] * 1.1 + l, s * c.sky[1] + l * 0.78, s * c.sky[2] * 0.84 + l * 0.6).multiplyScalar(k * 1.2)
      b.copy(a).multiply(BELOW)
    }
  }
  draw() {
    this.r.info.reset()
    this.#lens()
    this.taa?.nudge()
    if (this.ao?.enabled) this.drawRooms(this.ao.beautyRenderTarget)
    this.composer.render(); this.taa?.settle(); this.#line()
  }
  // in a handmade room they move like little models, twelve poses a second. In your arms, or at play, they stay smooth
  #pets(dt) {
    const p = this.pets; this.petT = (this.petT ?? 0) + dt
    p.step(this.petT); this.petT = 0
  }
  // Where the shadow falls from: the sun out of doors, indoors the light that is strongest where you stand. Your own body
  // is not in the shadow maps (they are only redrawn when a room changes), so its shape is worked out as the picture is made.
  #shade(u, sun) {
    const room = ROOMS[this.eyeRoom], L = this.rooms[this.eyeRoom]?.L, floor = this.foot ?? 0, high = this.cam.position.y - floor
    const chest = (this.chest ??= V()).set(this.cam.position.x, floor + high * 0.6, this.cam.position.z), to = (this.toLight ??= V()), at = (this.lightAt ??= V())
    let best = 0
    if (room?.out && sun) { to.copy(sun.position).sub(sun.target.position).normalize(); best = 1 }
    else for (const l of Object.values(L ?? {})) {
      if (l.isDirectionalLight || !(l.intensity > 0.3)) continue
      l.getWorldPosition(at).sub(chest); const w = l.intensity / (1.5 + at.lengthSq()); if (w <= best) continue
      best = w; to.copy(at).normalize()
    }
    to.normalize(); const low = room?.out ? 0.4 : 0.82; if (to.y < low) { const flat = Math.sqrt((1 - low * low) / Math.max(1e-6, to.x * to.x + to.z * to.z)); to.set(to.x * flat, low, to.z * flat) } // indoors it stays on the floor: up a wall it looked like someone standing there
    u.uContact.value = this.opt.shadows && best > 0 ? (room?.out ? 0.38 : 0.26) : 0
    u.uSunV.value.copy(to).transformDirection(this.cam.matrixWorldInverse)
    u.uBody.value = this.opt.shadows && best > 0 && !this.shot && !this.seat && !this.free && high > 0.7 ? (room?.out ? 0.8 : 0.74) : 0
    u.uToLight.value.copy(to)
    const yaw = this.me.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw)
    u.uFeet.value.set(this.cam.position.x - fx * 0.1, floor, this.cam.position.z - fz * 0.1, Math.min(1.1, high / 1.6)); u.uSide.value.set(-fz, fx)
  }
  // close up, the lens settles on the thing itself and lets the edges of the picture go soft
  #lens() {
    const u = this.film?.material.uniforms, s = SOFT.includes(this.shot) && SHOTS[this.shot]; if (!u?.uSoft) return
    const k = damp(u.uSoft.value, s ? 1 : 0, 3, this.dt ?? 0.016); u.uSoft.value = k < 0.004 ? 0 : k; u.uAspect.value = this.w / this.h
    const wider = damp(this.wide ?? 0, this.pets?.game ? 14 : 0, 3.5, this.dt ?? 0.016); this.wide = wider < 0.05 ? 0 : wider
    const fine = this.tier === 2 && !this.shot, yard = this.rooms.garden?.L.sun
    u.uAuto.value = damp(u.uAuto.value, fine && this.opt.dof !== false && this.near ? 0.24 : 0, 5, this.dt ?? 0.016); if (u.uAuto.value < 0.004) u.uAuto.value = 0
    const traced = this.taa?.u
    if (traced) {
      this.taa.smooth = Boolean(this.opt.edges); this.taa.moving = this.tweens.size > 0 || Boolean(this.pets?.game || this.pets?.arms || this.body?.act || this.hands?.held) /* hands and animals move without a tween: less history, no trails */
      this.#shade(traced, yard)
      // stepping through a doorway changes which light counts: come round to it, do not jump
      const t = 1 - Math.exp(-5 * (this.dt ?? 0.016)), was = (this.shaded ??= { contact: 0, body: 0, to: traced.uToLight.value.clone() })
      was.contact += (traced.uContact.value - was.contact) * t; was.body += (traced.uBody.value - was.body) * t; was.to.lerp(traced.uToLight.value, t).normalize()
      traced.uContact.value = was.contact; traced.uBody.value = was.body; traced.uToLight.value.copy(was.to); traced.uSunV.value.copy(was.to).transformDirection(this.cam.matrixWorldInverse)
    }
    u.uTan.value.set(1 / this.cam.projectionMatrix.elements[0], 1 / this.cam.projectionMatrix.elements[5]); traced?.uTan.value.copy(u.uTan.value)
    const q = this.cur.out
    u.uRays.value = 0
    if (this.tier === 2 && this.opt.glow && yard && ROOMS[this.eyeRoom]?.out) {
      const d = (this.sunSeen ??= V()).copy(yard.position).sub(yard.target.position).transformDirection(this.cam.matrixWorldInverse)
      if (d.z < -0.15) { u.uSunUv.value.set((d.x / -d.z) / u.uTan.value.x * 0.5 + 0.5, (d.y / -d.z) / u.uTan.value.y * 0.5 + 0.5); u.uRays.value = 0.09 * Math.min(1, -d.z * 1.5) * Math.min(1, yard.intensity / 8); u.uRayC.value.copy(yard.color) }
    }
    const on = !this.ao?.enabled || Boolean(s) || u.uSoft.value > 0 || u.uAuto.value > 0 || u.uRays.value > 0 || Boolean(this.taa), t = this.composer.renderTarget1, px = Math.max(1, t.height / 850), out = ROOMS[this.eyeRoom]?.out
    u.uInk.value.set(px / t.width, px / t.height, out ? 0 : 0.16, 9); u.uFocus.value.z = this.cam.near; u.uFocus.value.w = this.cam.far // leaves are all edges, so the line is thinner out there
    if (this.cur.tint) { u.uDark.value.fromArray(this.cur.tint); u.uLight.value.fromArray(this.cur.tint, 3) }
    u.uLook.value.y = (LOOKS[this.opt.look] ?? LOOKS.house)[2] + (ROOMS[this.eyeRoom]?.out ? 0 : this.cur.wb ?? 0) // your eyes get used to lamplight: by day white is white, and only the evening stays gold
    // how far away everything is: the ink needs it, and so does the soft lens. Corner shading keeps its own
    if (on !== Boolean(this.composer.renderTarget1.depthTexture)) for (const t of [this.crisp, this.composer.renderTarget1, this.composer.renderTarget2]) { t.resolveDepthBuffer = on; t.depthTexture?.dispose(); t.depthTexture = on ? new THREE.DepthTexture(t.width, t.height) : null; t.dispose() }
    if (s) { const q = this.#spot(s, s.c), p = point(s.room, [q.x, q.y, q.z]).applyMatrix4(this.cam.matrixWorldInverse); u.uFocus.value.set(-p.z, s.r * 1.15, this.cam.near, this.cam.far) }
  }
  // the thing E would use, picked out with a line of light
  #line() {
    const t = this.near, o = (this.outline ??= new Outline()), on = o.set(this.shot || this.seat || this.free ? null : t && this.shape(t))
    this.framed = Boolean(t && !on && !t.now && t.id !== 'pond') // four corners round a whole pond slide about over the water like a shadow
    if (!o.of && !o.fading) return
    const rect = o.roots && this.#cover(o.box((this.lineBox ??= new THREE.Box3())))
    if (rect) o.draw(this.r, this.cam, [Math.max(-1, rect[0]), Math.max(-1, rect[1]), Math.min(1, rect[2]), Math.min(1, rect[3])], this.dt ?? 0.016, this.r.getPixelRatio() * (this.h / this.canvas.clientHeight || 1))
    if (o.fading) this.wake()
  }
  /** The model behind something in the list, where it has one of its own. */
  shape(t) {
    if (t.item) return [this.hands.items.get(t.item)?.g].filter(Boolean)
    if (t.pet) return [t.pet]
    if (t.id === 'pendant') return [this.pendant.children[0]]
    if (t.id === 'shattaf-trigger') return [this.shattaf]
    if (t.id === 'bath-plug' || (t.id === 'shattaf' && this.isOn('shattaf'))) return null
    if (t.door) { const c = this.doors[t.door].copies.find((q) => q.room === this.eyeRoom) ?? this.doors[t.door].copies[0]; return c.set.map((s) => s.g) }
    if (t.look0) return [t.look0]
    if (t.look) return [this.parts[t.look]?.g].filter(Boolean)
    if (t.at) return [this[t.at] ?? this.parts[t.at]?.g].filter(Boolean)
    if (t.hob !== undefined && this.hands.full) return [this.parts[t.part]?.g, this.hands.onRing(t.hob)?.g].filter(Boolean) // hands full: the pan is as good as the ring under it
    return t.part && this.parts[t.part] ? [this.parts[t.part].g] : null
  }

  /* -------------------------------------------------------------- where the camera wants to be */
  /** Over the bed? You get there by jumping, and you can walk about on it. */
  #mattress() { return false } // the bed is up in the loft: there is no jumping on to it from the floor
  /** Up in the loft, on your feet or in bed. */
  get upstairs() { return this.aloft || this.seat === SEATS.bed }
  /** A point in the world brought onto the loft's boards, and how far it was from them. */
  #onLoft(x, z) {
    const [a, b] = toLocal('living', x, z), [x0, z0, x1, z1] = LOFT.walk, p = clamp(a, x0, x1), q = clamp(b, z0, z1)
    return { at: toWorld('living', p, q), off: Math.hypot(a - p, b - q) }
  }
  /** Up the ladder (way 1) or down it (-1). Up there you walk as you do anywhere, only lower under the roof. */
  climb(way) {
    const from = this.pose && structuredClone(this.pose), up = way > 0
    this.#cut()
    this.aloft = up; this.low = false; this.path = null; this.perched = false; this.up = this.vy = this.dip = this.vx = this.vz = 0
    const [x, z] = toWorld('living', ...(up ? LOFT.landing : LOFT.below)), [a, b] = toWorld('living', ...(up ? [5.9, 4.5] : [5.06, 3.1]))
    Object.assign(this.me, { x, z, yaw: Math.atan2(a - x, b - z), pitch: up ? -0.3 : 0.1 })
    this.place = 'living'; this.foot = up ? LOFT.top : 0; this.eye = up ? LOFT.eye : EYE
    this.#climb(way, from); this.wake(); this.emit()
  }
  /** The highest thing under your feet that you could step onto, or null where nothing has been read. */
  #under(x, z, feet) {
    const s = this.hands.spaces[this.place]; if (!s?.ready) return null
    const [a, b] = toLocal(this.place, x, z); let top = 0
    for (const [i, j] of FEET) for (let c = s.at(a + i * 0.09, b + j * 0.09) ?? [], n = 1; n < c.length; n += 2) if (c[n] <= feet + 0.22 && c[n] > top) top = c[n]
    return top || null // nothing there: the ground itself counts, which in the pond is below zero
  }
  /** Is there room for you here with your feet at this height? Off the floor, furniture only counts as far as it stands in your way. */
  #over(x, z, feet = (this.foot ?? 0) + this.up) {
    if (this.house.free(x, z)) return true
    const s = this.hands.spaces[this.place], [x0, z0, x1, z1] = ROOMS[this.place].size, [a, b] = toLocal(this.place, x, z)
    if (!s?.ready || a < x0 + 0.17 || a > x1 - 0.17 || b < z0 + 0.17 || b > z1 - 0.17) return false
    let some = feet > 0.95 // something solid that is not in the map (a chair, a hedge) is as high as your chest
    for (const [i, j] of FEET) for (let c = s.at(a + i * 0.15, b + j * 0.15) ?? [], n = 1; n < c.length; n += 2) { if (c[n] > feet + 0.22 && c[n - 1] < feet + 1.35) return false; if (c[n] > 0.12) some = true }
    return some
  }
  /** Something ahead you could get up on or over, and how high it is. */
  #ledge() {
    const m = this.me, v = Math.hypot(this.vx ?? 0, this.vz ?? 0), [dx, dz] = v > 0.3 ? [this.vx / v, this.vz / v] : [Math.sin(m.yaw), Math.cos(m.yaw)], foot = this.foot ?? 0
    for (let d = 0.3; d < 0.95; d += 0.08) {
      const x = m.x + dx * d, z = m.z + dz * d; if (this.#over(x, z, foot)) continue
      for (let h = 0.3; h < 1.3; h += 0.05) if (this.#over(x, z, foot + h)) return h
    }
    return 0
  }
  ground0(x, z) {
    if (this.aloft) return LOFT.top
    if (this.place === 'living' && this.onBed && this.#mattress(x, z, 0)) return S.MATTRESS.y
    const base = this.#ground(x, z); if (this.path || this.seat || !(this.perched || this.up > 0 || this.vy)) return base
    return Math.max(base, this.#under(x, z, (this.foot ?? 0) + this.up) ?? base)
  }
  #ground(x, z) {
    if (this.place !== 'garden') return 0
    const [a, b] = toLocal('garden', x, z)
    return b > 0 ? G.footing(a, b) : 0
  }
  #head([x, , z]) { const r = ROOMS[this.place]; return r.out ? 99 : this.place === 'living' ? Math.min(3.5, 2.5 + Math.max(0, toLocal('living', x, z)[1]) / 2.6) : r.h - 0.12 }
  #first() {
    const m = this.me, s = this.seat, e = s ? point(s.room, s.eye) : null
    const p = e ? e.toArray() : [m.x, this.eyeAt + (this.bob ?? 0) + this.dip, m.z], l = this.lean.now
    p[0] += l.x; p[1] += l.y; p[2] += l.z
    let yaw = m.yaw, pitch = m.pitch; const A = this.body.act; if (s?.cross && A?.kind === 'stretch') { const k = A.k, d = point(s.room, s.look).sub(e).setY(0).normalize(); if (A.pose === 'fold') { p[0] += d.x * 0.26 * k; p[2] += d.z * 0.26 * k; p[1] -= 0.2 * k; pitch -= 0.5 * k } else if (A.pose === 'up') { p[1] += 0.03 * k; pitch += 0.55 * k } else if (A.pose === 'still') p[1] += 0.016 * k; else { yaw += (A.pose === 'left' ? 0.8 : -0.8) * k; pitch -= 0.3 * k } }
    if (s === SEATS.swing && this.rock && !this.calm) { const { a } = this.rock, d = SWING.y - s.eye[1]; p[2] += Math.sin(a) * d; p[1] += (1 - Math.cos(a)) * d; pitch += a * 0.3 }
    if (this.dozing && (s === SEATS.bed || s === SEATS.charpai)) { const k = this.dozing; p[1] -= (s === SEATS.bed ? 0.17 : 0.26) * k; pitch += (1.02 - pitch) * k; yaw += 0.14 * k } // head on the pillow
    if (this.chew > 0 && !this.calm) { // your head goes down to meet it, and then your jaw works, slower as the mouthful gets smaller
      const t = CHEW - this.chew, n = Math.max(0, 1 - t / 0.5), q = Math.sin(Math.min(1, t / 0.5) * Math.PI) * n
      pitch -= q * 0.075; p[1] -= q * 0.014; p[0] += Math.sin(yaw) * q * 0.03; p[2] += Math.cos(yaw) * q * 0.03
      p[1] += Math.sin(t * (12.5 - t * 1.3)) * 0.0032 * Math.min(1, t) * Math.min(1, this.chew); pitch += Math.sin(t * (12.5 - t * 1.3)) * 0.0022 * Math.min(1, t) * Math.min(1, this.chew)
    }
    if (A?.kind === 'sluice') pitch += 0.42 * Math.sin(Math.min(1, A.t / 3) * Math.PI)
    const c = Math.cos(pitch)
    if (this.perched || this.up > 0) p[1] = Math.min(p[1], this.#head(p)) // your head stays under the ceiling
    return { pos: p, tgt: [p[0] + Math.sin(yaw) * c, p[1] + Math.sin(pitch), p[2] + Math.cos(yaw) * c], fov: ((f) => f - (s?.watch ? (f - s.watch) * (this.zoom ?? 0) : 0))(this.lens ?? this.opt.fov + (this.portrait ? 12 : 0) + (this.wide ?? 0)), sx: 0, sy: 0, near: 0.05 }
  }
  #close(name) {
    if (name === 'doll') return this.doll.pose()
    const s = SHOTS[name], a = this.cam.aspect, text = s.panel
    if (s.eye) { const tall = this.portrait; return { pos: point(s.room, s.eye).toArray(), tgt: point(s.room, s.look).toArray(), fov: s.fov + (tall ? 18 : 0), sx: tall ? 0 : 0.17 * this.side, sy: tall ? 0.24 : 0, near: 0.05 } }
    const rw = text && !this.portrait ? s.rw ?? 0.56 : 1, rh = text && this.portrait ? 0.46 : 1
    let fov = s.fov ?? 26, v = Math.tan((fov * Math.PI) / 360), d = Math.max(s.r / (v * rh), s.r / (v * a * rw)) * 1.12
    const c = this.#spot(s, s.c), dir = (s.zone ? LV.zdir(s.zone, s.dir) : V(...s.dir)).normalize(), [x0, z0, x1, z1] = ROOMS[s.room].size
    // stay inside the walls: if there's no room to step back, use a wider lens
    let max = 30
    if (dir.x > 1e-3) max = Math.min(max, (x1 - 0.12 - c.x) / dir.x); if (dir.x < -1e-3) max = Math.min(max, (x0 + 0.12 - c.x) / dir.x)
    if (dir.z > 1e-3) max = Math.min(max, (z1 - 0.12 - c.z) / dir.z); if (dir.z < -1e-3) max = Math.min(max, (z0 + 0.12 - c.z) / dir.z)
    if (dir.y > 1e-3 && s.up) max = Math.min(max, (s.low ?? 1.75) / dir.y)
    if (s.reach) max = Math.min(max, s.reach) // no further back than this: something stands behind
    if (d > max) { v *= d / max; fov = (Math.atan(v) * 360) / Math.PI; d = max }
    return { pos: point(s.room, c.clone().addScaledVector(dir, d).toArray()).toArray(), tgt: point(s.room, c.toArray()).toArray(), fov, sx: ((1 - rw) / 2) * (s.left ? -1 : 1), sy: (1 - rh) / 2, near: 0.05 }
  }
  get eyeAt() { return this.eye + this.up + (this.rise ?? 0) + (this.foot ?? 0) }
  /** Standing in the pond, with the water round you. */
  get wading() { return Boolean(this.wet) && !this.seat }
  go(name) { if (this.shot === name) return; if (name) this.low = false; this.#cut(); this.shot = name; if (name) this.halt(); else this.emit() }
  /** Stops a walk that was under way; whatever it was going to do there isn't done. */
  halt() { this.path?.off?.(); this.path = null }
  /** Shows what is being changed, from a good place, with a panel to one side (1 right, -1 left). Nothing: back to where you were. */
  preview(name, side = 1) {
    if (name && !this.rooms[SHOTS[name].room]?.ready) name = null
    if (!name && this.was === undefined) return
    const to = name ?? this.was, from = this.eyeRoom; if (name) this.was = this.was === undefined ? this.shot ?? null : this.was; else this.was = undefined
    this.side = side; this.go(to); if ((SHOTS[to]?.room ?? this.place) !== from) this.blend = null // another room: there at once, not through the wall
  }
  /** How far you are into lying down: 0 on your feet, 1 with your head on the pillow. */
  get bedding() { return this.blend?.bed ? Math.min(1, this.blend.t) : 1 }
  /** Off to sleep: the blanket comes up, your head goes down, and you are looking at the ceiling. Or awake again. */
  async doze(on) {
    const S = this.seat, bed = S === SEATS.bed; if (!bed && S !== SEATS.charpai) return; const from = this.dozing ?? 0, to = on ? 1 : 0; this.doze1 = to
    if (on && bed) { const b = this.body, A = b.act ? null : (b.act = { kind: 'blanket', t: 0 }); setTimeout(() => { if (this.doze1 && this.isOn('covers')) this.toggle('covers') }, this.calm ? 0 : 600); await this.animate(this.calm ? 0.01 : 2.4, () => this.wake(), 'blanket'); if (A && b.act === A) b.act = null }
    if (this.doze1 === to && this.seat === S) await this.animate(this.calm ? 0.01 : 1.9, (k) => { if (this.doze1 === to) this.dozing = from + (to - from) * ease(k); this.wake() }, 'doze')
  }
  /** How far into the bath you are: 0 beside it, 1 lying in it, nothing at all elsewhere. */
  get dipping() { const b = this.blend; return b?.dip ? clamp(b.dip > 0 ? b.t : 1 - b.t, 0, 1) : this.seat === SEATS.tub ? 1 : null }
  /** Into the bath or out of it. Changed your mind halfway? It goes back from where it is. */
  #dip(way, a) { const was = this.blend?.dip ? this.dipping : way > 0 ? 0 : 1; this.blend = this.pose ? { a, t: way > 0 ? was : 1 - was, dip: way, sec: way > 0 ? 4.2 : 3.4 } : null; this.wake() }
  #cut() { this.blend = this.pose ? { a: structuredClone(this.pose), t: 0 } : null; this.wake() }
  setDim(v) { this.dimTo = v }
  wake() { this.lastMove = performance.now() }
  #camera(dt) {
    const g = this.shot ? this.#close(this.shot) : this.#first()
    let q = g
    if (this.blend?.dip) {
      const b = this.blend; b.t += dt / (this.calm ? 0.01 : b.sec); const k = this.dipping
      q = k === null ? g : { ...g, ...over(b.dip > 0 ? b.a : g, b.dip > 0 ? g : b.a, k) }
      this.wake(); if (b.t >= 1) this.blend = null
    } else if (this.blend?.climb) {
      const b = this.blend; b.t = Math.min(1, b.t + dt / b.sec); const k = ease(b.t)
      q = { ...g, ...over(b.climb > 0 ? b.a : g, b.climb > 0 ? g : b.a, b.climb > 0 ? k : 1 - k, CLIMB, 'living') }
      this.wake(); if (b.t >= 1) this.blend = null
    } else if (this.blend) {
      this.blend.t += dt / (this.calm ? 0.01 : this.blend.sec ?? 0.95)
      const k = Math.min(1, this.blend.t), e = ease(k), a = this.blend.a, m = (x, y) => x + (y - x) * e
      const pos = g.pos.map((v, i) => m(a.pos[i], v)); q = { pos, tgt: turned(a, g, e).map((v, i) => v + pos[i]), fov: m(a.fov, g.fov), sx: m(a.sx, g.sx), sy: m(a.sy, g.sy), near: m(a.near, g.near), far: m(a.far ?? 480, g.far ?? 480) }
      this.wake()
      if (k === 1) this.blend = null
    }
    this.pose = q
    const c = this.cam
    c.position.set(...q.pos); c.fov = q.fov; c.near = q.near; c.far = q.far ?? 480; c.lookAt(...q.tgt)
    if (q.sx || q.sy) c.setViewOffset(this.w, this.h, q.sx * this.w, q.sy * this.h, this.w, this.h); else c.clearViewOffset()
    c.updateProjectionMatrix(); c.updateMatrixWorld()
    this.eyeRoom = this.house.room(q.pos[0], q.pos[2]) ?? this.place
  }

  /** Is a point inside a wall, a ceiling or a piece of furniture? */
  #solid(x, y, z) {
    const m = this.me, f = this.house; if (y < (this.foot ?? 0) + 0.2) return true
    for (const [i, j] of [[0, 0], [0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]]) if (!f.room(x + i, z + j)) return true
    const room = f.room(x, z), door = room !== this.place && f.between([m.x, m.z], [x, z]); if (room !== this.place && (!door || this.doors[door.id].k < 0.7)) return true
    if (y > this.#head([x, y, z]) - 0.04) return true
    const s = this.hands.spaces[room], c = s?.ready ? s.at(...toLocal(room, x, z)) : null; if (c) for (let n = 0; n < c.length; n += 2) if (y > c[n] - 0.1 && y < c[n + 1] + 0.1) return true
    return false
  }
  /* -------------------------------------------------------------- walking */
  look(dx, dy) {
    const k = this.cam.fov / this.h * (Math.PI / 180) * (this.coarse ? 1.5 : 1.15) * (this.sensitivity ?? 1)
    if (this.turning && this.hands.held) { this.turning = 2; return this.hands.turn(-dx * k * 3, dy * k * 3) }
    { const A = this.body.act; if (A?.kind === 'stroke' && A.t > 0.8) { A.hand = clamp((this.lookedAt > performance.now() - 1200 ? A.hand : A.u0) - dx * 0.0035, 0, 0.98); this.lookedAt = performance.now(); A.end = Math.max(A.end, A.t + 3); return this.wake() } } // your hand, not your head
    const m = this.me, off = () => { const d = m.yaw - (this.body.yaw ?? m.yaw); return Math.atan2(Math.sin(d), Math.cos(d)) }, on = this.opt.body !== false
    let d = dx * k; if (this.seat && on) { const o = off(), far = this.seat === SEATS.bed || this.seat === SEATS.charpai ? 1.2 : 1.85; if (Math.abs(o + d) > far && Math.sign(d) === Math.sign(o)) d = Math.max(0, far - Math.abs(o)) * Math.sign(d) } // sitting, a neck goes only so far round; in bed less, or your head is in the pillow
    m.yaw += d
    // and only so far down: the lower edge of what you see comes to just behind your own feet, less when you look over a shoulder
    const low = on && (this.seat === SEATS.bed || this.seat === SEATS.charpai) ? 0.42 * (1 - clamp((Math.abs(off()) - 0.4) / 0.6, 0, 1)) : on ? clamp(1.75 - (this.cam.fov * Math.PI) / 360, 0.96, 1.3) * (1 - 0.6 * clamp((Math.abs(off()) - 1.1) / 0.9, 0, 1)) : 1.45
    m.pitch = clamp(m.pitch + dy * k, -low, 1.4)
    this.lookedAt = performance.now()
    this.wake()
  }
  /** A small hop. You land where you were going. */
  #underLoft() { if (this.place !== 'living') return false; const [x, z] = toLocal('living', this.me.x, this.me.z); return x > 4.6 && z > 2.98 }
  jump() {
    if (this.yard.skipping()) return this.yard.hop()
    if (this.onBed && this.up > 0) { this.again = performance.now(); return }
    if (this.shot || this.seat || this.aloft || this.up > 0 || this.vy) return
    if (this.low) { this.low = false; return this.wake() }
    const h = this.#underLoft() ? 0 : this.#ledge(); this.vy = Math.max(LEAP, h && Math.sqrt(2 * G9 * (h + 0.1))) // hands on it, and up
    this.hooks.sound?.('soft')
    this.wake()
  }
  crouch(v = !this.low) { if (this.shot || this.seat) return; this.low = v; this.wake(); this.emit() }
  /** To a point in the world, opening doors on the way. */
  walkTo(x, z, face, done) {
    if (this.seat) this.stand()
    if (this.aloft && this.#onLoft(x, z).off > 0.6) this.climb(-1) // somewhere downstairs: down the ladder first
    const pts = this.aloft ? [this.#onLoft(x, z).at] : this.house.path([this.me.x, this.me.z], [x, z])
    this.path = { pts, face, done, i: 0, t0: performance.now() }; this.low = false
    this.wake()
  }
  #face([x, y, z]) { const d = [x - this.me.x, y - this.eyeAt, z - this.me.z]; this.me.yaw = Math.atan2(d[0], d[2]); this.me.pitch = clamp(Math.atan2(d[1], Math.hypot(d[0], d[2])), -1.2, 0.6) }
  /** Walk up to a thing. Resolves true on arrival, false if you changed your mind. */
  approach(t) {
    if (t.now || t.calls || (this.inShower && ['shower', 'shower-door'].includes(t.id))) return Promise.resolve(true) // done from where you are, with what is in your hand
    const c = this.centre(t), [x, z] = this.stand0(t), m = this.me, here = this.place === this.room0(t)
    this.halt()
    // close enough to touch: act now, and turn to it only if it is out of view
    if (here && !this.seat && (this.prompt === t.id || Math.hypot(m.x - x, m.z - z) < 0.7 || Math.hypot(m.x - c[0], m.z - c[2]) < 1.15)) {
      this.touch(c)
      const off = turn(m.yaw, Math.atan2(c[0] - m.x, c[2] - m.z))
      if (Math.abs(off) > 0.5 && !t.scene) { const a = m.yaw; this.animate(0.35, (k) => { m.yaw = a + off * 0.8 * ease(k); this.wake() }, 'face') }
      return Promise.resolve(true)
    }
    return new Promise((ok) => { this.walkTo(x, z, c, () => ok(true)); if (this.path) this.path.off = () => ok(false) })
  }
  /** A small shift of weight toward what you reach for, and back. */
  touch([x, y, z], knock) { this.body.touch([x, y, z], knock); this.wake(); if (this.calm) return; const d = V(x - this.me.x, y - this.eyeAt, z - this.me.z); this.lean.to.copy(d.normalize().multiplyScalar(0.05)); this.lean.t = 0.16; this.wake() }
  room0(t) { return t.door ? this.place : t.room }
  stand0(t) {
    if (t.item) { const c = this.centre(t); return [c[0], c[2]] } // as near as the way there allows
    if (!t.door) return t.stand ? toWorld(t.room, ...t.stand) : [this.me.x, this.me.z]
    const d = DOORS[t.door], s = side(d, this.me.x, this.me.z) < 0 ? -1 : 1, q = this.doors[t.door], off = q.open && s === q.way ? 1.15 : 0.62
    return [d.mid[0] + d.n[0] * s * off, d.mid[1] + d.n[1] * s * off]
  }
  /** Go and stand in the middle of a room. */
  visit(id) {
    const [p, l] = PLACES[id], [x, z] = toWorld(id, ...p), f = point(id, l)
    return new Promise((ok) => { this.path?.off?.(); this.walkTo(x, z, f.toArray(), () => ok(true)); this.path.off = () => ok(false) })
  }
  #walk(dt) {
    this.#body(dt)
    if (this.shot || this.seat || this.blend?.dip) { this.vel = damp(this.vel, 0, 10, dt); this.vx = this.vz = 0; return }
    if (this.kneel) { // beside a pet: any step you take and you are up again
      const k = this.kneel, i = this.input; if (i.f || i.s || this.path || this.vy) this.pets.still(); else { this.me.x = damp(this.me.x, k.x, 6, dt); this.me.z = damp(this.me.z, k.z, 6, dt); this.vel = damp(this.vel, 0, 10, dt); this.vx = this.vz = 0; return }
    }
    const m = this.me, i = this.input, f = this.house
    if ((i.f || i.s) && this.path && !this.path.led) { this.path.off?.(); this.path = null }
    if (i.t) { m.yaw -= i.t * 1.9 * dt; this.wake() }
    let vx = 0, vz = 0
    if ((i.f || i.s) && !this.path) {
      const n = Math.max(1, Math.hypot(i.f, i.s)), sp = (this.low ? CREEP : i.run ? RUN : WALK) * (this.swimming ? 0.25 + 0.62 * this.pull : this.wet ? 0.5 : 1), s = Math.sin(m.yaw), c = Math.cos(m.yaw)
      vx = ((s * i.f - c * i.s) / n) * sp; vz = ((c * i.f + s * i.s) / n) * sp
    } else if (this.path) {
      const p = this.path, q = p.pts[p.i]
      if (!q) { // arrived: turn to what we came for
        this.path = null
        if (p.face && !(this.lookedAt > p.t0)) {
          const a = { y: m.yaw, p: m.pitch }
          this.#face(p.face)
          const b = { y: a.y + turn(a.y, m.yaw), p: m.pitch }
          Object.assign(m, { yaw: a.y, pitch: a.p })
          this.animate(0.4, (k) => { const e = ease(k); m.yaw = a.y + (b.y - a.y) * e; m.pitch = a.p + (b.p - a.p) * e }, 'face').then(() => p.done?.())
        } else p.done?.()
        return
      }
      const dx = q[0] - m.x, dz = q[1] - m.z, d = Math.hypot(dx, dz)
      if (p.i < p.pts.length - 1 || d > 0.5) { const hit = bump(this, m.x + (dx / d) * 0.3, m.z + (dz / d) * 0.3); if (hit.length && !this.shutting) this.shutting = shut(this, hit).finally(() => (this.shutting = null)) } // on your way somewhere you push shut what stands in it
      let sp = this.calm ? 3.4 : 1.95
      if (d < 0.07) { p.i++; return this.#walk(0) }
      // a shut door ahead: stop short of it, out of the way of its swing, and open it
      const def = f.between([m.x, m.z], q), door = def && this.doors[def.id]
      if (door && door.k < 0.8) {
        const from = side(def, m.x, m.z)
        if (!door.open && Math.abs(from) < 1.5) this.setDoor(def.id, true, true)
        const room = from * door.way < 0 ? 0.6 : (def.hinge ? def.w : def.w / 2) + 0.36
        if (Math.abs(from) < room) sp = 0
      }
      const st = Math.min(d / Math.max(dt, 1e-3), sp)
      vx = (dx / d) * st; vz = (dz / d) * st
      // your eyes lead, unless you are looking about yourself
      if (!(performance.now() - (this.lookedAt ?? -1e4) < 1500)) { m.yaw += turn(m.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-4.2 * dt)); m.pitch = damp(m.pitch, -0.06, 3, dt) }
    }
    this.vx = damp(this.vx ?? 0, vx, this.path ? 7 : 9, dt); this.vz = damp(this.vz ?? 0, vz, this.path ? 7 : 9, dt)
    const was = [m.x, m.z]
    if (this.path) {
      m.x += vx * dt * Math.min(1, Math.hypot(this.vx, this.vz) / Math.max(0.2, Math.hypot(vx, vz)))
      m.z += vz * dt * Math.min(1, Math.hypot(this.vx, this.vz) / Math.max(0.2, Math.hypot(vx, vz)))
    } else f.move(m, this.vx * dt, this.vz * dt, this.aloft ? (x, z) => this.#onLoft(x, z).off < 1e-3 : this.up > 0 || this.onBed || this.perched ? (x, z) => this.#over(x, z) || (this.place === 'living' && this.#mattress(x, z)) : (x, z) => f.free(x, z) && !bump(this, x, z).length)
    const real = dt ? Math.hypot(m.x - was[0], m.z - was[1]) / dt : 0
    this.vel = damp(this.vel, real, 10, dt)
    if (this.vel > 0.05 || this.path) this.wake()
    const b4 = this.stride
    if (!this.up) this.stride += real * dt * (this.low ? 1.1 : real > 2.2 ? 0.72 : 1) // longer steps when you run
    const step = Math.floor(this.stride / 0.68) !== Math.floor(b4 / 0.68)
    this.#swim(dt, real); this.#brush(real, step && !this.swimming)
    if (step && !this.wet) { // wet soles come indoors with you, and a few steps dry them
      const on = this.surface(), out = ROOMS[this.place].out
      this.soles = out ? Math.max(this.soles, wx.uWet.value) : Math.max(0, this.soles * (on === 'rug' ? 0.55 : 0.84) - 0.02)
      this.hooks.sound?.('step', { on, wet: out ? wx.uWet.value * (on === 'grass' ? 1 : 0.7) : this.soles, gain: this.low ? 0.4 : real > 2.2 ? 1.35 : 1 })
    }
    if (!this.swimming) this.bob = this.calm ? 0 : this.opt.bob * Math.sin((this.stride / 0.68) * Math.PI * 2) * (0.011 + 0.006 * clamp((this.vel - WALK) / (RUN - WALK), 0, 1)) * Math.min(1, this.vel) * (this.up ? 0 : 1)
    const room = f.room(m.x, m.z)
    if (room && room !== this.place) this.#crossed(room)
  }
  /** What you walk through gives way: grass and leaves lean aside and rustle, water runs off in rings. */
  #brush(speed, step) {
    if (this.place !== 'garden') { foot[0].w = foot[1].w = 0; return }
    const [x, z] = toLocal(this.place, this.me.x, this.me.z), dt = this.dt ?? 0.016, on = this.up > 0.12 || this.wet ? 0 : 1, a = foot[0], b = foot[1]
    if (Math.hypot(b.x - x, b.y - z) > 3) b.set(x, z, b.z, 0)
    a.set(x, z, a.z, damp(a.w, on, 8, dt)); b.set(damp(b.x, x, 1.7, dt), damp(b.y, z, 1.7, dt), b.z, damp(b.w, on * 0.8, 3, dt))
    if (this.wet) {
      if (step || (speed > 0.15 && Math.random() < dt * 2.5)) ripple(this.me.x, this.me.z, step ? 0.8 : 0.35)
      if (step) this.hooks.sound?.('wade')
    } else if (step && speed > 0.4 && G.thick(x, z)) this.hooks.sound?.('rustle')
  }
  /** Out of your depth: arms out, round and in again. You go forward as they pull and glide while they reach. */
  #swim(dt, real) {
    const deep = this.wet && (this.foot ?? 0) < -0.9; if (deep !== Boolean(this.swimming)) { this.swimming = deep; this.stroke = 0; if (deep) this.hooks.did?.('swam') }
    if (!deep) return; const go = real > 0.08 || this.input.f || this.input.s, was = this.stroke; this.wake()
    this.stroke = (this.stroke + dt / (go ? 1.7 : 2.6)) % 1; this.afloat = damp(this.afloat ?? 0, go ? 1 : 0, 4, dt); const q = this.stroke; this.pull = Math.max(0, Math.sin((q - 0.28) * 4.2)) * (q > 0.28 ? 1 : 0)
    if (!this.calm) this.bob = Math.sin(q * Math.PI * 2 - 1.2) * (go ? 0.03 : 0.012)
    if (go && was < 0.34 && q >= 0.34) { this.hooks.sound?.('wade'); const [s, c] = [Math.sin(this.me.yaw), Math.cos(this.me.yaw)]; for (const k of [-1, 1]) ripple(this.me.x + s * 0.4 + c * k * 0.4, this.me.z + c * 0.4 - s * k * 0.4, 0.8) }
  }
  /** Into the water, or out of it. */
  #plunge(fall) {
    const [x, z] = toLocal('garden', this.me.x, this.me.z), hard = fall > 1.4
    this.hooks.sound?.(hard ? 'splash' : 'wade'); ripple(this.me.x, this.me.z, hard ? 2.4 : 1.1); this.soles = 1; this.laundry.soil(0, true)
    if (this.wet && hard) {
      this.spill.userData.burst([x, G.POND.top, z], 70, '#bfe0dc', 2.1)
      for (let i = 0; i < 3; i++) ripple(this.me.x + (Math.random() - 0.5) * 0.7, this.me.z + (Math.random() - 0.5) * 0.7, 1)
    }
    if (this.wet) this.hooks.did?.('pond'); this.emit()
  }
  /** Standing, crouching, and the moment off the ground. */
  #body(dt) {
    // a jump that carries you over the bed lands on it; walk off the edge and you drop back to the floor
    const over = this.place === 'living' && !this.seat && !this.path && this.#mattress(this.me.x, this.me.z, 0)
    if (over && !this.onBed && (this.up > 0 || this.vy)) { this.onBed = true; const s = S.MATTRESS.y - (this.foot ?? 0) - this.up; if (s > 0) this.dip -= s } // what your knees make up
    if (this.onBed && !over) { this.onBed = false; if (!this.path && !this.seat) { this.up = Math.max(this.up, 0.001) } }
    // the ground may drop away under a jump, and then you go on falling
    const g = this.ground0(this.me.x, this.me.z), was = this.foot ?? g
    if (!this.seat && !this.shot) {
      if (this.perched && was - g > 0.16 && !this.up && !this.path) this.up = 0.0001 // off the edge
      this.perched = !this.aloft && !this.path && !this.onBed && g > this.#ground(this.me.x, this.me.z) + 0.12
      if (this.up > 0 || this.vy) { this.up = Math.max(0.0001, this.up + was - g); this.foot = g } else this.foot = Math.abs(was - g) < 0.002 ? g : (this.wake(), damp(was, g, was > g ? 7 : 6, dt))
    }
    // it freezes once you are out of the water, never round your legs
    G.ICE.on = this.sky.snow > 0.5 && !this.wet && this.seat !== SEATS.pond
    const ice = G.ICE.on ? clamp((this.sky.snow - 0.5) * 4, 0, 1) : 0
    if (ice !== wx.uIce.value) { wx.uIce.value = ice; this.dirty.add('garden'); this.wake() }
    const wet = this.place === 'garden' && !this.seat && G.wetAt(...toLocal('garden', this.me.x, this.me.z)) && this.foot + this.up < -0.25
    if (wet !== Boolean(this.wet)) { this.wet = wet; this.#plunge(wet ? -Math.min(0, this.vy ?? 0) : 0); if (wet && this.vy) this.vy *= 0.4 }
    // with your eyes under, everything far off goes blue green
    const under = wet && this.eyeAt < G.POND.top, yard = this.rooms.garden
    if (under !== Boolean(this.under)) { this.under = under; if (under) { const q = this.cur.out, day = Math.max(0.3, (q.fog[0] + q.fog[1] + q.fog[2]) / 3) /* never black: at night it is a deep teal */; yard.scene.fog.color.setRGB(0.12, 0.5, 0.5).multiplyScalar(day); yard.scene.fog.density = 0.45; yard.scene.environmentIntensity = q.env * 2.5 } else this.#env(yard) /* and the walls of the pool are filled with light, or they are black */; this.wake() }
    const to = this.kneel && !this.shot && !this.seat ? this.kneel.eye : this.low && !this.shot && !this.seat ? LOW : this.aloft && !this.seat ? LOFT.eye : EYE
    if (Math.abs(this.eye - to) > 0.0005) { this.eye = this.calm ? to : damp(this.eye, to, 8, dt); this.wake() } else this.eye = to
    if (this.vy || this.up > 0) {
      this.vy -= G9 * dt; this.up += (this.vy + G9 * dt / 2) * dt; this.wake() // the speed half way through the step, so a jump is as high on a slow computer
      if (this.up <= 0 && this.onBed) { // springs: they give, and throw you back up; press again as you land and you go higher
        const v = -this.vy, hop = this.again && performance.now() - this.again < 420
        this.again = 0
        this.hooks.sound?.('springs', { gain: clamp(v / 3, 0.25, 1) })
        if (!this.calm) this.dipV = -v * 0.42
        this.sag = clamp(v / 3, 0, 1)
        this.up = 0
        this.vy = hop ? Math.min(4.3, Math.max(LEAP, v * 1.12)) : v > 1.1 ? v * 0.42 : 0
        if (this.vy > 3.4) this.hooks.did?.('bounce'); if (this.vy) this.up = 0.0001
      } else if (this.up <= 0) { if (!this.wet) this.hooks.sound?.('land', { on: this.surface() }); if (!this.calm) this.dipV = this.vy * 0.32; this.up = this.vy = 0 }
    }
    if (!this.aloft && !this.seat && this.#underLoft()) { const over = this.foot + this.up + this.eye - (LOFT.top - 0.23); if (over > 0 && this.up > 0) { this.up = Math.max(0.0001, this.up - over); this.vy = Math.min(this.vy, 0) } } // the boards of the loft stop your head
    if (this.sag > 0.002) { // the bedding sinks under you and comes back, and what lies on it hops
      this.sag = damp(this.sag, 0, 5.5, dt); const p = this.parts.covers.g; p.position.y = -0.035 * this.sag * (this.sag > 0.004 ? 1 : 0); this.wake()
    }
    if (this.dip || this.dipV) { // knees: they give, and come back
      this.dipV = (this.dipV ?? 0) + (-this.dip * 190 - (this.dipV ?? 0) * 22) * dt; this.dip += this.dipV * dt; this.wake()
      if (Math.abs(this.dip) < 0.0004 && Math.abs(this.dipV) < 0.004) this.dip = this.dipV = 0
    }
  }
  #crossed(room) {
    const from = this.place
    this.place = room; this.prompt = null
    if (from === 'garden' && room === 'hall' && this.soles > 0.45) setTimeout(() => { if (this.place === 'hall') muddy(this) }, 700)
    // water is never left running behind you
    for (const id of Object.keys(this.parts)) if (this.parts[id].loop && this.parts[id].loop !== 'fan' && this.parts[id].room === from && this.on_[id]) this.toggle(id, false)
    // a door you opened in passing to the bathroom, or the street, is shut again once you are clear of it
    for (const d of Object.values(this.doors)) if (d.auto && (d.id === 'bath' || d.id === 'back') && (d.def.a === from || d.def.b === from)) {
      d.auto = false
      const t = setInterval(() => {
        if (this.gone || !d.open) return clearInterval(t)
        const at = side(d.def, this.me.x, this.me.z) * d.way // above 0: on the side it swings to
        if (at > d.def.w + 0.35 || at < -0.5) {
          clearInterval(t)
          this.setDoor(d.id, false)
        }
      }, 200)
    }
    this.emit()
  }
  surface() {
    const [x, z] = toLocal(this.place, this.me.x, this.me.z), q = this.place
    if (q === 'garden') return z < PORCH.z1 && x > PORCH.x0 && x < PORCH.x1 ? 'wood' : 'grass'
    if (this.onBed) return 'rug'
    if (this.sets.onRug(q, x, z)) return 'rug'
    if (q === 'hall' && x > 0.6 && x < 1.7 && z > 1.9 && z < 4.1) return 'rug'
    return ROOMS[q].floor
  }
  sit(id) {
    const s = SEATS[id]
    if (!s) return
    this.low = false
    if (id === 'bed' && !this.aloft) this.climb(1)
    else if (id !== 'bed') this.aloft = false
    if (id === 'tub') this.#dip(1, this.#first()); else this.#cut()
    this.seat = s
    this.path = null
    const e = point(s.room, s.eye), l = point(s.room, s.look), d = l.sub(e)
    this.me.yaw = Math.atan2(d.x, d.z)
    this.me.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z))
    if (id === 'toilet') this.toggle('lid', true)
    if (id === 'tub') this.#undress(true)
    if (s.pull) this.toggle(s.pull, true)
    if (id === 'bed') this.#tuckIn(1)
    if (s.chair) { this.toggle(s.chair, false); this.setServed(this.want.served) }
    this.emit()
  }
  /** The ladder, up (way 1) or down (-1): your eyes go along it instead of through the loft floor. */
  #climb(way, a) { if (a && !this.calm) this.blend = { a, t: 0, climb: way, sec: 2.2 } }
  /** The blanket settles over you, or falls flat again. */
  #tuckIn(to) { const p = this.parts.covers, g = p?.g.userData; if (!g) return; const from = g.under; this.animate(0.6, (k) => { g.under = from + (to - from) * ease(k); p.set(p.k); this.wake() }, 'under') }
  stand() {
    if (!this.seat) return
    if (this.seat === SEATS.tub) { // out over the side you came in by, and on to the mat
      const a = this.#first(), p = point('bath', [1.75, 0, 1.3]), l = point('bath', [1, 0, 0.75]); this.#dip(-1, a); this.seat = null
      if (this.house.free(p.x, p.z)) Object.assign(this.me, { x: p.x, z: p.z }); Object.assign(this.me, { yaw: Math.atan2(l.x - p.x, l.z - p.z), pitch: -0.12 }); return this.emit()
    }
    this.#cut()
    if (this.seat === SEATS.bed) this.#tuckIn(0)
    this.dozing = 0; this.doze1 = 0
    const at = this.meal && this.seat.chair; if (this.seat.pull) this.toggle(this.seat.pull, false)
    this.seat = null
    if (at) { this.hands.leave = this.mealHome.toArray(); this.setServed(this.want.served); this.keep() }
    this.emit()
  }

  /* -------------------------------------------------------------- doors */
  async setDoor(id, open, auto = false) {
    const d = this.doors[id]
    if (d.open === open) return
    d.open = open; if (auto) d.auto = true
    if (open && d.k < 0.02) d.way = side(d.def, this.me.x, this.me.z) < 0 ? 1 : -1 // away from you, whichever side you are on
    if (open) {
      const wait = [d.def.a, d.def.b].map((r) => this.rooms[r]?.ready ? null : (this.#built(r)))
      const slow = wait.some(Boolean) && setTimeout(() => this.hooks.say?.('Almost ready in there'), 5000); await Promise.all(wait); clearTimeout(slow) // rooms are ready long before you get there; if not, it opens by itself as soon as they are
      if (!d.open) return
    }
    // step out of the doorway before shutting it
    if (!open && d.blocked(this.me.x, this.me.z)) {
      const s = Math.sign(side(d.def, this.me.x, this.me.z)) || 1, off = 0.62
      await new Promise((ok) => { this.walkTo(d.def.mid[0] + d.def.n[0] * s * off, d.def.mid[1] + d.def.n[1] * s * off, null, ok); if (this.path) this.path.off = ok })
    }
    const from = d.k, to = open ? 1 : 0, at = d.box.getCenter(V())
    this.emit()
    if (open) this.#say3('handle', at)
    const creak = setTimeout(() => this.#say3(open ? 'hinge' : 'hinge-back', at), open ? 170 : 40)
    await this.animate(open ? 1.25 : 0.95, (k) => {
      const press = open ? 0.12 : 0, q = clamp((k - press) / (1 - press), 0, 1), e = open ? 1 - Math.pow(1 - q, 3) : q * q * (3 - 2 * q)
      d.pose(from + (to - from) * clamp(e, 0, 1), open ? Math.sin(Math.min(1, k / 0.34) * Math.PI) : Math.sin(clamp((k - 0.8) / 0.2, 0, 1) * Math.PI) * 0.4)
      this.dirty.add(d.def.a); this.dirty.add(d.def.b) // its shadow swings with it: redrawn only at the end, the light jumped as the door stopped
      const p = d.shove(this.me.x, this.me.z, open)
      if (p && !this.shot && !this.seat) { if (this.house.free(...p)) { this.me.x += (p[0] - this.me.x) * 0.45; this.me.z += (p[1] - this.me.z) * 0.45 } }
    }, 'door-' + id)
    clearTimeout(creak)
    if (!open) this.#say3('latch', at)
    this.dirty.add(d.def.a); this.dirty.add(d.def.b); this.wake()
    this.emit(); this.#keep()
  }
  #built(id) { return new Promise((ok) => { const t = setInterval(() => { if (this.rooms[id]?.ready || this.gone) { clearInterval(t); ok() } }, 60) }) }
  /** Back out in the garden, with the door shut. */
  outside() {
    const d = this.doors.back; d.open = false; d.pose(0); this.hands.drop(); this.low = this.aloft = false; this.up = this.vy = this.dip = 0
    Object.assign(this.me, GATE)
    this.place = 'garden'
    this.foot = 0
    this.path = null
    this.seat = null
    this.blend = null
    this.pose = null
    this.vx = this.vz = this.vel = 0
    this.loops.clear(); this.prompt = null; this.dirty.add('garden'); this.dirty.add('hall'); this.wake(); this.emit()
  }

  /* -------------------------------------------------------------- everything that moves or switches */
  isOn(id) { return LAMPS.includes(id) || id.startsWith('decor-') ? this.lit(id) : Boolean(this.on_[id]) }
  busyWith(id) { return this.busyIds.has(id) }
  #say3(name, at, o = {}) { this.hooks.sound?.(name, { ...o, ...this.hear(at) }) }
  /** How something at a point in the house sounds from here: where, how loud, how muffled. */
  hear(at, room = this.house.room(at.x, at.z)) {
    const m = this.me, dx = at.x - m.x, dz = at.z - m.z, d = Math.hypot(dx, dz)
    const pan = clamp(-Math.sin(turn(m.yaw, Math.atan2(dx, dz))) * Math.min(1, d) * 0.8, -1, 1)
    if (!room || room === this.place) return { pan, gain: 1 / (1 + d * 0.22), muffle: 0 }
    let open = 0, near = false
    for (const q of Object.values(this.doors)) if ((q.def.a === room && q.def.b === this.place) || (q.def.b === room && q.def.a === this.place)) { near = true; open = Math.max(open, q.k) }
    return { pan, gain: (near ? 0.3 + 0.55 * open : 0.12) / (1 + d * 0.22), muffle: near ? 1 - open * 0.8 : 1 }
  }
  #loop3(id, name) {
    const p = this.parts[id]
    if (name) { const t = THINGS.find((q) => q.id === id), c = t ? this.centre(t) : [0, 1, 0]; this.loops.set(id, { name, at: V(...c), room: p.room }) } else this.loops.delete(id)
  }
  /** Weather, fire and anything left running, as heard from here. */
  #listen(dt) {
    if ((this.earT = (this.earT ?? 0) + dt) < 0.16) return
    this.earT = 0
    if (this.mode === 'dark') return this.hooks.air?.({})
    const c = this.cur, q = this.place, out = {}, near = { garden: [1, 0], living: [0.42, 0.42], kitchen: [0.4, 0.46], bath: [0.26, 0.6], hall: [0.12, 0.8] }[q]
    let open = 0; for (const d of Object.values(this.doors)) if (d.def.glass && (d.def.a === q || d.def.b === q)) open = Math.max(open, d.k)
    const gain = near[0] + (1 - near[0]) * open * 0.7, muffle = near[1] * (1 - open * 0.8)
    out.rain = { name: 'rain', gain: c.rain * gain, muffle }; const blow = Math.min(1.3, this.sky.wind / 0.6)
    out.wind = { name: 'wind', gain: (1 - c.rain * 0.35) * gain * blow * (q === 'garden' ? 0.8 : 0.3), muffle }
    { const [px, pz] = G.GARDEN.pond, h = this.hear((this.fallAt ??= point('garden', V(px + 2, 0.2, pz))), 'garden'); out.fall = { name: 'falls', ...h, gain: G.ICE.on ? 0 : h.gain * h.gain * 0.55 } } // a trickle that grows as you come up to it
    // after the rain it goes on dripping for a while
    out.drips = { name: 'drips', gain: Math.max(0, this.sky.wet - 0.25) * (1 - c.rain) * gain, muffle }
    if (this.fireK) {
      const h = this.hear((this.hearthAt ??= V(...LV.zoned('fire', [S.HEARTH.cx, 0.4, 0.3]).toArray())), 'living')
      out.fire = { name: 'fire', ...h, gain: h.gain * this.fireK * (1 + this.boost * 0.4) }
    }
    if (this.telly?.k > 0.3) { const v = this.telly.now, h = this.hear((this.tvEar ??= point('living', [TV.x, TV.y, TV.z])), 'living'); out.tv = { name: v.sound, ...h, gain: h.gain * v.gain * 0.75 } }
    for (const [id, l] of this.loops) { const h = this.hear(l.at, l.room); out[id] = { name: l.name, ...h, gain: h.gain * 0.8 } }
    this.hooks.air?.(out)
  }
  /** Shuts whatever stands open between your hands and there. but: the one it is in. */
  async clearWay(to, but) { const hit = inWay(this, shoulders(this).map((s) => [s, to]), but); if (hit.length) await shut(this, hit) }
  /** Move a part to its other place, or to the one asked for. */
  async toggle(id, want) {
    const p = this.parts[id]; if (!p) return
    const some = id === 'curtains' ? this.on_['at:curtains'] : undefined; if (some !== undefined && want == null) delete this.on_['at:curtains'] // the key itself goes all the way
    const at = (() => { const t = THINGS.find((q) => q.id === id); return t ? V(...this.centre(t)) : p.g.getWorldPosition(V()) })()
    if (p.once) {
      if (this.busyWith(id)) return
      this.busyIds.add(id)
      this.#say3(p.on, at)
      await this.animate(p.sec, (k) => { p.set(k); this.#moved(p) }, id)
      p.set(0)
      this.busyIds.delete(id)
      return
    }
    const on = want ?? !this.isOn(id)
    if (id === 'shattaf-spray' && on && !this.isOn('shattaf')) return // it only runs in your hand
    if (some === undefined && want != null && this.isOn(id) === on && Math.abs(p.k - (on ? 1 : 0)) < 0.01) return
    if (on) { const hit = clash(this, id); if (hit.length) await shut(this, hit) } // two doors never pass through each other
    this.on_[id] = on; if (id === 'fridge' && !on) for (const k of ['crisper-1', 'crisper-2']) this.toggle(k, false) // nothing sticks out through a closing door
    this.#say3(on ? p.on : p.off, at)
    if (p.loop) this.#loop3(id, on ? p.loop : null)
    if (p.limit) { clearTimeout(this.timers[id]); if (on) this.timers[id] = setTimeout(() => this.on_[id] && this.toggle(id, false), p.limit * 1000) }
    if (id === 'shattaf' && !on) this.toggle('shattaf-spray', false)
    if ((id === 'shattaf' || id === 'shattaf-spray') && on) this.toggle('lid', true)
    if (LAMPS.includes(id) || id.startsWith('decor-')) { this.#apply(); setTimeout(() => { this.todo.add(p.room); this.wake() }, 60) }
    this.emit()
    const from = p.k, to = (want != null ? some : undefined) ?? (on ? 1 : 0)
    await this.animate(p.sec * Math.max(0.35, Math.abs(to - from)), (k) => { const e = p.sec < 0.3 ? k : ease(k); p.k = from + (to - from) * e; p.set(p.k); this.#moved(p) }, id)
    if (p.live !== false) this.dirty.add(p.room)
    if (id === 'fire') this.todo.add('living')
    const lit = { curtains: 'living', 'curtains-desk': 'living', 'pen-gate': 'living', blind: 'kitchen' }[id]; if (lit) { this.#apply(); this.dirty.add(lit); this.todo.add(lit) }
    if (id === 'tv' && on) this.hooks.did?.('view', this.telly.now.id)
    this.emit(); if (KEEP.includes(id) || id.startsWith('decor-')) this.#keep()
  }
  #moved(p) { this.wake(); if (p.live !== false) this.dirty.add(p.room) } // its shadow moves with it: an old one left behind shows as dark flickering on a swinging door
  keep() { this.#keep() }
  #keep() {
    this.hooks.save?.({ loose: this.hands.save(), eaten: this.hands.eaten, grime: this.hands.grime, food: this.hands.food, clothes: this.laundry.save(), plan: 17, grub: this.grub.save(), bin: this.bin.save(), jug: this.jug.save(), knit: this.knit.save(), pets: this.pets.save(), birds: this.birds.save(), on: Object.fromEntries([...KEEP, ...Object.keys(this.on_).filter((k) => /^(out|at|tone):|^decor-/.test(k))].filter((k) => k in this.on_).map((k) => [k, this.on_[k]])), view: this.telly?.now.id, doors: Object.fromEntries(Object.values(this.doors).filter((d) => d.open && !d.def.glass && d.id !== 'bath').map((d) => [d.id, true])), air: this.sky.save() })
  }
  /** Put the house back the way it was left. */
  restore(s) {
    if (!s) return
    if (!(s.plan >= 12)) { // the bathroom grew twice, and the wardrobe moved into it: what stood in or on what is no longer there goes back to where it lives
      const lost = ([room, x, y, z]) => (room === 'bath' && (x > 2.5 || z > 2.4 || (x < 0.35 && y > 1.1))) || (!(s.plan >= 10) && room === 'living' && x < 0.3 && y > 0.05 && z > 3.65 && z < 4.7), c = s.clothes
      s = { ...s, loose: Object.fromEntries(Object.entries(s.loose ?? {}).filter(([, a]) => !(Array.isArray(a) && lost(a)))), clothes: c && { ...c, loose: (Array.isArray(c.loose) ? c.loose : []).filter((l) => !(Array.isArray(l?.[2]) && lost([l[1], ...l[2]]))) } }
    }
    if (!(s.plan >= 13)) { // the kitchen and the hall are wider, and everything in the cupboards has a place of its own
      const there = (a) => { const p = wider(a[0], a.slice(1, 4)); return p && [a[0], ...p, ...a.slice(4)] }, some = Object.entries(s.loose ?? {}).map(([id, a]) => [id, Array.isArray(a) ? there(a) : a]).filter(([, a]) => a)
      s = { ...s, loose: Object.fromEntries(some) }
    }
    if (!(s.plan >= 14)) { // the window by the kettle is gone, and the dish rack is another: what stood on that sill or in the old slots goes home
      const lost = ([room, x, y, z]) => room === 'kitchen' && ((x > 4 && y > 0.7 && z < 0.14) || (Math.abs(x - 2.1) < 0.3 && y > 0.88 && y < 1.3 && z < 0.55))
      s = { ...s, loose: Object.fromEntries(Object.entries(s.loose ?? {}).filter(([, a]) => !(Array.isArray(a) && lost(a)))) }
    }
    if (!(s.plan >= 17)) { // the hall was cleared: what stood on its table or in the cupboard's old corner goes home
      const lost = ([room, x, y, z]) => room === 'hall' && ((x > 2.1 && y > 0.5 && z > 0.9 && z < 2.05) || (x < 0.5 && z < 1.05))
      s = { ...s, loose: Object.fromEntries(Object.entries(s.loose ?? {}).filter(([id, a]) => id !== 'keys' && id !== 'vase' && !(Array.isArray(a) && lost(a)))) }
    }
    const before = s.plan
    if (s.plan < 7) { s = { ...s, loose: Object.fromEntries(Object.entries(s.loose ?? {}).filter(([, a]) => !(Array.isArray(a) && a[0] === 'kitchen' && a[1] < 0.68 && a[2] < 1.8 && a[3] > 2.05 && a[3] < 3.02))) }; if (s.plan === 6) s.plan = 7 } // the fridge has new shelves
    if (s.plan === 7) s = { ...s, plan: 8, loose: Object.fromEntries(Object.entries(s.loose ?? {}).map(([id, a]) => [id, Array.isArray(a) ? [a[0], ...flush(a[0], a.slice(1, 4)), ...a.slice(4)] : a])) }
    { const i = VIEWS.findIndex((v) => v.id === s.view); if (i >= 0) { this.want.view = i; if (this.telly) this.telly.view = i } }
    this.soapful = s.on?.['at:soap'] ?? 1; this.tub?.pump(this.soapful); Object.assign(this.on_, s.on ?? {}, { 'shower-heat': false, 'bath-heat': false, 'basin-heat': false }); /* water starts cold, whatever was saved */ this.sky.restore(s.air); const loose = s.plan >= 8 ? s.loose : Object.fromEntries(Object.entries(s.loose ?? {}).filter(([id, a]) => s.plan === 5 || id !== 'cushion-3' || !Array.isArray(a) || a[0] !== 'living' || a[3] > 0.6).map(([id, a]) => [id, Array.isArray(a) ? [a[0], ...inward(a[0], s.plan === 5 ? a.slice(1, 4) : outward(a[0], s.plan === 4 ? a.slice(1, 4) : swapped(a[0], s.plan === 3 ? a.slice(1, 4) : moved(a[0], s.plan === 2 ? a.slice(1, 4) : grown(a[0], a.slice(1, 4)))))), ...a.slice(4)] : a])); const sat = s.plan >= 9 ? loose : Object.fromEntries(Object.entries(loose ?? {}).map(([id, a]) => [id, Array.isArray(a) ? [a[0], ...seated(a[0], a.slice(1, 4)), ...a.slice(4)] : a])), home = before >= 16 ? { loose: sat, clothes: s.clothes, grub: s.grub } : movedIn({ loose: sat, clothes: s.clothes, grub: s.grub }, before) // the living room was turned about
    this.hands.restore(home.loose, s.eaten, s.grime, s.food); this.laundry.restore(home.clothes); this.grub.restore(home.grub); this.bin.restore(s.bin); this.jug.restore(s.jug); this.knit.restore(s.knit); this.pets.restore(s.pets); this.birds.restore(s.birds)
    for (const [id, p] of Object.entries(this.parts)) if (KEEP.includes(id) && id in (s.on ?? {})) { p.k = s.on[id] ? 1 : 0; p.set(p.k) }
    if (this.parts.curtains && this.on_['at:curtains'] !== undefined) this.parts.curtains.set((this.parts.curtains.k = this.on_['at:curtains'])); this.#apply()
    for (const k in this.on_) if (k.startsWith('out:') && this.on_[k]) this.flames0(k.slice(4))
    for (const id of Object.keys(s.doors ?? {})) if (this.doors[id] && !this.doors[id].open) this.#built(this.doors[id].def.b).then(() => {
      const d = this.doors[id]
      if (!d.open && !this.gone) { d.open = true; d.pose(1); this.dirty.add(d.def.a); this.dirty.add(d.def.b); this.emit() }
    })
    this.#apply(); for (const o of Object.values(this.rooms)) if (o.ready) this.todo.add(o.id)
  }
  // things that take several steps
  async run(id, arg) {
    if (this.busyWith(id)) return
    this.busyIds.add(id); this.emit()
    try { const t = THINGS.find((q) => q.id === id && q.box); if (t) await this.clearWay(V(...this.centre(t)), t.part); await this[`run_${id}`](arg) } finally { this.busyIds.delete(id); this.dirty.add(this.place); this.emit() }
  }
  wait(sec) { return this.animate(sec, () => {}) }
  run_clock() {
    const d = clock.now(), h = d.getHours(), m = d.getMinutes(), n = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], r = Math.round(m / 5) * 5, w = { 0: '', 5: 'five past ', 10: 'ten past ', 15: 'a quarter past ', 20: 'twenty past ', 25: 'twenty-five past ', 30: 'half past ', 35: 'twenty-five to ', 40: 'twenty to ', 45: 'a quarter to ', 50: 'ten to ', 55: 'five to ', 60: '' }[r]
    this.hooks.say?.(`About ${w}${n[(h + (r > 30 ? 1 : 0)) % 12]}. There’s no hurry.`)
  }
  async run_log() {
    const o = this.rooms.living, K = new Kit(o.M); S.log(K, [0, 0, 0], [0, 0, Math.PI / 2], 0.34, 0.04); const g = K.build(); o.zone.fire.add(g)
    const a = V(11.75, 0.35, 0.25).setX(10.3), b = V(S.HEARTH.cx, 0.33, 0.24); this.#say3('pick', point('living', LV.zoned('fire', a.toArray()).toArray()))
    await this.animate(1.1, (k) => {
      const e = ease(k)
      g.position.lerpVectors(a, b, e)
      g.position.y += Math.sin(e * Math.PI) * 0.35
      g.position.z += Math.sin(e * Math.PI) * 0.5
      g.rotation.y = 0.9 * (1 - e) + 0.12
      this.#moved({ room: 'living' })
    })
    this.#say3('log', point('living', LV.zoned('fire', b.toArray()).toArray())); this.boost = 1
    clearTimeout(this.timers.log); this.timers.log = setTimeout(() => { o.zone.fire.remove(g); g.traverse((q) => q.geometry?.dispose()); this.dirty.add('living') }, 45000)
  }
  /** The next view, or the one asked for, by way of a moment of dark. */
  async run_tv(id) {
    const v = this.telly, to = id === 'back' ? (v.view + VIEWS.length - 1) % VIEWS.length : id ? VIEWS.findIndex((q) => q.id === id) : (v.view + 1) % VIEWS.length
    if (this.turningOver || to < 0) return; this.turningOver = true
    this.#say3('switch', this.remote.getWorldPosition(V())); await v.warm(to); await this.animate(0.25, (k) => { v.fade = 1 - k; v.set(v.k); this.wake() }, 'tv-fade')
    this.turningOver = false; v.view = to; v.wait = 0; this.hooks.say?.(v.now.name); this.emit(); this.hooks.did?.('view', v.now.id); this.#keep()
    await this.animate(0.45, (k) => { v.fade = k; v.set(v.k); this.wake() }, 'tv-fade')
    v.warm((to + 1) % VIEWS.length)
  }
  /** You turn to it. */
  glance(p) { const m = this.me, c = this.cam.position, a = [m.yaw, m.pitch], to = [Math.atan2(p.x - c.x, p.z - c.z), clamp(Math.atan2(p.y - c.y, Math.hypot(p.x - c.x, p.z - c.z)), -1.1, 1)], d = Math.atan2(Math.sin(to[0] - a[0]), Math.cos(to[0] - a[0])); return this.animate(0.45, (k) => { const e = ease(k); m.yaw = a[0] + d * e; m.pitch = a[1] + (to[1] - a[1]) * e; this.wake() }, 'face') }
  /** Something you do with your own hands for a while. It stops if you walk off. False if you did not finish. */
  async groom(kind, sec, each, more) {
    const b = this.body, m = this.me, s = [m.x, m.z]; if (b.act) return false; const A = (b.act = { kind, t: 0, groom: true, ...(more?.it ? { held: more.it } : more) }); let left = false; if (kind === 'comb') this.hooks.sound?.('wipe', { dur: sec, gain: 0.4 }); this.emit()
    await this.animate(sec, (k) => { if (left) return; if (Math.hypot(m.x - s[0], m.z - s[1]) > 0.35 || b.act !== A) { left = true; this.animate(0.01, () => {}, 'groom'); return } each?.(k * sec, A); this.wake() }, 'groom')
    if (b.act === A) b.act = null; if (kind === 'plaster' && !left) b.plaster = !b.plaster; if (!left && ['comb', 'smell'].includes(kind)) this.hooks.did?.(kind); this.emit(); return !left
  }
  setSoap(k) { this.soapful = this.on_['at:soap'] = clamp(k, 0, 1); this.tub?.pump(this.soapful); this.dirty.add('bath'); this.wake() }
  get basin() { return point('bath', [0.158, 0.933, 1.92]) }
  /** Soap, both hands over and under each other until it lathers, and the water takes it off. */
  async run_wash() {
    if (this.soapful < 0.04) return this.hooks.say?.('The handwash has run out. The refill is in the cupboard under the basin')
    const b = this.body, to = this.basin; this.glance(to); this.toggle('basin-tap', true); await this.toggle('soap'); this.setSoap(this.soapful - 0.07); this.hooks.sound?.('lather', { dur: 3 }); let n = 0
    const done = await this.groom('rinse', 6, (t) => { b.foam = t < 3.4 ? ease(clamp(t / 3.2, 0, 1)) : Math.max(0, 1 - (t - 3.6) / 1.7); if (t > n * 0.5) { n++; this.tub.suds.userData.burst([0.2, 0.92, 1.92], 4, '#f6faf8', 0.2); if (t > 1 && t < 3) this.tub.bubbles.userData.burst([0.14, 0.94, 1.92], 1, 0.06) } }, { to })
    b.foam = 0; b.damp = 1; this.toggle('basin-tap', false); this.keep(); if (done) this.#towel()
  }
  /** Cupped hands under the tap, up to your face, three times over. */
  async run_face(soap) {
    const b = this.body, to = this.basin; this.glance(to); await this.toggle('basin-tap', true); let n = 0
    const done = await this.groom('face', 5.4, (t) => { if (soap) b.foam = 0.7 * Math.min(ease(clamp(t / 1.3, 0, 1)), Math.max(0, 1 - (t - 1.8) / 2.6)); if (t > 1.0 + n * 1.8) { n++; this.hooks.sound?.('splash', { gain: 0.28 }); const c = this.cam.localToWorld(V(0, -0.09, -0.24)), [x, z] = toLocal('bath', c.x, c.z); this.tub.suds.userData.burst([x, c.y, z], 14, '#dff0f3', 0.5) } }, { to })
    b.foam = 0; b.damp = 1; this.toggle('basin-tap', false); if (done) { this.hooks.did?.('face'); this.#towel() }
  }
  /** You bend over the basin and let it go. */
  async #spit(col, k = 90) {
    const from = this.cam.localToWorld(V(0, -0.1, -0.07)), to = point('bath', [0.25, 0.84, 1.92]), sec = 0.36, [x, z] = toLocal('bath', from.x, from.z), [a, b] = toLocal('bath', to.x, to.z), v = [(a - x) / sec, (to.y - from.y) / sec + 4.9 * sec, (b - z) / sec]; let n = 0
    this.hooks.sound?.('spit'); await this.animate(0.34, (q) => { while (n < k * q) { n++; this.tub.spit.userData.squirt([x, from.y, z], v, 1, col, 0.836, 0.2) } this.wake() }, 'spit'); await this.wait(0.4)
  }
  #towel() { if (!this.towelTold) { this.towelTold = true; this.hooks.say?.('The towels are on the rail by the door') } }
  /** Out of the mug, a while at your teeth, a rinse, and back. */
  async run_brush() {
    const q = this.tub.brush, was = [q.position.clone(), q.quaternion.clone()]; this.glance(this.basin); let on = false
    const done = await this.groom('teeth', 6.4, (t) => { if (!on && t > 1.1) { on = true; this.hooks.sound?.('brush') } }, { prop: q, was, cup: q.getWorldPosition(V()) }) // the hand moves and the brush goes with it: see #tooth in body.js
    q.position.copy(was[0]); q.quaternion.copy(was[1]); if (!done) return; this.hooks.did?.('brush')
    await this.glance(this.basin); await this.#spit('#eaf4ef'); await this.toggle('basin-tap', true); if (await this.groom('face', 1.7, null, { to: this.basin })) { this.hooks.sound?.('lather', { dur: 0.7 }); await this.wait(0.7); await this.#spit('#cfe3e8', 130) } this.body.damp = 1; await this.wait(0.5); await this.toggle('basin-tap', false)
  }
  /** Reach for a rail towel, or dry with the one already in your hands. */
  async run_dry(it) {
    const L = this.laundry; if (!it && L.held) return L.give('hook', 'bath', [3.97, 1.2, 3.72])
    const wrap = !it && this.exposed
    const own = it?.g, hands = Boolean(own) || it === 1
    const hung = this.tub.towels[hands ? 1 : 0], towel = own ?? hung, b = this.body
    if (!own) {
      this.touch(hung.getWorldPosition(V()).setY(1.2).toArray())
      await this.wait(0.35)
    }
    towel.visible = false
    try {
      this.hooks.sound?.('cloth')
      let n = 0
      if (await this.groom('dry', hands ? 2.4 : 4, (t) => {
        if (t > 0.9 + n * 0.7) { n++; this.hooks.sound?.('cloth', { gain: 0.6 }) }
        b.damp = Math.max(0, b.damp - 0.012)
      }, { colour: towel.userData.colour, hands })) {
        b.damp = 0
        this.hooks.did?.('dry'); if (wrap) L.wrap()
      }
    } finally { towel.visible = towel !== this.tub.towels[0] || L.at[TOWEL] === 'hook' }
  }
  /** Sitting down: the hand shower comes off its hook, runs a while and goes back, all from one press. Press again and it stops there. */
  async rinse() {
    if (this.rinsing) { this.rinsing = 0; return void this.toggle('shattaf', false) }
    const mine = this.rinsing = {}; const on = () => this.rinsing === mine && this.seat === SEATS.toilet; this.emit()
    await this.toggle('shattaf', true); if (on()) { this.toggle('shattaf-spray', true); await this.wait(4) }
    if (this.rinsing === mine) { this.rinsing = 0; await this.toggle('shattaf', false); this.emit() }
  }
  run_dryhands() { return this.run_dry(1) }
  async run_flush() {
    if (this.busyWith('pan')) return; this.busyIds.add('pan'); this.toggle('flush'); await this.wait(0.3)
    // it comes down from under the rim and lifts a little; turns, faster and deeper; goes with a gulp; and fills again slowly
    let a = 0, was = 0, gulp = false
    await this.animate(8.5, (k) => {
      const t = k * 8.5, up = ease(clamp(t / 0.7, 0, 1)), spin = clamp((t - 0.4) / 1.6, 0, 1), out = ease(clamp((t - 1.5) / 1.5, 0, 1)), fill = clamp((t - 3.7) / 4.6, 0, 1), gone = t > 3 ? 1 - ease(clamp((t - 3.1) / 0.8, 0, 1)) : 1
      a -= (t - was) * (3 + spin * spin * 15); was = t
      this.tub.pan(t < 3.2 ? 1 + up * 0.14 - out * 1.12 : 0.02 + 0.98 * (1 - (1 - fill) ** 1.7), { rush: up * (t < 3 ? 1 : 1 - clamp((t - 3) / 0.9, 0, 1) * 0.86) * (1 - ease(clamp((t - 7) / 1.4, 0, 1))), foam: up * gone, dip: spin * gone, a })
      if (!gulp && t > 2.85) { gulp = true; this.hooks.sound?.('gulp') }
      this.wake()
    }, 'pan')
    this.tub.pan(1); this.tub.paper(0); this.busyIds.delete('pan')
  }
  /** A few sheets off the roll, folded over, used, and let go into the bowl. It lies there until you flush. */
  async run_paper() {
    const to = point('bath', [B.BATH.W - 0.075, 0.72, B.BATH.loo - 0.47]), bowl = this.seat ? null : this.parts.shattaf.bowl(V(), true); let n = 0; this.rinsing = 0; if (this.isOn('shattaf')) this.toggle('shattaf', false); this.toggle('lid', true); if (!this.seat) await this.glance(to)
    if (await this.groom('paper', 6.2, (t) => { if (n === 0 && t > 0.75) { n++; this.toggle('paper') } if (n === 1 && t > 1.5) { n++; this.hooks.sound?.('paper', { gain: 0.8 }) } if (n === 2 && t > 5.1) { n++; if (bowl) this.glance(bowl) } if (n === 3 && t > 5.9) { n++; this.tub.paper(1); this.hooks.sound?.('soft', { gain: 0.5 }) } }, { to, bowl })) this.hooks.did?.('paper'); this.dirty.add('bath')
  }
  /** Suds from whatever is in your hand; under the shower they run off you as well. */
  lather(at = [0.05, -0.16, -0.42]) {
    const o = this.tub, w = this.cam.localToWorld(V(...at)), [x, z] = toLocal('bath', w.x, w.z); if (!o || this.place !== 'bath') return
    o.bubbles.userData.burst([x, w.y, z], 3, 0.12); o.suds.userData.burst([x, w.y - 0.02, z], 9, '#f6faf8', 0.18)
  }
  /** Rubs it in, with both hands or the sponge. Rinse it off under the shower. */
  async scrub(kind = this.scrubbed ?? 'body', flat = false) {
    if (this.busyWith('scrub')) return; this.scrubbed = kind; const b = this.body, a = b.foam, sec = kind === 'hair' ? 4.2 : this.hands.full ? 3.4 : 4.5; this.busyIds.add('scrub'); b.act = { kind, t: 0 }; b.gel = 0; this.emit()
    this.hooks.sound?.('lather', { dur: sec - 0.4 }); let n = 0
    await this.animate(sec, (k) => { if (!flat) b.foam = Math.max(a, ease(Math.min(1, k * 1.1)) * (kind === 'hair' ? 0.6 : 1)); if (!flat && k * sec > n * 0.42 + 0.5) { n++; this.lather(kind === 'hair' ? [(n % 2 ? 1 : -1) * 0.09, 0.115, -0.24] : [0.02, -0.08, -0.42]) } this.wake() }, 'scrub')
    if (this.inShower && this.on_.shower && !this.calm && !this.hands.full) { b.act = { kind: 'sluice', t: 0 }; await this.animate(3, () => this.wake(), 'sluice') }
    b.act = null; this.busyIds.delete('scrub'); this.emit()
  }
  get inShower() { if (this.place !== 'bath') return false; const [x, z] = toLocal('bath', this.me.x, this.me.z); return x > B.BATH.shower.x0 + 0.03 && z < 0.95 }
  /** Out of the bath, and nothing round you yet. */
  get exposed() { return this.laundry.bare && this.laundry.worn === null }
  /** into: you are getting into the bath, so it happens whatever you are holding and however the water is. */
  async #undress(into) {
    if (this.changing || this.exposed || (!into && (this.hands.full || this.hands.busy))) return
    if (this.laundry.worn === null) { this.laundry.bare = true; return this.emit() } // only the plain things you wear underneath
    this.changing = true
    try {
      this.hooks.sound?.('cloth')
      if (!into && !await this.groom('change', 0.82)) return
      const at = this.seat === SEATS.tub ? [2.0, 0.03, 1.36] : [5.1, 0.012, 1.25]
      const from = this.cam.localToWorld(V(0.09, -0.29, -0.34)), [x, z] = toLocal('bath', from.x, from.z)
      const it = this.laundry.drop('bath', at); this.laundry.bare = true
      if (!it) return
      it.g.position.set(x, from.y, z)
      await this.animate(0.46, (k) => {
        it.g.position.set(x + (at[0] - x) * k, from.y + (at[1] - from.y) * k * k, z + (at[2] - z) * k)
        it.g.rotation.set(-1.1 * (1 - k), k * 0.4, 0.25 * (1 - k))
      }, 'clothes-fall')
      this.hands.moved(it)
      this.keep()
      this.hooks.sound?.('cloth', { gain: 0.6 })
    } finally { this.changing = false; this.emit() }
  }
  /** Takes the nearest clean glass to the dispenser and hands it to you full. */
  async run_water() {
    if (!this.hands.full) { const it = this.hands.clean(['glass', 'mug'], true); if (!it) return this.hooks.say?.('Every glass needs washing first'); await this.hands.take(it.id) }
    return this.hands.pour()
  }
  async run_toast() {
    const p = this.parts.toaster; p.slices.visible = true; this.hooks.sound?.('pick'); await this.wait(0.5)
    await this.toggle('toaster', true); await this.wait(5); await this.toggle('toaster', false); await this.wait(0.7)
    p.slices.visible = false; this.hands.drop('cup'); this.hands.leave = [0.48, 0.9, 1.8]; this.hooks.made?.('toast')
  }
  // water, steam and embers go on by themselves
  /** Far off, and not often. Never a flash. */
  #thunder(dt) { if (!this.raining || this.mode === 'dark' || this.calm) return; this.rumble = (this.rumble ?? 70 + Math.random() * 120) - dt; if (this.rumble > 0) return; this.rumble = 150 + Math.random() * 260; this.hooks.sound?.('thunder', { gain: 0.5 }); setTimeout(() => this.heard(this.me.x, this.me.z, 0.58), 500) }
  #weatherIndoors(dt) {
    this.hands.heat(dt); this.recipe.step(dt); this.laundry.step(dt); this.grub.step(dt); this.bin.near()
    if (this.suds && (this.suds.userData.step(dt) | this.drops0.userData.step(dt))) this.wake()
    if (this.boost > 0) this.boost = Math.max(0, this.boost - dt / 40)
    if (this.fireK != null && this.rooms.living?.ready) this.flames(this.fireK)
    if (!this.tub) return
    this.#basins(dt)
    if (this.exposed && !this.inShower && !this.seat && this.dipping === null) this.#towel()
    if (this.inShower && !this.exposed && !this.path && !this.hands.busy && !this.hands.held) this.#undress()
    const hot = (this.on_.shower && this.on_['shower-heat']) || (this.on_['bath-tap'] && this.on_['bath-heat']) ? 1 : this.on_['basin-tap'] && this.on_['basin-heat'] ? 0.35 : 0, fan = this.on_.fan ? 1 : 0, was = this.mist
    // steam comes off water that is running hot, and is gone a few seconds after it stops
    this.vapour = damp(this.vapour ?? 0, hot * (fan ? 0.4 : 1), hot ? 0.35 : 1.2, dt)
    this.mist = clamp(this.mist + (hot ? this.vapour * dt / 14 : -dt / (fan ? 2 : 4)), 0, 1)
    this.overTub = damp(this.overTub ?? 0, this.on_['bath-tap'] && this.on_['bath-heat'] ? 1 : 0, 1.2, dt); this.overTray = damp(this.overTray ?? 0, this.on_.shower && this.on_['shower-heat'] ? 1 : 0, 1.2, dt)
    if (Math.abs(this.mist - (this.shownMist ?? 0)) > 0.004) { this.shownMist = this.mist; if ((was > 0.25) !== (this.mist > 0.25)) this.emit() }
    this.tub.steam(this.overTray, this.overTub, Math.min(1, this.mist * 1.15 + this.vapour * 0.5))
    if (this.place === 'bath' && (this.vapour > 0.045 || this.mist > 0.04)) this.wake()
    this.#dryOff(dt, fan); this.tub.sure(this.opt.build)
    if (fan) { this.tub.parts.fan.rotor.rotation.z += dt * 11; if (this.place === 'bath') this.wake() }
    if (this.on_.shower || this.on_['basin-tap'] || this.on_['shattaf-spray']) this.wake()
    if (this.inShower && this.parts.shower.k > 0.5) this.soles = 1
    if (this.on_.shower) { for (const c of this.hands.cups('bath')) if (Math.hypot(c.x - B.BATH.shower.x, c.z - B.BATH.shower.z) < 0.36) this.hands.catch(c.it, dt / 9); const c = this.inShower ? this.hands.held?.it : null; if (c?.g.userData.level && !c.in?.length && !c.brew) this.hands.catch(c, dt / 8) }
    this.#duck(dt)
    if (this.tub.bubbles.userData.step(dt) | this.tub.suds.userData.step(dt) | this.tub.spit.userData.step(dt)) this.wake()
  }
  /** Water stands about for a minute or so after the shower or the bath, bead by bead less of it. The fan halves that. */
  #dryOff(dt, fan) {
    const on = this.on_.shower, full = this.bathful > 0.05, was = [this.wetTray ?? 0, this.wetTub ?? 0], less = (s) => dt * (fan ? 2 : 1) / s
    this.wetTray = on ? 1 : Math.max(0, was[0] - less(80)); this.wetTub = full ? 1 : Math.max(0, was[1] - less(110))
    const now = [on, full, Math.ceil(this.wetTray * 160), Math.ceil(this.wetTub * 160)].join(); if (now === this.dryAt) return; this.dryAt = now
    this.tub.leftover(this.wetTray, on, full ? 0 : this.wetTub); if (this.place === 'bath') this.wake()
  }
  /** On the water it turns and drifts a little; when the bath has run out it is left lying on the bottom. */
  #duck(dt) {
    const d = this.tub.duck; if (!d.on || this.busyIds.has('duck')) return; const y = Math.max(0.186, this.tub.level - 0.013), on = this.bathful > 0.12 && !this.calm; if (on) this.duckT = (this.duckT ?? 0) + dt; const t = this.duckT ?? 0, T = B.BATH.tub
    d.position.set(T.x - 0.3 + Math.sin(t * 0.21) * 0.13, y + (on ? Math.sin(t * 1.7) * 0.004 : 0), T.z - 0.1 + Math.sin(t * 0.33) * 0.07); d.rotation.set(on ? Math.sin(t * 1.3) * 0.05 : 0, t * 0.17 + 2.6, on ? Math.sin(t * 1.9) * 0.05 : 0); if (this.place === 'bath') this.wake()
  }
  /** Too shallow to get into: the plug goes in and the tap on, and you are told what it waits for. */
  run_more() {
    if (!this.on_['bath-plug']) this.toggle('bath-plug', true); if (!this.on_['bath-tap']) this.toggle('bath-tap', true)
    this.hooks.say?.('It’s too shallow to lie in yet. Let it run until it’s past halfway')
  }
  async run_duck() {
    const d = this.tub.duck, T = B.BATH.tub
    const from = d.position.clone(), go = (to, h) => this.animate(0.8, (k) => { const e = ease(k); d.position.lerpVectors(from, to, e); d.position.y += Math.sin(k * Math.PI) * h; this.wake() }, 'duck')
    if (!d.on && this.bathful > 0.25) { this.hooks.sound?.('pick'); await go(V(T.x - 0.3, this.tub.level, T.z - 0.1), 0.1); d.on = true; this.duckT = 0; this.hooks.sound?.('splash', { gain: 0.3 }); ripple(...this.#flat('bath', T.x - 0.3, T.z - 0.1), 0.6) }
    else if (d.on && this.bathful < 0.1) { await go(V(...d.home), 0.12); d.on = false; d.rotation.set(0, -1.2, 0); this.hooks.sound?.('set-down') }
    else { this.hooks.sound?.('squeak'); await this.animate(0.45, (k) => { const q = Math.sin(k * Math.PI); d.scale.set(1 + q * 0.14, 1 - q * 0.3, 1 + q * 0.14); this.wake() }, 'duck'); d.scale.setScalar(1); if (d.on) ripple(...this.#flat('bath', d.position.x, d.position.z), 0.4); this.hooks.did?.('duck') }
    this.dirty.add('bath'); this.emit()
  }
  /** You take up room in the water: it rises as you sit down, runs up one end and back, and is never quite still while you lie in it. True while the level moves. */
  #stir(dt) {
    const k = this.dipping, was = this.dipped ?? null, B0 = B.BATH.tub, wet = this.bathful > 0.12; this.dipped = k; const old = this.risen ?? 0
    const splash = (x, z, w) => { ripple(...this.#flat('bath', x, z), w); this.slop = Math.min(1, (this.slop ?? 0) + w * 0.35); if (w > 0.7) { this.tub.suds.userData.burst([x, this.tub.level, z], Math.round(w * 12), '#e4f1f2', 0.32); this.hooks.sound?.('splash', { gain: 0.16 * w }) } }
    const past = (at) => k !== null && was !== null && (was - at) * (k - at) < 0
    if (wet) {
      if (past(0.5)) splash(B0.x + 0.2, B0.z - 0.1, 1.1); if (past(0.7)) splash(B0.x + 0.24, B0.z + 0.1, 1.1); if (past(0.86)) splash(B0.x + 0.6, B0.z, 1.6)
      if (k === 1 && !this.calm) { // your breath, and every move of your head
        const turn = Math.abs(this.me.yaw - (this.lay ?? this.me.yaw)); this.lay = this.me.yaw; this.breath = (this.breath ?? 0) + dt + turn * 4
        if (this.breath > 2.1) { this.breath = 0; this.side2 = -(this.side2 ?? 1); splash(B0.x + 0.36 - Math.random() * 0.2, B0.z + this.side2 * 0.16, 0.3 + Math.min(0.3, turn * 6)) }
      }
    }
    this.risen = damp(old, wet && k !== null ? ease(clamp((k - 0.45) / 0.5, 0, 1)) * 0.036 * Math.min(1, this.bathful * 1.6) : 0, 6, dt)
    this.slop = (this.slop ?? 0) * Math.exp(-dt * 0.55); if (this.slop > 0.004) { this.slopT = (this.slopT ?? 0) + dt * 3.3; this.wake() } // 3.3 a second: how fast water rocks in a tub a metre and a half long and thirty centimetres deep
    this.tub.sway(this.calm ? 0 : Math.sin(this.slopT ?? 0) * this.slop * 0.024 * Math.min(1, this.bathful * 2), this.calm ? 0 : this.slop)
    if (k !== null) this.wake()
    return Math.abs(this.risen - old) > 1e-5
  }
  /** The bath and the basin: water comes in from the tap and goes out if the plug is not in. */
  #basins(dt) {
    const o = this.on_, tap = o['bath-tap'], out = !o['bath-plug'], was = this.bathful, pour = dt / 14 * this.tub.spread(was), bt = o['basin-tap'], bo = !o['basin-plug'], bw = this.sinkful ?? 0
    // with the plug out, what runs in only just covers the bottom
    this.bathful = clamp(was + (tap ? pour : 0) - (out && was > (tap ? 0.05 : 0) ? dt * (0.01 + 0.19 * Math.sqrt(was)) + (tap ? pour : 0) : 0), 0, 1) // it runs out as fast as the root of how deep it stands
    this.sinkful = clamp(bw + (bt ? dt / 9 : 0) - (bo && bw > (bt ? 0.12 : 0) ? dt / 4 + (bt ? dt / 9 : 0) : 0), 0, 1)
    const run = out && this.bathful > 0.004, sink = bo && this.sinkful > 0.004
    if (this.#stir(dt) || this.bathful !== was) this.tub.fill(this.bathful, this.risen)
    if (this.bathful !== was || run !== this.ran) {
      if (this.bathful < was) this.foam = Math.min(this.foam, this.bathful * 1.4)
      this.tub.foam(this.foam)
      this.tub.whirl(run && this.bathful > 0.03)
      this.wake()
      if (this.bathful === 1 && tap) this.toggle('bath-tap', false)
    }
    if (run !== this.ran) { this.ran = run; this.#loop3('bath-plug', run ? 'drain' : null); this.emit() }
    if (this.sinkful !== bw || sink !== this.sank) { this.tub.basin(this.sinkful, sink); this.wake() }
    if (sink !== this.sank) { this.sank = sink; this.#loop3('basin-plug', sink && !bt ? 'drain' : null) }
    if ((tap || run) && (this.lv = (this.lv ?? 0) + dt) > 0.5) { this.lv = 0; this.emit() }
    if ((this.rt = (this.rt ?? 0) + dt) > 0.4) {
      this.rt = 0
      if (tap && this.bathful > 0.06) ripple(...this.#flat('bath', B.BATH.tub.x - 0.6, B.BATH.tub.z), 0.5)
      if (bt && this.sinkful > 0.1) ripple(...this.#flat('bath', 0.16, 1.92), 0.3)
    }
  }
  #flat(room, x, z) { return toWorld(room, x, z) }

  /* -------------------------------------------------------------- garden */
  /** What is planted, and how far along everything is. */
  setGarden(now) { this.want.garden = now; if (!this.plots) return; if (this.plots.apply(now)) this.refresh('garden'); else this.wake(); this.emit() }
  /** The one you are looking at comes off, into your hand. */
  pickFrom(t) { const s = this.plots.spots[t.plot]?.[t.i]; return Boolean(s && this.hands.pickUp(t.plot === 'tree' ? 'apples' : t.plot === 'mango' ? 'mangoes' : this.plots.now.plots[t.plot].c, s.p, s.s, s.ry)) }
  /** Kneel, open the soil, seed in, soil back over it. */
  async sowAt(id) {
    const p = plotAt(id), at = point('garden', p).toArray(), low = this.low; this.touch(at); this.low = true; this.wake()
    this.laundry.soil(0.15); await this.wait(0.35)
    this.hooks.sound?.('dig')
    this.spill.userData.burst(p, 26, '#4a3524', 0.8)
    await this.wait(0.7)
    this.hooks.sound?.('dig', { gain: 0.6 })
    this.spill.userData.burst(p, 14, '#5d4430', 0.5)
    await this.wait(0.5)
    this.low = low
    this.wake()
  }
  /** Which beds are wet from the can, 0 to 1 each. */
  setBeds(k) { this.want.beds = k; this.sky.can = [...k]; this.todo.add('garden') }
  /** The watering can, while it is in your hand. */
  get carry() { return this.hands.has('can') ? this.hands.held : null }
  async water(i) {
    const c = this.carry; if (!c) return
    this.busyIds.add('water'); this.hands.busy = true; this.hooks.sound?.('watering', { dur: 2.6 })
    const from = this.sky.can[i]
    await this.animate(3, (k) => { c.pour = Math.min(1, k * 7, (1 - k) * 6); c.sweep = Math.sin(k * Math.PI * 2) * 0.16; this.sky.can[i] = Math.max(from, k); this.wake() }, 'pour')
    c.pour = c.sweep = 0; this.hooks.did?.('water', i); this.busyIds.delete('water'); this.hands.busy = false; this.emit()
  }
  /** The hose follows you, waters what it falls on, and stays in the garden. */
  #hose(dt) {
    const H = this.hose, it = this.hands.items.get('hose'); if (!H || !it) return
    const held = this.hands.has('hose'), root = this.rooms.garden.root, home = !it.away && !held, hv = (this.hv ??= { end: V(), tail: V(), tip: V(), dir: V(), ok: V() })
    if (held && this.place !== 'garden') { this.hands.drop('hose', true); this.hooks.say?.('The hose stays in the garden'); return }
    if (!held && this.spraying) this.spray(false)
    if (!home) {
      H.nozzle.updateWorldMatrix(true, false)
      root.worldToLocal(H.nozzle.localToWorld(hv.end.set(0, 0, 0.045)))
      root.worldToLocal(H.nozzle.localToWorld(hv.tail.set(0.01, held ? -0.09 : -0.004, 0.26)))
    }
    if (held) { // no further than it goes
      const d = Math.hypot(hv.end.x - H.start.x, hv.end.z - H.start.z)
      if (d > LENGTH && d > (this.hoseD ?? 0)) {
        this.me.x = hv.ok.x
        this.me.z = hv.ok.z
        if (!this.hoseSaid) { this.hoseSaid = true; this.hooks.say?.('That’s as far as it reaches') }
      } else { hv.ok.set(this.me.x, 0, this.me.z); this.hoseD = d; if (d < LENGTH - 1) this.hoseSaid = false }
    }
    if (H.rope(dt, home ? null : hv.end, hv.tail)) this.wake()
    const run = held && this.spraying && !this.hands.busy, cups = run ? this.hands.cups('garden').map((c) => ({ ...c, hit: () => this.hands.catch(c.it, 0.004) })) : []
    if (run) {
      root.worldToLocal(H.nozzle.localToWorld(hv.tip.set(0, 0, -0.165)))
      this.cam.getWorldDirection(hv.dir)
      hv.dir.multiplyScalar(6).add(this.cam.position)
      root.worldToLocal(hv.dir)
      hv.dir.sub(hv.tip).normalize()
      // pointed near enough at a bucket, it goes in: a stream falls as it flies, so it is aimed a little over it
      const e = root.worldToLocal(this.cam.position.clone()), look = this.cam.getWorldDirection(V()).transformDirection(root.matrixWorld.clone().invert()), c = cups.find((c) => { const q = V(c.x - e.x, c.y - 0.08 - e.y, c.z - e.z), l = q.dot(look); return l > 0 && q.addScaledVector(look, -l).length() < 0.38 })
      if (c) { const q = V(c.x, c.y, c.z).sub(hv.tip), s = q.length() / 8.6; q.y += 4.9 * s * s; hv.dir.copy(q.normalize()) }
    }
    if (H.spray(dt, run ? hv.tip : null, hv.dir, (p, bed, pond) => {
      if (bed >= 0) {
        const was = this.sky.can[bed]
        this.sky.can[bed] = Math.min(1, was + 0.006)
        if (was < 0.95 && this.sky.can[bed] >= 0.95) { this.hooks.did?.('water', bed); this.hooks.watered?.(bed) }
      }
      const c = performance.now(); if (c - (this.hoseT ?? 0) < 45) return; this.hoseT = c
      if (pond) { const [x, z] = toWorld('garden', p.x, p.z); ripple(x, z, 0.5) } else this.spill.userData.burst([p.x, p.y + 0.03, p.z], 3, '#d7e6e6', 0.7)
    }, cups)) this.wake()
  }
  spray(on = !this.spraying) {
    this.spraying = on
    if (on) this.loops.set('hose', { name: 'spray', at: point('garden', V(-0.6, 0.9, 5.15)), room: 'garden' }); else this.loops.delete('hose')
    this.hooks.sound?.('tap')
    this.emit()
  }
  run_pullup() { return this.yard.pullup() }
  run_skip() { return this.yard.skip() }
  run_curl() { return this.yard.curl() }
  run_water0() { return this.water(0) }
  run_water1() { return this.water(1) }
  run_water2() { return this.water(2) }
  run_water3() { return this.water(3) }
  run_water4() { return this.water(4) }
  run_water5() { return this.water(5) }
  #pour(dt) {
    if (this.spill?.userData.step(dt)) this.wake()
    const c = this.carry, g = this.can
    if (g && (c?.pour > 0 || g.userData.drops.visible)) { g.userData.fall(dt, c?.pour > 0.6, 0.25); this.wake() }
  }
  // the wind reaches everything here, and indoors only what an open door lets in
  #air(dt) {
    const s = this.sky, d = this.doors; s.step(dt, this.cur, this.calm)
    this.draught = damp(this.draught ?? 0, Math.min(1, s.wind) * d.back.k * Math.max(d.living.k, d.kitchen.k), 3, dt)
    const drops = Math.max(this.cur.rain, s.wet * 0.4)
    if (Math.abs(drops - (this.drops ?? -1)) > 0.01) { this.drops = drops; this.glass.forEach((g) => { g.userData.u.uRain.value = drops }) }
    if (this.cable && !this.calm) { // it swings about the line between its two ends
      const u = this.cable.userData, t = time.value; u.a ??= V(-2.6, 2.9, 0.1); u.x ??= V(1.15, 2.55, 8.3).sub(u.a).normalize()
      this.cable.quaternion.setFromAxisAngle(u.x, -s.wind * (0.09 + 0.07 * Math.sin(t * 1.15) + 0.03 * Math.sin(t * 2.3 + 1)))
      this.cable.position.copy(u.a).sub(V(0, 0, 0).copy(u.a).applyQuaternion(this.cable.quaternion))
    }
    if (this.chew > 0) { this.chew -= dt; this.wake() } const l = this.lean; l.t -= dt; if (l.t < 0) l.to.set(0, 0, 0)
    if (l.now.distanceToSquared(l.to) > 1e-7) { l.now.lerp(l.to, 1 - Math.exp(-(l.t > 0 ? 14 : 7) * dt)); this.wake() }
  }

  /* -------------------------------------------------------------- playing the old games */
  hold(id) {
    const d = this[id], s = SHOTS.game, to = d.parent.worldToLocal(point(s.room, s.c)), from = { p: d.position.clone(), q: d.quaternion.clone() }
    this.go('game')
    const g = this.#close('game'), m = new THREE.Matrix4().lookAt(V(...g.pos), V(...g.tgt), V(0, 1, 0)), q = d.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(m))
    this.animate(0.8, (k) => {
      const e = ease(k)
      d.position.lerpVectors(from.p, to, e)
      d.quaternion.slerpQuaternions(from.q, q, e)
      this.#moved({ room: 'living' })
      if (k === 1) this.dirty.add('living')
    }, 'hold')
  }
  drop(id) {
    const d = this[id], h = d.userData.home, a = { p: d.position.clone(), q: d.quaternion.clone() }
    this.screens[id].userData.redraw()
    return this.animate(0.7, (k) => {
      const e = ease(k)
      d.position.lerpVectors(a.p, h.p, e)
      d.quaternion.slerpQuaternions(a.q, h.q, e)
      this.#moved({ room: 'living' })
      if (k === 1) this.dirty.add('living')
    }, 'hold')
  }
  blit(tex, fn) { const c = tex.image; fn(c.getContext('2d'), c.width, c.height); tex.needsUpdate = true; this.wake() }

  /* -------------------------------------------------------------- loop */
  animate(sec, fn, key) {
    for (const t of this.tweens) if (key && t.key === key) { this.tweens.delete(t); t.ok() }
    return new Promise((ok) => this.tweens.add({ t: 0, sec: this.calm ? Math.min(sec, 0.05) : sec, fn, key, ok }))
  }
  #loop = (now) => {
    this.raf = requestAnimationFrame(this.#loop); const gap = now - (this.tick ?? now - 16.7); this.tick = now; if (gap > 2 && gap < 60) this.gap = this.gap ? this.gap + (gap - this.gap) * (gap < this.gap ? 0.2 : 0.004) : gap // how long this screen shows one picture
    if (this.paused || document.hidden) { this.clock = now; return }
    // full speed while something moves under your hand; half speed for rain and flames
    { const m = this.me, p = m.x + m.z * 7.3 + m.yaw * 31 + m.pitch * 53; if (Math.abs(p - (this.stood ?? p)) > 1e-4) this.went = now; this.stood = p }
    const still = now - this.lastMove > 500 && !this.tweens.size
    // a phone gets hot long before it gets slow: never more than 60 a second, and 20 while you stand and look
    // and nowhere more than it needs: 60 unless you ask for more, 30 once your hands are off for two seconds, 12 while another window has your attention
    const rest = !this.tweens.size && now - Math.max(this.went, this.touched) > 2000
    const cap = Math.min(this.opt.cap || 60, this.coarse ? 60 : 999, !document.hasFocus() ? 12 : rest ? 30 : 999)
    if (cap < 400 && now - this.clock < (Math.max(1, Math.round(1000 / cap / (this.gap || 16.7))) - 0.5) * (this.gap || 16.7)) return // every second or third picture of a fast screen, always the same number, so it glides
    if (still && now - this.clock < (this.coarse ? 47 : 30)) return
    const dt = Math.min(0.1, (now - this.clock) / 1000)
    if (this.opt.fps && ++this.count && now - (this.countAt ??= now) > 700) { this.hooks.fps?.(Math.round(this.count * 1000 / (now - this.countAt))); this.count = 0; this.countAt = now }
    if (this.opt.adapt && cap >= 60) this.#pace(now - this.clock, still)
    this.clock = now
    this.step(dt)
  }
  step(dt) {
    this.dt = dt
    if (!this.calm && !this.frozen) time.value += dt
    for (const t of [...this.tweens]) { if (!this.tweens.has(t)) continue; t.t += dt; const k = Math.min(1, t.t / t.sec); t.fn(k); if (k === 1) { this.tweens.delete(t); t.ok() } }
    this.dim = damp(this.dim, this.doll.out ? 1 : this.dimTo, 3, dt)
    if (this.frozen) { this.#air(dt); this.#camera(dt) } else { this.#air(dt); this.#walk(dt); this.#camera(dt); this.hands.step(dt); this.body.step(dt); this.yard.step(); this.#pets(dt); this.signs.step(dt); this.prints.step(dt); this.birds.step(dt); this.#sway(dt); this.#thunder(dt); this.#pour(dt); this.#hose(dt); this.#weatherIndoors(dt); this.#listen(dt) }
    if (this.telly) {
      const on = this.telly.glow > 0.01 && Boolean(this.seen?.some((s) => s.id === 'living')), z = damp(this.zoom ?? 0, this.seat?.watch && this.telly.k > 0.5 ? 1 : 0, 2.2, dt)
      if (on) { this.telly.draw(dt, this.calm); this.wake() }
      if (Math.abs(z - (this.zoom ?? 0)) > 1e-4) this.wake()
      this.zoom = z
    }
    const s = clock.now().getSeconds()
    if (s !== this.sec) {
      this.sec = s
      this.clock3?.userData.tell()
      for (const c of this.clocks) c.userData.tell()
      if (this.clock3) this.hooks.sound?.('tick', this.hear(point('hall', [0, 1.7, 1.42]), 'hall'))
    }
    if (this.shut && this.eyeRoom !== 'garden') this.shut = false // shut: you came in while rooms were still being built. Their curtains stay drawn until you are through the door, so nothing changes while you look
    this.seen = this.doll.out ? this.doll.rooms() : this.#sight(); if (this.bare && this.eyeRoom !== 'garden') this.seen = this.seen.filter((s) => s.id !== 'garden')
    for (const q of this.seen) {
      const o = this.rooms[q.id], back = this.#slid(q); this.#levels(o, time.value)
      for (const lawn of q.id === 'garden' ? this.lawns ?? [] : []) { const [x, z] = toLocal(q.id, this.cam.position.x, this.cam.position.z); const l = this.seen.filter((s) => s.id === q.id).map((s) => s.rect), e = (i, f) => f(...l.map((s) => s[i])), x0 = e(0, Math.min), y0 = e(1, Math.min), wide = this.#narrow([x0 + 1, y0 + 1, Math.max(0.01, e(2, Math.max) - x0), Math.max(0.01, e(3, Math.max) - y0)], 2, 2); lawn.step(x, this.cam.position.y, z, this.doll.on ? null : this.cam); wide() }
      if (o.weather) {
        const [x, z] = toLocal(q.id, this.cam.position.x, this.cam.position.z), u = o.weather.rain.material.uniforms.uC.value
        u.set(x, 0, Math.max(z, 7.7))
        if (o.weather.flies.visible) o.weather.flies.material.uniforms.uPx.value = this.px
        if (o.weather.pollen?.visible) { o.weather.pollen.material.uniforms.uPx.value = this.px; o.weather.pollen.material.uniforms.uC.value.set(x, 1.4, z) }
      }
      back?.()
    }
    this.beam?.userData.step(this.opt.glow ? this.cur.sun * 0.0028 * (1 - (this.parts.curtains?.k ?? 0)) : 0, this.cam.position) // no shaft of light through drawn curtains
    {
      const o = this.rooms[this.eyeRoom], w = this.way
      if (o?.scene) { if (w.parent !== o.scene) o.scene.add(w); if (w.userData.step(dt, this.cam.position, ROOMS[this.eyeRoom].out && !this.calm, this.foot ?? 0)) this.wake() }
    }
    if (this.sparks) this.sparks.userData.u.uPx.value = this.px / 0.6
    // one room's reflections at a time, the one you are in first
    const quiet = performance.now()
    if (this.todo.size && !this.path && !this.busyDoor && quiet - this.went > 350 && (this.todo.has(this.place) || quiet - (this.lastBounce ?? 0) > 500) && this.#compiled()) {
      const id = this.todo.has(this.place) ? this.place : [...this.todo][0]
      if (this.simple || ROOMS[id].out || this.rooms[id].half) { this.lastBounce = quiet; this.todo.delete(id); this.bounce(id, ROOMS[id].out ? 0 : 1) } else this.bounce(id, 0) // the two halves in two frames
    }
    if (!this.blind) { this.#timed(); this.#project() }
    if (!this.proved && this.whole && !this.todo.size && performance.now() - this.went > 2500) this.#prove()
  }
  /** Whether every shader asked for so far is built and has been looked over, without ever waiting for one. Lighting a room uses nearly all
   *  of them at once: done while the other rooms are still compiling, the whole game stood still for seconds. */
  #compiled() {
    const r = this.r; if (!r.extensions.has('KHR_parallel_shader_compile')) return true
    const P = r.info.programs, seen = (this.lookedAt ??= new WeakSet()); if (!P.every((p) => p.isReady())) return false
    const t = performance.now()
    for (const p of P) { if (seen.has(p)) continue; p.getUniforms(); seen.add(p); if (performance.now() - t > 6) return false }
    return true
  }
  /** Draws, and now and then has the graphics chip time itself. A picture that only just arrives in time keeps the chip flat out and the laptop hot,
   *  so one that takes more than about 11 of its 18 thousandths of a second is drawn a little softer, and sharpened again where there is room. */
  #timed() {
    const g = this.r.getContext(), X = (this.gpuClock ??= this.coarse || this.tier !== 1 ? false : g.getExtension('EXT_disjoint_timer_query_webgl2') ?? false)
    if (!X || !this.whole || this.stark || options.s.preset !== 'auto') return this.draw()
    if (this.timing) {
      if (g.getQueryParameter(this.timing, g.QUERY_RESULT_AVAILABLE)) {
        const ms = g.getQueryParameter(this.timing, g.QUERY_RESULT) / 1e6, L = (this.times ??= []); g.deleteQuery(this.timing); this.timing = null
        if (!g.getParameter(X.GPU_DISJOINT_EXT)) L.push(ms)
        if (L.length >= 7) {
          const mid = L.sort((a, b) => a - b)[3], to = mid > 11.5 ? Math.max(0.78, this.scale * 0.9) : mid < 7.5 ? Math.min(1, this.scale / 0.9) : this.scale; L.length = 0; this.chip = mid
          if (to !== this.scale && !this.tried && !this.rising && !(to < this.scale && this.scale <= 0.78)) { const b = this.blend; this.scale = this.top = to; this.resize(); this.blend = b }
        }
      }
      return this.draw()
    }
    if ((this.nth = (this.nth ?? 0) + 1) % 6) return this.draw()
    this.timing = g.createQuery(); g.beginQuery(X.TIME_ELAPSED_EXT, this.timing); this.draw(); g.endQuery(X.TIME_ELAPSED_EXT)
  }
  /** Watches the last half second or so of movement. If the middle frame is slow, something is given up at once. */
  #pace(ms, still) {
    if ((still && ms < (this.coarse ? 70 : 50)) || this.shut) return
    // several frames in a row longer than half a second: no graphics chip to speak of, so give up nearly everything now
    if (ms > 500) { if (++this.stuck >= 3) { this.stuck = 0; this.stark = true; this.cpuBound = false; this.tried = null; for (let i = 0; i < 3 && !this.shut; i++) this.#ease(60) } return }
    this.stuck = 0
    // while the house is still being put together there are hitches that say nothing about how fast it draws
    if (this.whole && !this.wasWhole) {
      this.wasWhole = true
      this.recent = []
      this.tried = null
      if (!this.stark && !this.simple && this.opt.edges && !this.crisp.samples && this.cost < 60) this.#samples(this.fine)
      if (this.scale < 1 && this.cost < 60 && !this.stark) { const b = this.blend; this.scale = 1; this.resize(); this.blend = b }
      return
    } // building it was the slow part: try again at full sharpness
    const L = (this.recent ??= []); L.push(ms)
    if (L.length < (ms > 45 ? 14 : 32) * (this.whole ? 1 : 2)) return
    const mid = [...L].sort((p, q) => p - q)[L.length >> 1]; L.length = 0 // the middle one, so a single hitch counts for nothing
    this.cost = mid
    // fewer pixels and no faster: it is the processor that is busy, so the sharpness comes back and stays
    if (this.tried) {
      const { was, ms: before } = this.tried
      this.tried = null
      if (mid > before * 0.88 && !this.stark) {
        this.cpuBound = true
        const b = this.blend
        this.scale = was
        this.resize()
        this.blend = b
        try { if (this.tier > 0) localStorage.setItem('mhut.auto', String(this.tier - 1)) } catch { /* fine */ }
        return
      }
    }
    if (this.rising) { // was the last step up too much? then back down, and not again
      const up = this.rising; this.rising = null
      if (mid > 34) { if (up.fine) { this.#samples(0); this.noFine = true } else { this.top = up.was; const b = this.blend; this.scale = up.was; this.resize(); this.blend = b } return }
    }
    if (mid < (this.whole ? 34 : 40)) { /* nothing is given up for realism while there are 30 frames a second */ if (mid < 18.6 && this.whole && !this.stark && !(this.coarse && performance.now() > 9e4) && (this.calmRuns = (this.calmRuns ?? 0) + 1) >= 3) { this.calmRuns = 0; this.#regain(mid) } return }
    this.calmRuns = 0
    this.#ease(mid); if (mid > 45 && !this.tried) this.#ease(mid) // very slow: two things at once
  }
  /** Once, in a quiet moment: how long does a frame really take here? If there is plenty to spare, the next visit gets the best picture. */
  #prove() {
    this.proved = true
    if (this.tier !== 1 || this.scale < 1 || !this.crisp.samples || matchMedia('(pointer: coarse)').matches || options.s.preset !== 'auto') return
    const g = this.r.getContext(), px = new Uint8Array(4), end = () => { this.r.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }
    this.draw(); end(); const t = performance.now(); for (let i = 0; i < 8; i++) this.draw(); end()
    this.spare = ((performance.now() - t) / 8) * (2.6e6 / Math.max(1, g.drawingBufferWidth * g.drawingBufferHeight)) // as if at full sharpness
    if (this.spare < 5) try { localStorage.setItem('mhut.auto', '2') } catch { /* fine */ }
  }
  /** Looks taken at every edge, times k: from above, leaves and fence posts are thinner than a dot and would crawl as the view turns. */
  edges(k) { const n = Math.min(this.r.capabilities.maxSamples, this.fine * k), t = this.ao?.enabled ? this.ao.beautyRenderTarget : this.crisp; if (t.samples && t.samples !== n) { t.samples = n; t.dispose() } }
  #samples(n) { this.crisp.samples = n; this.crisp.dispose() }
  /** Plenty of time to spare for a while: takes back some of the sharpness that was given up, a step at a time. */
  #regain() {
    if (this.scale < Math.min(1, this.top ?? 1)) { this.rising = { was: this.scale }; const b = this.blend; this.scale = Math.min(1, this.top ?? 1, this.scale * 1.22); this.resize(); this.blend = b }
    else if (this.scale === 1 && this.opt.edges && this.tier < 2 && !this.crisp.samples && !this.noFine) {
      this.rising = { fine: true }
      this.#samples(this.fine)
      try { if (localStorage.getItem('mhut.auto') === String(this.tier - 1)) localStorage.setItem('mhut.auto', String(this.tier)) } catch { /* fine */ }
    }
  }
  /** Gives up the thing that will be missed least: corner shading, fine edges, sharpness, then the glow. */
  #ease(mid) {
    const b = this.blend
    if (this.ao?.enabled) { this.ao.enabled = false; this.plain.enabled = true }
    else if (this.crisp.samples > 2) this.#samples(2)
    else if (this.crisp.samples && !(this.gpuClock && this.scale > 0.79)) this.#samples(0) // a softer picture with clean edges is calmer to look at than a sharp one that crawls
    else if (this.scale > 0.5 && !this.cpuBound) {
      this.tried = { was: this.scale, ms: mid }
      this.scale = clamp(this.scale * Math.sqrt(15 / mid), this.crisp.samples ? 0.78 : 0.5, this.scale - 0.08)
      this.resize()
      this.blend = b
    }
    else if (this.bloom?.enabled) this.bloom.enabled = false
    else if (!this.bare && mid > 45) this.bare = true // the garden is only drawn when you are out in it; from indoors there is plain sky
    else this.shut = true // nothing left to give
    // next time, start lighter instead of finding out again
    if ((this.scale < 0.75 || this.shut) && this.tier > 0) try { localStorage.setItem('mhut.auto', String(this.tier - 1)) } catch { /* fine */ }
    this.wake()
  }
  setPaused(v) { this.paused = v }
  /** Paused: the picture is still drawn, and the weather and hour can still change behind the menu, but nothing moves and nobody makes a sound. */
  setFrozen(v) { if (Boolean(this.frozen) === v) return; this.frozen = v; if (v) this.hooks.air?.({}); this.wake() }
  dispose() { this.gone = true; this.off(); this.unGoals?.(); for (const k of INPUT) removeEventListener(k, this.onTouch, { capture: true }); cancelAnimationFrame(this.raf); Object.values(this.timers).forEach(clearTimeout); this.outline?.dispose(); this.composer?.dispose(); this.r.dispose() }

  /* -------------------------------------------------------------- pinning buttons to things */
  /** What can be done in this room right now. */
  /** Sitting somewhere dry, with your hands free for what is round you. */
  get iced() { return G.ICE.on }
  get handy() { return Boolean(this.seat && this.seat !== SEATS.pond) }
  inReach(p) { return (p.isBox3 ? p.distanceToPoint(this.cam.position) : p.distanceTo(this.cam.position)) < 1.12 }
  here() {
    const id = this.place
    if (this.changing || this.blend?.dip || this.body.act?.groom || (this.hands.busy && !this.hands.held)) return [] // both hands are at something: nothing else jumps into the way of the key
    if (this.seat === SEATS.toilet || (id === 'bath' && this.isOn('shattaf') && !this.hands.held)) {
      const now = (label, act, id = 'sip') => ({ id, now: true, extra: true, label, do: act }), on = this.isOn('shattaf-spray')
      if (this.seat) return [now(this.rinsing ? 'Stop washing' : 'Wash', () => this.rinse()), now('Use the paper', () => this.run('paper')), now('Flush and get up', () => {}, 'flush')]
      return [...THINGS.filter((t) => ['paper', 'flush'].includes(t.id) && (!t.when || t.when(this))), now(on ? 'Stop the water' : 'Spray', () => this.toggle('shattaf-spray')), now('Hang it up', () => this.toggle('shattaf', false)), ...this.doorsHere()]
    }
    const mixer = this.pointed?.mixer
    const thirsty = this.hands.has('sill-can') && [...this.hands.items.values()].find((i) => i.id.startsWith('sill-plant') && i.room === id && !i.gone && i.g.getWorldPosition(V()).distanceTo(this.cam.position) < 1.5) /* further than a hand: the can has a spout, and the desk is in the way */
    const sill = thirsty ? [{ id: 'sip', now: true, extra: true, label: 'Water the little plant', do: async () => { this.hooks.sound?.('pour', { dur: 1.6, gain: 0.4 }); await this.hands.sprinkle(thirsty.g.getWorldPosition(V()).setY(thirsty.g.getWorldPosition(V()).y + 0.1)); this.hooks.say?.('The soil is nice and damp') } }] : []
    const curtain = this.pointed?.id === 'curtains' && !this.hands.full ? [['Close them a little more', 0.2], ['Open them a little more', -0.2]].map(([label, d]) => ({ id: 'sip', now: true, extra: true, label, do: () => this.draw_(d) })) : [], tone = this.pointed?.tone ? [this.recolour(this.pointed.part)] : []
    const heat = mixer ? [{
      id: mixer, room: 'bath', now: true, extra: true,
      label: this.isOn(mixer) ? 'Turn it to cold' : 'Turn it to warm',
      do: () => this.toggle(mixer),
    }] : []
    if (this.seat === SEATS.tub) return [...THINGS.filter((t) => ['duck', 'bath-plug', 'bath-tap'].includes(t.id)), ...heat]
    if (this.seat === SEATS.swing && !this.hands.full) return [{ id: 'sip', now: true, extra: true, label: 'Push off', do: () => this.pushOff() }]
    if (this.aloft && !this.seat) { // only what is up here
      const here = (t) => { if (t.now) return true; const g = this.target(t); return g?.isBox3 && g.max.y > LOFT.top - 0.15 }
      return [...THINGS.filter((t) => ['lie', 'ladder-down', 'alarm', 'bedside'].includes(t.id)), ...(this.prompt === 'lie' && !this.hands.full ? [{ id: 'sip', now: true, extra: true, label: this.isOn('covers') ? 'Spread the blanket' : 'Throw back the blanket', do: () => this.toggle('covers') }] : []), ...this.hands.things().filter(here)]
    }
    if (this.seat) return this.handy ? this.hands.things().filter((t) => { if (t.now) return true; const g = this.target(t); return g?.isBox3 && this.inReach(g) }) : []
    const pet = this.pets.mine() ?? this.birds.mine(); if (pet) return pet
    return [...THINGS.filter((t) => t.room === id && (!t.when || t.when(this))), ...this.sets.seats(id), ...this.hands.things(), ...this.laundry.things(), ...this.grub.things(), ...this.bin.things(), ...this.jug.things(), ...this.pets.things(), ...this.birds.things(), ...this.#hung(), ...this.#beds(), ...heat, ...curtain, ...sill, ...tone,
      ...(id === 'bath' && this.body.foam > 0.08 && !this.hands.full && !this.hands.busy && !this.busyWith('scrub') ? [{ id: 'sip', now: true, extra: true, label: this.scrubbed === 'hair' ? 'Rub your hair again' : 'Wash some more', do: () => this.scrub() }] : []),
      ...(this.prompt?.startsWith('tub') ? [...(this.foam < 0.5 && !this.hands.full && this.hands.items.get('bubblebath')?.room === 'bath' ? [{ id: 'sip', now: true, extra: true, label: 'Pour in some bubble bath', do: () => this.hands.bubbles() }] : []), this.#also('bath-plug')] : []), ...(this.prompt === 'basin-tap' ? [this.#also('basin-plug')] : []),
      ...(this.prompt === 'toilet' && !this.hands.full ? [this.#also('flush'), { id: 'sip', now: true, extra: true, label: this.isOn('lid') ? 'Close the lid' : 'Lift the lid', do: () => this.toggle('lid') }, this.#also('shattaf')] : []),
      ...(['wash', 'pump'].includes(this.prompt) && !this.hands.full ? [this.#also('face'), this.#also('basin-tap'), this.#also('basin-plug')] : []),
      ...(this.prompt === 'microwave' && !this.hands.full && !this.isOn('microwave') ? [{ id: 'sip', now: true, extra: true, label: 'Warm some food', do: () => this.hooks.say?.('Pick up any food, plate or bowl, bring it here and press E. The fridge has dinner in it') }] : []),
      ...(this.prompt === 'skip' && !this.hands.full ? [{ id: 'sip', now: true, extra: true, label: 'Let it hop for you', do: () => this.yard.skip(true) }] : []),
      ...(id === 'kitchen' && this.pendant && !this.hands.full ? [(this.lampT ??= { id: 'pendant', room: 'kitchen', box: [[SETS.dine.now.x - 0.16, 1.62, SETS.dine.now.z - 0.16], [SETS.dine.now.x + 0.16, 1.84, SETS.dine.now.z + 0.16]], stand: THINGS.find((t) => t.id === 'table2').stand, label: 'Give the lamp a push', do: () => this.nudge() })] : []),
      ...this.doorsHere(), ...(this.near?.door && !this.doors[this.near.door].open && !this.hands.full ? [{ id: 'sip', now: true, extra: true, label: 'Knock', do: () => this.knock(this.near) }] : []), ...(this.near?.door === 'bath' && !this.hands.full ? [this.#also('bath-light')].map((t) => ({ ...t, id: 'sip', label: this.isOn('bath-light') ? 'Turn off the bathroom light' : 'Turn on the bathroom light', do: () => this.toggle('bath-light') })) : [])]
  }
  /** The curtains, as far as you like. */
  draw_(d) { const to = clamp((this.on_['at:curtains'] ?? (this.isOn('curtains') ? 1 : 0)) + d, 0, 1); this.on_['at:curtains'] = to; this.toggle('curtains', to > 0.5) }
  /** The colours a string of lights comes in, one after the other. */
  recolour(id) { const n = ((this.on_[`tone:${id}`] ?? 0) + 1) % TONES.length; return { id: 'sip', now: true, extra: true, label: `Change the colour to ${TONES[n][0]}`, do: () => { this.on_[`tone:${id}`] = n; if (!this.isOn(id)) this.toggle(id, true); this.hooks.sound?.('switch'); this.#apply(); this.#keep(); this.emit() } } }
  /** A thing of the room as a second or third choice beside the one you point at. */
  #also(id) { const t = THINGS.find((q) => q.id === id); return { ...t, label: this.label(t), now: true, extra: true } }
  /** What you hung on the walls: point at it to move it, turn it, change its size or frame, or take it down. */
  #hung() {
    if (this.hands.full) return []; const out = []
    for (const [id, e] of this.decor) { const d = e.d; if (d?.room !== this.place || !e.g.children.length || (d.kind !== 'photo' && P.DECOR[d.preset]?.on !== 'wall')) continue; const t = (e.T ??= { id: `hung-${id}`, pet: e.g, target: e.g, scene: 'decorate', decor: id }); t.room = d.room; t.label = d.kind === 'photo' ? 'Change your photo' : `Change the ${P.DECOR[d.preset].name.toLowerCase()}`; t.stand = toLocal(d.room, this.me.x, this.me.z); if (e.boxed !== e.pos) { e.boxed = e.pos; t.wide = true; t.wideBox = new THREE.Box3().setFromObject(e.g) }
    if (d.kind === 'preset') { let swId = null; e.g.traverse((m) => { if ((m.name === 'bulb' || m.name === 'shade') && m.userData.sw) swId = m.userData.sw }); if (swId) { t.label = `Turn ${this.isOn(swId) ? 'off' : 'on'} the ${P.DECOR[d.preset].name.toLowerCase()}`; t.do = () => this.toggle(swId); if (this.prompt === t.id) out.push(...(/lights/.test(d.preset) ? [this.recolour(swId)] : []), { id: 'sip', now: true, extra: true, label: 'Move or swap it', scene: 'decorate', decor: id }) } }
    out.push(t) } // the whole of it counts: a string of lights is mostly gaps
    return out
  }
  /** Candles: what F does to them, whether they burn, and showing it. They stay as you left them. */
  wick(id, name) { const out = this.on_[`out:${id}`]; return { id: 'sip', now: true, extra: true, label: `${out ? 'Light' : 'Put out'} the ${name}`, do: () => { const g = this.hands.items.get(id).g; this.touch(g.getWorldPosition(V()).toArray()); this.on_[`out:${id}`] = !out; this.hooks.sound?.(out ? 'match' : 'puff'); this.flames0(id); this.keep(); this.emit() } } }
  flames0(id) { const g = this.hands.items.get(id)?.g, on = !this.on_[`out:${id}`]; if (!g) return; g.traverse((m) => { const u = m.material?.uniforms; if (u?.uLit || u?.uH) m.visible = on }); this.#apply(); this.wake() }
  doorsHere() { return DOOR_THINGS.filter((t) => DOORS[t.door].a === this.place || DOORS[t.door].b === this.place) }
  seatsHere() { return THINGS.filter((t) => t.id === 'sofa' && t.room === this.place && (!t.when || t.when(this))) }
  /** Something made a noise here, 0 to 1. Whoever is about looks up. */
  heard(x, z, loud) { this.pets.hear(x, z, loud); this.birds.hear(x, z, loud) }
  /** Knuckles on a shut door. */
  knock(t) { const d = this.doors[t.door], [x, z] = d.def.mid; this.touch([x, 1.35, z], true); setTimeout(() => this.hooks.sound?.('knocking', { at: [x, z] }), 420); setTimeout(() => this.heard(x, z, 0.45), 770) }
  /** A hand to the lamp over the table, and it swings. */
  nudge(v = 1.5) { this.swing = { a: this.swing?.a ?? 0, v: (this.swing?.v ?? 0) + v, up: this.me.yaw }; this.touch(point('kitchen', stood('dine', [KT.DINE.x, 1.78, KT.DINE.z])).toArray()); this.hooks.sound?.('hit', { gain: 0.4 }); this.wake() }
  /** A foot against the boards, and the swing goes further. */
  pushOff() { const s = (this.rock ??= { a: 0, v: 0 }); s.v += (s.v || 1) > 0 ? 0.55 : -0.55; this.hooks.sound?.('step', { on: 'wood', gain: 0.6 }); this.wake() }
  #rock(dt) { // a bench on two ropes: it swings as a pendulum of that length does, and your weight keeps it going a little
    const on = this.seat === SEATS.swing, L = SWING.y - SWING.seat; if (on && !this.rock) this.rock = { a: 0, v: 0.22, t: 0 }
    const s = this.rock; if (!s || !this.bench) return; const was = s.v, wide = Math.hypot(s.a, s.v / Math.sqrt(9.8 / L))
    s.v += (-9.8 / L * Math.sin(s.a) - (on && wide < 0.09 ? -0.12 : wide > 0.34 ? 0.9 : on ? 0.12 : 0.9) * s.v) * dt; s.a += s.v * dt; this.bench.rotation.x = this.calm ? 0 : -s.a
    if (on) { s.t = (s.t ?? 0) + dt; if (s.t > 8 && !s.did) { s.did = true; this.hooks.did?.('swung') } } else if (wide < 0.004) { this.rock = null; this.bench.rotation.x = 0 }
    if (Math.sign(was) !== Math.sign(s.v) && wide > 0.06) this.hooks.sound?.('hinge-back', { gain: 0.16 }); this.wake()
  }
  #sway(dt) {
    this.#rock(dt)
    const s = this.swing; if (!s || !this.pendant) return; s.v += (-9.8 * s.a - 0.35 * s.v) * dt; s.a += s.v * dt; const x = Math.sin(s.a) * Math.sin(s.up), z = Math.sin(s.a) * Math.cos(s.up), p = this.pendant; p.position.set(KT.DINE.x - x, 1.72 + (1 - Math.cos(s.a)), KT.DINE.z - z); p.rotation.set(z, 0, -x)
    this.cord.rotation.set(z, 0, -x); this.rooms.kitchen.L?.main.position.copy(p.getWorldPosition(this.pv ??= V())); if (Math.abs(s.a) + Math.abs(s.v) < 0.006) this.swing = null; this.wake()
  }
  #beds() {
    if (this.place !== 'garden' || !this.plots || (this.hands.full && !['trowel', 'gloves'].includes(this.hands.held.it.id)) || this.hands.busy || this.seat || this.wading) return []
    const [x, z] = toLocal('garden', this.me.x, this.me.z), s = this.sightline, [ex, ez] = toLocal('garden', s.origin.x, s.origin.z), list = this.plots.near(x, z, (this.bE ??= V()).set(ex, s.origin.y, ez), vector('garden', s.direction.toArray()))
    for (const t of list) { const [p, r] = t.local, q = point('garden', p); t.target.min.copy(q).subScalar(r); t.target.max.copy(q).addScalar(r); if (t.wide) { const w = point('garden', t.wide); (t.wideBox ??= new THREE.Box3()).min.copy(w).subScalar(0.03); t.wideBox.max.copy(w).addScalar(0.03) } }
    return this.hands.full ? list.filter((t) => t.state !== 'ready') : list // the trowel in your hand is for planting
  }
  label(t) {
    if (t.door) {
      const d = this.doors[t.door], to = d.other(this.place)
      return `${d.open ? 'Close' : 'Open'} the ${t.door === 'back' ? DOORS[t.door].name : `door to ${ROOMS[to].name.toLowerCase()}`}`
    }
    if (t.run === 'more') return this.on_['bath-tap'] && this.on_['bath-plug'] ? 'Too shallow yet. It’s still filling' : this.bathful > 0.02 ? 'Too shallow. Run some more water' : 'Run a bath to get in'
    if (t.run === 'duck') { const on = this.tub?.duck.on; return on ? (this.bathful < 0.1 ? 'Put the duck back on the sill' : 'Squeeze the duck') : this.bathful > 0.25 ? 'Float the duck in the bath' : 'Squeeze the duck' }
    if (t.say) return t.say[t.say.length > 1 && this.isOn(t.part) ? 1 : 0]
    if (t.id === 'dry') return this.laundry.rail ?? t.label
    return t.label
  }
  target(t) {
    if (t.item) return this.hands.items.get(t.item)?.box ?? null
    if (t.id === 'duck' && this.tub) return (this.duckBox ??= new THREE.Box3()).setFromObject(this.tub.duck)
    if (t.id === 'shattaf-trigger') return this.shattaf
    if (t.target) return t.target
    if (t.door) { const d = this.doors[t.door], c = d.copies.find((q) => q.room === this.place) ?? d.copies[0]; return d.k < 0.02 ? d.box : c?.set[0].g }
    if (t.at) return this[t.at] ?? this.parts[t.at]?.g ?? null
    return (t.b ??= worldBox(t.room, ...t.box))
  }
  centre(t) { const g = this.target(t); if (!g) return [this.me.x, 1, this.me.z]; const b = g.isBox3 ? g : new THREE.Box3().setFromObject(g); return b.getCenter(V()).toArray() }
  track(key, el, target) { if (!el) this.hot.delete(key); else this.hot.set(key, { el, target }) }
  #project() {
    const v = (this.pv ??= V()), W = this.w, Hh = this.h, cp = this.cam.position
    for (const h of this.hot.values()) {
      const b = h.target.isBox3 ? h.target : (h.box ??= new THREE.Box3()).setFromObject(h.target)
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, back = 0
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(this.cam)
        if (v.z > 1) { back++; continue }
        const x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * Hh
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
      const min = this.coarse ? 44 : 24
      if (x1 - x0 < min) { const c = (x0 + x1) / 2; x0 = c - min / 2; x1 = c + min / 2 }
      if (y1 - y0 < min) { const c = (y0 + y1) / 2; y0 = c - min / 2; y1 = c + min / 2 }
      x0 = Math.max(x0, 0); y0 = Math.max(y0, 0); x1 = Math.min(x1, W); y1 = Math.min(y1, Hh) // all of it on the screen, and still big enough to press
      if (x1 > x0 && x1 - x0 < min) x0 === 0 ? (x1 = min) : (x0 = x1 - min)
      if (y1 > y0 && y1 - y0 < min) y0 === 0 ? (y1 = min) : (y0 = y1 - min)
      const s = h.el.style, off = back > 5 || x1 - x0 < 2 || y1 - y0 < 2 || x1 < 0 || x0 > W || y1 < 0 || y0 > Hh
      s.visibility = off ? 'hidden' : ''
      if (off) continue
      s.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`; s.width = `${(x1 - x0).toFixed(1)}px`; s.height = `${(y1 - y0).toFixed(1)}px`
      s.zIndex = String(Math.round(900 - 40 * b.distanceToPoint(cp) - Math.min(30, (x1 - x0) * (y1 - y0) / 12000)))
    }
    this.#facing()
  }
  /** The line you point along: under the cursor when there is one, or else straight ahead. */
  get sightline() { const c = this.cam, p = this.pointer; return p && !this.coarse ? this.ray(...p).ray : (this.fore ??= new THREE.Ray()).set(c.position, c.getWorldDirection((this.foreD ??= V()))) }
  /** What a tap or a click lands on, however far off. */
  pickAt(x, y) {
    const t = this.here().filter((q) => !q.now || q.aimed), r = this.ray(x, y).ray, o = { far: 14, slack: this.coarse ? 0.05 : 0.02 }
    return (this.hands.held && this.aim.pick(r, t.filter((q) => q.act), o)) || this.aim.pick(r, t, o)
  }
  /** You pressed: it answers at once, whatever it does next. The line round it flares and there is a small touch of sound. */
  press() { if (this.outline?.of && !this.calm) this.outline.hit = 1; if (this.coarse && options.s.rumble) navigator.vibrate?.(9); this.hooks.sound?.('soft', { gain: 0.5 }); this.lookT = 0; this.wake() }
  // which thing are you pointing at?
  #facing() {
    const off = this.shot || (this.seat && !this.handy) || this.path || this.free, now = performance.now()
    if (off) { this.pointed = null; this.lookT = 0 } else if (now - (this.lookT ?? 0) > (now - this.lastMove < 60 ? 45 : 180)) {
      this.lookT = now
      const t = this.here().filter((q) => !q.now || q.aimed), r = this.sightline, o = { slack: this.coarse ? 0.07 : 0.034 }, was = this.pointed
      this.pointed = (this.hands.held && this.aim.pick(r, t.filter((q) => q.act), o)) || this.aim.pick(r, t, o)
      if (this.pointed) this.pointedAt = now; else if (was && now - this.pointedAt < 160) this.pointed = t.find((q) => q.id === was.id) ?? null // a shake of the hand doesn't lose it
    }
    let best = this.pointed ? { id: this.pointed.id, t: this.pointed } : null
    if (!off) best = this.hands.first(best ?? [this.pets.mine() && this.pets.main, this.birds.mine()?.[0]].filter(Boolean).map((t) => ({ id: t.id, t }))[0] ?? null)
    const near = best && ['place', 'back', 'pet-do'].includes(best.id) ? null : best?.t ?? null; if (near?.id !== this.near?.id) this.wake(); this.near = near
    if ((best?.id ?? null) !== (this.prompt ?? null)) { this.prompt = best?.id ?? null; this.emit() }
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  spilt(x, z, col) { this.grub.add(x, z, col); this.laundry.soil(0.12) }
  caught(it, room, p) { return this.laundry.caught(it, room, p) || this.bin.caught(it, room, p) }
  earth(x, z) { return G.footing(x, z) }
  emit() { this.lookT = 0; this.listeners.forEach((f) => f(this)) }

  /* -------------------------------------------------------------- pointer → room */
  ray(x, y) {
    const rc = (this.rc ??= new THREE.Raycaster()), b = this.canvas.getBoundingClientRect()
    rc.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.cam)
    return rc
  }
  hitPlane(x, y, h) { const o = this.ray(x, y).ray, t = (h - o.origin.y) / o.direction.y; return t > 0 ? o.at(t, V()) : null }
  /** Where a pointer meets the desk top, measured the way the desk was drawn, wherever it now stands. */
  onDeskTop(x, y) { const p = this.hitPlane(x, y, S.DESK.y); return p && this.deskThings ? this.deskThings.worldToLocal(p) : null }
  /** A tap on the floor: somewhere in this room, or straight through an open doorway. */
  ground(x, y) {
    const p = this.hitPlane(x, y, 0)
    if (!p) return null
    const r = this.house.room(p.x, p.z)
    if (!r) return null
    return r === this.place || (this.house.clear([this.me.x, this.me.z], [p.x, p.z]) && !this.house.between([this.me.x, this.me.z], [p.x, p.z])) || this.seen.some((s) => s.id === r) && this.house.clear([this.me.x, this.me.z], [p.x, p.z]) ? p : null
  }
  /** Where on this room's walls or surfaces a pointer lands, in the room's own coordinates. */
  landing(x, y, on) {
    const id = this.place, tops = TOPS[id]; if (!tops) return null
    const w = this.ray(x, y).ray, [ox, oz] = toLocal(id, w.origin.x, w.origin.z), d = vector(id, w.direction.toArray()), o = { origin: V(ox, w.origin.y, oz), direction: d }
    const at = (axis, v) => { const t = (v - o.origin[axis]) / d[axis]; return t > 0.05 ? { t, p: o.origin.clone().addScaledVector(d, t) } : null }
    if (on === 'wall') {
      const [x0, z0, x1, z1] = ROOMS[id].size; let best = null
      for (const [face, axis, v] of [['n', 'z', z0 + 0.002], ['s', 'z', z1 - 0.002], ['w', 'x', x0 + 0.002], ['e', 'x', x1 - 0.002]]) {
        const h = at(axis, v)
        if (!h || h.p.y < 0.95 || h.p.y > 2.6 || h.p.x < x0 - 0.01 || h.p.x > x1 + 0.01 || h.p.z < z0 - 0.01 || h.p.z > z1 + 0.01) continue
        if (face === 'n' && onBreast(id, h.p.x, h.p.y)) continue
        if (face === 'e' && id === 'living' && [WINDOWS.desk].some((w) => h.p.z > w.x0 - 0.1 && h.p.z < w.x1 + 0.1 && h.p.y > w.y0 - 0.1 && h.p.y < w.y1 + 0.1)) continue // the windows in the far wall
        if (!best || h.t < best.t) best = { t: h.t, x: clamp(h.p.x, x0, x1), y: clamp(h.p.y, 1.0, 2.5), z: clamp(h.p.z, z0, z1), face }
      }
      return best && { room: id, x: best.x, y: best.y, z: best.z, face: best.face }
    }
    let best = null
    for (const [h, x0, x1, z0, z1] of on === 'floor' ? tops.slice(0, 1) : tops) {
      const q = at('y', h)
      if (q && q.p.x > x0 && q.p.x < x1 && q.p.z > z0 && q.p.z < z1 && (!best || q.t < best.t)) best = { t: q.t, x: q.p.x, y: h, z: q.p.z }
    }
    return best && { room: id, x: best.x, y: best.y, z: best.z }
  }

  /* -------------------------------------------------------------- decorations */
  async setDecor(list, loadPhoto) {
    this.want.decor = [list, loadPhoto]
    const seen = new Set(), touched = new Set()
    for (const [k, S] of Object.entries(SETS)) if (this.rooms[S.room]?.ready) { const d = (S.fixed ? null : list.find((q) => q.id === `set-${k}`)) ?? (S.start ? { id: `set-${k}`, ...S.start } : null); if (d || S.done) this.sets.place(d ?? { id: `set-${k}`, x: S.at[0], z: S.at[1], rot: 0 }) }
    for (const d of list) {
      const o = this.rooms[d.room]; if (!o || d.kind === 'set') continue
      seen.add(d.id); const D = d.kind === 'preset' ? P.DECOR[d.preset] : null
      const sig = `${d.room}|${d.preset ?? d.imageId}|${d.frame ?? ''}`
      let e = this.decor.get(d.id)
      if (!e || e.sig !== sig) {
        if (e) { e.g.removeFromParent(); if (D?.size) this.sets.gone(d.id, e.room) }
        const g = new THREE.Group()
        e = { g, sig, room: d.room }; this.decor.set(d.id, e); o.root.add(g); touched.add(d.room)
        if (d.kind === 'preset') { if (D) { e.color = d.color; g.add(D.build(dyed(o.M, D.dye?.[0], d.color))) } }
        else loadPhoto?.(d.imageId).then((url) => url && new THREE.TextureLoader().loadAsync(url)).then((t) => {
          if (!t || this.decor.get(d.id) !== e) return
          t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
          const a = (d.h || 1) / (d.w || 1), w = a > 1 ? 0.3 / a : 0.3
          g.add(P.photo(o.M, t, w, w * a, d.frame || 'polaroid')); this.refresh(d.room)
        }).catch(() => {})
      }
      if (D && e.color !== d.color) { e.color = d.color; for (const c of [...e.g.children]) { c.removeFromParent(); c.traverse((q) => q.geometry?.dispose()) } e.g.add(D.build(dyed(o.M, D.dye?.[0], d.color))); touched.add(d.room) } // the same piece where it stands, in another colour
      if (D?.size) { const to = { x: d.x, z: d.z, k: quarter(d.rot) }, stays = `${to.x},${to.z},${to.k}`; e.d = d; if (e.stays !== stays) { e.stays = stays; const q = this.sets.piece(d.id), from = q.at; this.sets.shift(q, to); this.sets.settle(q, from) } continue }
      const rad = ((d.rot || 0) * Math.PI) / 180, pos = `${d.x},${d.y},${d.z},${rad},${d.scale},${d.face}`
      if (e.pos === pos) continue
      e.pos = pos; this.dirty.add(d.room)
      if (d.kind === 'photo' || P.DECOR[d.preset]?.on === 'wall') {
        const face = d.face ?? 'n', off = 0.002, [x0, z0, x1, z1] = ROOMS[d.room].size, x = face === 'w' ? x0 + off : face === 'e' ? x1 - off : d.x, z = face === 'n' ? z0 + off : face === 's' ? z1 - off : d.z
        e.g.position.set(x, d.y, z); e.g.rotation.set(0, FACE[face], 0); e.g.rotateZ(rad)
      } else { e.g.position.set(d.x, d.y, d.z); e.g.rotation.set(0, rad, 0) }
      e.g.scale.setScalar(d.scale || 1)
      // wall lights keep their on/off switch even after being resized
      if (d.kind === 'preset' && P.DECOR[d.preset]?.on === 'wall') {
        let swId = null
        e.g.traverse((m) => { if ((m.name === 'bulb' || m.name === 'shade') && !m.userData.sw) { m.userData.sw = `decor-${d.id}`; swId = `decor-${d.id}` } })
        if (swId) this.#parts(o, { [swId]: part(e.g, (k) => {}, { sec: 0.1, on: 'turn on', off: 'turn off', live: false }) })
      }
    }
    for (const [id, e] of this.decor) if (!seen.has(id)) { e.g.removeFromParent(); if (P.DECOR[e.d?.preset]?.size) this.sets.gone(id, e.room); delete SEATS[`seat-${id}`]; this.decor.delete(id); touched.add(e.room) }
    for (const d of list) if (this.decor.has(d.id)) this.decor.get(d.id).d = d
    this.hands.decor()
    for (const id of touched) { this.#bulbs(this.rooms[id]); this.refresh(id, true) }
    if (touched.size) this.#apply()
    this.wake(); this.emit()
  }
  refresh(room = this.place, relight) { this.dirty.add(room); this.wake(); if (this.rooms[room]) alike(this.rooms[room].scene) // whatever was just added wears a kind of material that is ready
    if (relight && this.rooms[room]?.ready) { clearTimeout(this.timers['b' + room]); this.timers['b' + room] = setTimeout(() => { this.todo.add(room); this.wake() }, 260) } }

  /* -------------------------------------------------------------- desk */
  deskPoint({ x, y }) { const q = S.DESK; return [q.x0 + x * (q.x1 - q.x0), q.y, q.z0 + y * (q.z1 - q.z0)] }
  setDesk(layout) {
    this.want.desk = layout; if (!this.deskThings) return
    for (const [id, g] of Object.entries(this.things)) {
      const p = { ...DESK_DEFAULT[id], ...(layout?.[id] ?? {}) }
      p.y = Math.max(p.y, DESK_CLEAR[id] ?? 0) // tall things stand clear of the drawn curtain
      g.position.set(...this.deskPoint(p))
      g.rotation.y = (-(p.r || 0) * Math.PI) / 180
    }
    const lamp = this.things.lamp, { L: l, root } = this.rooms.living, bulb = lamp.getObjectByName('bulb')
    lamp.traverse((o) => (o.castShadow = false)); lamp.updateMatrixWorld()
    root.updateMatrixWorld()
    if (l.desk) { l.desk.position.copy(root.worldToLocal(bulb.getWorldPosition(V()))); l.desk.target.position.copy(root.worldToLocal(lamp.localToWorld(V(-0.235, 0, 0.12)))) }
    this.candleAt = root.worldToLocal(this.things.candle.localToWorld(V(0, this.things.candle.userData.flameY ?? 0.2, 0)))
    SHOTS.focus.c = root.worldToLocal(this.things.candle.localToWorld(V(0, 0.1, 0))).toArray()
    this.refresh('living')
  }
  setDiaries(list) {
    this.want.diaries = list; if (!this.deskThings) return
    this.diaries.forEach((b) => { this.deskThings.remove(b); b.userData.dispose() })
    this.diaries = list.slice(0, 4).map((d, i) => {
      const b = P.diaryBook(this.rooms.living.M, d)
      b.position.set(...this.deskPoint({ x: 0.075, y: 0.3 })); b.position.y += i * 0.0195 // one on another, out of the way in the corner
      b.rotation.y = [0.05, -0.09, 0.02, -0.06][i]
      b.userData.id = d.id
      this.deskThings.add(b)
      return b
    })
    this.refresh('living'); this.emit()
  }
  /** What you made last, and whether it is on the desk or the kitchen table. */
  setServed(s) {
    const side = this.seat?.chair && this.seat.side, spot = stood('dine', [KT.DINE.x, KT.DINE.y + 0.0008, KT.DINE.z + 0.27 * (side || 1)])
    if (!s && this.meal && side) this.hands.made(this.tableKind, 'kitchen', this.mealHome.toArray(), 1) // the empty dish stays on the table until somebody washes it
    if (s && !P.DRINKS[s.kind]) s = null
    this.want.served = s
    // on the desk (an older way of putting it), before you at the kitchen table while you sit there, or a thing like any other that goes where you take it
    const desk = s && !['table', 'hand'].includes(s.at) ? s : null, table = s && !desk && side && (this.meal || s.at === 'table' || this.hands.atTable) ? s : null
    if (s?.at === 'table' && !table && !this.hands.leave && !this.hands.items.has('cup')) this.hands.leave = spot
    this.hands.cup(table || desk || !s ? null : { ...s, at: 'hand' })
    if (this.deskThings) {
      if (this.servedKind !== (desk?.kind ?? null)) {
        this.#thing('mug', desk ? P.vessel(this.rooms.living.M, desk.kind) : this.#plainMug())
        this.servedKind = desk?.kind ?? null
        this.things.mug.visible = Boolean(desk)
        this.refresh('living')
      }
      if (desk) this.things.mug.userData.set(0.15 + 0.7 * (desk.left ?? 1), 3)
    }
    const k = this.rooms.kitchen
    if (k && this.parts.chair) {
      if (this.tableKind !== (table?.kind ?? null)) {
        this.meal?.removeFromParent()
        this.meal?.userData.dispose()
        this.meal = null
        this.tableKind = table?.kind ?? null
        if (table) { this.meal = P.vessel(k.M, table.kind); this.meal.position.set(...spot); this.meal.rotation.y = (side < 0 ? Math.PI : 0) + (SETS.dine.now.k * Math.PI) / 2; this.mealHome = this.meal.position.clone(); k.root.add(this.meal) }
        this.refresh('kitchen')
      }
      if (table) this.meal.userData.set(0.15 + 0.7 * (table.left ?? 1), 3)
    }
    this.wake(); this.emit()
  }
  /** Lift what's in front of you, take some, and set it down. */
  async sip(then) {
    this.signs.pop('heart')
    const g = this.meal; if (!g || this.busyWith('sip')) return
    this.busyIds.add('sip')
    if (g.userData.eat) { // the bowl stays on the table; the cutlery does the travelling
      const m = V(); let had = false
      await this.animate(2.4, (k) => { if (!had && k > 0.68) { had = true; then?.() } g.updateWorldMatrix(true, false); g.userData.eat(k, g.worldToLocal(this.cam.localToWorld(m.set(0, -0.055, -0.13)))); this.wake() }, 'sip')
      return void this.busyIds.delete('sip')
    }
    const a = this.mealHome, { eye: s, side } = this.seat, b = V(...s).add(V(0.05 * side, -0.13, -0.2 * side).applyAxisAngle(V(0, 1, 0), (SETS.dine.now.k * Math.PI) / 2))
    await this.animate(0.9, (k) => { const e = ease(k); g.position.lerpVectors(a, b, e); g.rotation.x = 0.5 * Math.max(0, e - 0.6) / 0.4; this.#moved({ room: 'kitchen' }) }, 'sip')
    then?.(); await this.wait(0.7)
    await this.animate(0.9, (k) => { const e = ease(k); g.position.lerpVectors(b, a, e); g.rotation.x = 0.5 * Math.max(0, 0.4 - e) / 0.4; this.#moved({ room: 'kitchen' }) }, 'sip')
    this.#say3('set-down', point('kitchen', a.toArray())); this.dirty.add('kitchen'); this.busyIds.delete('sip')
  }
  setCandle(left, lit) {
    const c = this.things.candle
    if (!c) return
    c.userData.set(left, lit)
    this.candleOn = lit && this.shot === 'focus'
    if (this.candleAt) this.candleAt.y = c.position.y + c.userData.flameY
    this.wake()
  }

  /* -------------------------------------------------------------- window writing */
  write(lines) {
    const u = this.pane?.userData.u; if (!u) return Promise.resolve()
    const from = u.uInkOn.value
    if (!lines) return this.animate(0.9, (k) => (u.uInkOn.value = from * (1 - k)), 'ink')
    return this.animate(from > 0.05 ? 0.6 : 0.01, (k) => (u.uInkOn.value = from * (1 - k)), 'ink').then(() => {
      this.ink.userData.redraw(lines)
      return this.animate(1.6, (k) => (u.uInkOn.value = ease(k)), 'ink')
    })
  }

  /** What is on the window is kept on this device, a moment after your hand stops. */
  #keepGlass() { clearTimeout(this.glassT); this.glassT = setTimeout(() => settings.set('window', { pens: this.pens, marks: this.marks }), 300) }
  /** Your own words on the glass, typed or drawn. They stay until you wipe them. */
  mark({ lines, start, at } = {}) {
    const m = (this.marks ??= { lines: [], strokes: [] }), u = this.pane?.userData.u; if (!u) return false
    this.#keepGlass()
    if (at) {
      const hit = this.ray(...at).intersectObject(this.pane)[0]; if (!hit) return false
      const x = hit.uv.x, y = 1 - hit.uv.y
      if (start || !m.strokes.length) m.strokes.push([x, y])
      else { // only the new bit is drawn, so a long word doesn't slow down
        const s = m.strokes.at(-1), c = this.ink.image, q = c.getContext('2d')
        q.strokeStyle = '#fff'
        q.lineCap = q.lineJoin = 'round'
        q.lineWidth = FINGER
        q.beginPath()
        q.moveTo(s.at(-2) * c.width, s.at(-1) * c.height)
        q.lineTo(x * c.width, y * c.height)
        q.stroke()
        s.push(x, y)
        this.ink.needsUpdate = true
        this.wake()
        return true
      }
    }
    if (lines) m.lines = lines
    this.ink.userData.redraw(m.lines, m.strokes); this.wake(); return true
  }
  #stroke(q, w, h, s, from) {
    q.save(); q.lineCap = q.lineJoin = 'round'; q.globalCompositeOperation = s.c === 'rub' ? 'destination-out' : 'source-over'; q.strokeStyle = PENS[s.c] ?? '#000'; q.lineWidth = s.c === 'rub' ? 76 : 15
    q.beginPath(); q.moveTo(s.p[from] * w, s.p[from + 1] * h); if (s.p.length - from < 4) q.lineTo(s.p[from] * w + 0.5, s.p[from + 1] * h)
    for (let i = from + 2; i < s.p.length; i += 2) q.lineTo(s.p[i] * w, s.p[i + 1] * h)
    q.stroke(); q.restore()
  }
  /** A coloured marker on dry glass, or the rubber. Kept apart from what a finger does in the mist, so rain takes neither away. */
  draw0({ lines, start, at, c } = {}) {
    const m = (this.pens ??= { lines: [], strokes: [], color: PENS.blue }), u = this.pane?.userData.u; if (!u) return false
    this.#keepGlass()
    u.uPenOn.value = 1; this.wake()
    if (lines) { m.lines = lines; m.color = PENS[c] ?? m.color; this.penned.userData.redraw(m); return true }
    const hit = this.ray(...at).intersectObject(this.pane)[0]; if (!hit) return false
    const x = hit.uv.x, y = 1 - hit.uv.y; this.hold0(at, c)
    if (start && c === 'rub' && m.lines.length) m.lines = [], this.penned.userData.redraw(m)
    if (start || !m.strokes.length) m.strokes.push({ c, p: [x, y] }); else m.strokes.at(-1).p.push(x, y)
    const s = m.strokes.at(-1), i = this.penned.image; this.#stroke(i.getContext('2d'), i.width, i.height, s, Math.max(0, s.p.length - 4)); this.penned.needsUpdate = true; return true
  }
  /** The marker follows your pointer over the glass, tip first. */
  hold0(at, c) {
    const n = this.nib; if (!n) return; const hit = at && this.ray(...at).intersectObject(this.pane)[0]; n.visible = Boolean(hit); this.wake(); if (!hit) return
    for (const [k, m] of Object.entries(this.nibs)) m.visible = k === c
    n.position.copy(hit.point); n.parent.worldToLocal(n.position); n.position.z += 0.004; if (c === 'rub') n.rotation.set(0, 0, 0.2); else n.rotation.set(0.95, 0, -0.5)
  }
  clear0() { this.pens = null; this.#keepGlass(); const u = this.pane?.userData.u; if (!u) return; u.uPenOn.value = 0; this.penned.userData.redraw(); this.wake() }
  get marked() { return Boolean(this.marks && (this.marks.lines.length || this.marks.strokes.length)) }
  /** Breathe on the pane so that it can be written on; or let it clear, unless something is written there. */
  mist0(on) {
    const u = this.pane?.userData.u; if (!u) return
    if (on || this.marked) {
      const from = u.uInkOn.value, m = this.marks ?? { lines: [], strokes: [] }
      this.ink.userData.redraw(m.lines, m.strokes)
      return this.animate(from > 0.9 ? 0.01 : 1.1, (k) => { u.uInkOn.value = from + (1 - from) * ease(k); this.wake() }, 'ink')
    }
    return this.write(null)
  }
  wipe() { this.marks = null; this.#keepGlass(); const u = this.pane?.userData.u; if (!u) return; this.ink.userData.redraw(); this.wake() }

  /* -------------------------------------------------------------- kitchen */
  cook(kind) {
    this.scrap()
    if (!kind) return
    this.hands.drop('kettle', true) // wherever it had got to
    const o = this.rooms.kitchen
    this.cup = P.vessel(o.M, kind); this.cup.position.set(...KT.PREP.cup); this.cup.userData.set(0, 0); o.root.add(this.cup)
    this.kind = kind; this.#lay(0)
  }
  #lay(step) {
    this.extra?.removeFromParent(); this.extra = null
    if (step < 3 && !(step === 1 && !P.DRINKS[this.kind].dry)) {
      this.extra = P.ingredient(this.rooms.kitchen.M, this.kind, step)
      this.extra.position.set(...KT.PREP.extra)
      this.rooms.kitchen.root.add(this.extra)
    }
    this.refresh('kitchen'); this.emit()
  }
  scrap() {
    const was = this.cooking || this.cup || this.extra
    this.cooking = null
    if (!this.kettle || !was) return
    for (const k of ['cup', 'extra']) if (this[k]) { this[k].removeFromParent(); this[k] = null }
    this.kettle.position.copy(this.kettleHome)
    this.kettle.rotation.set(0, 0, 0)
    this.stream.visible = false; if (this.kettleLid) this.lid(0)
    if (this.on_['kettle-switch']) this.toggle('kettle-switch', false)
    if (this.on_['kitchen-tap']) this.toggle('kitchen-tap', false)
    this.refresh('kitchen')
  }
  /** Kettle to the tap, filled, back on its base, switched on, boiled. Anything you did yourself beforehand is skipped. */
  async #boil(alive) {
    const k = this.kettle, h = this.kettleHome, pts = [h, V(h.x - 0.12, 1.03, 0.5), ...FILL.map((p) => V(...p))]
    const carry = (a, b, sec) => this.animate(sec, (q) => { k.position.lerpVectors(a, b, ease(q)); this.#moved({ room: 'kitchen' }) }, 'kettle')
    if (!this.kettleFull) {
      this.go('sink'); this.hooks.sound?.('pick')
      for (let i = 1; i < pts.length; i++) { await carry(pts[i - 1], pts[i], 0.45); if (!alive()) return }
      await this.lid(1)
      const j = this.parts['kitchen-tap'].jet; j.userData.drop = 0.202
      await this.toggle('kitchen-tap', true); await this.wait(1.6); await this.toggle('kitchen-tap', false); j.userData.drop = 0.352; this.lid(0); if (!alive()) return
      this.kettleFull = true
      this.go('kitchen'); for (let i = pts.length - 1; i > 0; i--) { await carry(pts[i], pts[i - 1], 0.45); if (!alive()) return }
      this.hooks.sound?.('set-down')
    }
    if (!this.hotKettle) await this.#heat(alive)
  }
  // it clicks off by itself
  async #heat(alive = () => true) {
    const k = this.kettle, h = this.kettleHome
    await this.toggle('kettle-switch', true); this.hooks.sound?.('kettle', { dur: 3.4, ...this.hear(point('kitchen', h.toArray()), 'kitchen') })
    await this.animate(3.4, (q) => { const s = Math.max(0, q - 0.3); k.position.set(h.x + Math.sin(q * 300) * 0.0006 * s, h.y + Math.abs(Math.sin(q * 230)) * 0.0008 * s, h.z); this.wake() }, 'boil')
    k.position.copy(h); if (alive()) { this.kettleHot = Date.now(); await this.toggle('kettle-switch', false) }
  }
  /** The kettle's lid, up or down. */
  lid(to) { const a = this.kettleLid ?? 0; this.hooks.sound?.(to ? 'pop' : 'lid-down'); return this.animate(0.4, (k) => { this.kettleLid = a + (to - a) * ease(k); this.kettle.userData.lid(this.kettleLid); this.wake() }, 'kettle-lid') }
  get hotKettle() { return this.kettleFull && Date.now() - (this.kettleHot || 0) < 300000 }
  async run_boil() {
    if (!this.kettleFull) return this.hooks.say?.('It’s empty. Take it to the tap first.')
    if (this.hotKettle) return this.hooks.say?.('It has just boiled')
    await this.#heat()
  }
  async cookStep(step, onPour) {
    const v = this.cup, dry = P.DRINKS[this.kind].dry, me = (this.cooking = {}), alive = () => this.cooking === me && this.cup === v, [cx, cy, cz] = KT.PREP.cup
    if (step === 1 && !dry) {
      const ket = this.kettle, h = this.kettleHome
      if (this.kind !== 'lemon') { await this.#boil(alive); if (!alive()) return }
      const tilt = 0.62, tip = V(...KT.TIP).applyAxisAngle(V(0, 0, 1), tilt), dst = V(cx, cy + 0.25, cz).sub(tip)
      const move = (k) => {
        const q = ease(k)
        ket.position.lerpVectors(h, dst, q)
        ket.position.y += Math.sin(q * Math.PI) * 0.06
        ket.rotation.z = tilt * Math.max(0, (q - 0.45) / 0.55)
        this.#moved({ room: 'kitchen' })
      }
      await this.animate(1.0, move, 'kettle'); if (!alive()) return
      onPour?.()
      const s = this.stream; s.visible = true
      await this.animate(1.9, (k) => {
        const fill = ease(k) * 0.85, low = cy + 0.012 + fill * 0.07
        v.userData.set(fill, 1)
        s.position.set(cx, cy + 0.246, cz)
        const end = Math.max(0, (k - 0.93) / 0.07)
        s.scale.set(1 - end * 0.8, (cy + 0.246 - low) * Math.min(1, k * 9), 1 - end * 0.8)
        this.wake()
      }, 'pour')
      s.visible = false; if (!alive()) return
      this.kettleFull = false; this.kettleHot = 0
      await this.animate(0.9, (k) => move(1 - k), 'kettle')
    } else {
      const e = this.extra, a = e.position.clone(), whisk = this.kind === 'matcha' && step === 2, over = V(cx - (whisk ? 0 : 0.09), cy + (whisk ? 0.016 : 0.17), cz), fill = dry ? 0.7 : step === 2 ? 0.85 : 0
      const lift = (q) => { e.position.lerpVectors(a, over, q); e.position.y += Math.sin(q * Math.PI) * 0.1; e.rotation.z = whisk ? 0 : -q * 1.05; this.#moved({ room: 'kitchen' }) }
      await this.animate(0.65, (k) => lift(ease(k)))
      if (whisk) await this.animate(1.7, (k) => {
        const w = k * 62
        e.position.set(over.x + Math.sin(w) * 0.011, over.y, over.z + Math.sin(w * 0.52) * 0.009)
        e.rotation.z = Math.sin(w) * 0.09
        if (k > 0.55) v.userData.set(0.85, 3)
        this.wake()
      })
      v.userData.set(fill, step + 1 > 2 ? 3 : step + 1); this.refresh('kitchen')
      await this.animate(0.6, (k) => lift(1 - ease(k)))
    }
    if (alive()) this.#lay(step + 1)
  }

}
