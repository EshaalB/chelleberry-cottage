// How the game is set up on this device: picture, view, keys. Plain preferences, kept in localStorage.
import { settings } from './storage'

/** What a computer or phone is asked to draw. detail is read once, when the house is built; everything else changes as you watch. */
const P = (detail, sharp, grass, shadows, ao, glow, edges, outside) => ({ detail, sharp, grass, shadows, ao, glow, edges, outside })
export const PRESETS = {
  low: { name: 'Low', note: 'Same house, light on the chip: simpler leaves and lamps', ...P(0, 1, 0.85, true, false, true, true, true) },
  medium: { name: 'Medium', note: 'Fuller grass and trees, lamps with real pools of light', ...P(1, 1, 1, true, false, true, true, true) },
  high: { name: 'High', note: 'Lamps throw shadows, and corners are shaded', ...P(2, 1, 1.1, true, true, true, true, true) },
}
/** With no graphics card at all, Low goes without shadows and glow as well: the processor draws every dot by itself there. */
const BARE = { sharp: 0.9, grass: 0.35, shadows: false, ao: false, glow: false, edges: false, simple: true }
const DEFAULT = { preset: 'auto', adapt: true, cap: 60, look: 'house', bright: 1, grain: 0.3, wind: 1, fov: 62, bob: 1, fps: false, dot: true, hud: 'fade', hints: true, body: true, build: null, skin: 2, knit: 'honey', pets: true, theme: 'green', pad: {}, padlook: 1, rumble: true }
export const SKINS = ['#ecd0bf', '#d8b098', '#b6876a', '#875d47', '#54382b'], TONES = ['Fair', 'Light', 'Medium', 'Brown', 'Deep']
/** The cardigan you wear at home. */
export const KNITS = { honey: ['Honey', '#b0803f'], terracotta: ['Terracotta', '#a0604c'], moss: ['Moss', '#66784f'], slate: ['Slate', '#7d9aa0'], oat: ['Oat', '#b9aa8d'], plum: ['Plum', '#745063'] }
/** The accent of menus, keys and the name: [name, pastel, its shaded side]. Dark words must stay readable on the pastel. */
export const THEMES = { green: ['Green', '#bcd9ab', '#7f9f6c'], pink: ['Pink', '#f2b8c2', '#c98292'], blue: ['Blue', '#b5d4ea', '#7599b6'], lavender: ['Lavender', '#d1c4ec', '#9785bb'], peach: ['Peach', '#f7c9a5', '#cc9468'], butter: ['Butter', '#f1dc9a', '#bfa355'] }
/** Colour, as a film stock would do it: [saturation, warmth, contrast, black and white, grain]. */
export const LOOKS = { house: ['The house', 0.96, 0.012, 1.08, 0, 0.72], vivid: ['Vivid', 1.22, 0.02, 1.06, 0, 1], golden: ['Golden hour', 1.06, 0.1, 1.02, 0, 1.4], mist: ['Cool mist', 0.82, -0.07, 0.94, 0, 1], faded: ['Faded print', 0.68, 0.05, 0.88, 0, 2.6], film: ['Old black and white', 0, 0.015, 1.24, 1, 6] }

class Options {
  constructor() {
    this.listeners = new Set(); this.s = { ...DEFAULT, ...settings.get('options', {}) }
    for (const k of ['view', 'arm', 'hair', 'tint', 'eyes', 'freckles', 'glasses']) delete this.s[k] // from when you could see yourself
    if ('style' in this.s) { delete this.s.style; if (this.s.grain === 1) this.s.grain = DEFAULT.grain; this.set({}) } // from when there were two art styles, and the grain started at full
    for (const [k, l] of [['look', LOOKS], ['theme', THEMES], ['knit', KNITS]]) if (!(this.s[k] in l)) this.s[k] = DEFAULT[k]
    this.s.wind = 1; this.s.theme = 'green' // no longer choices, but old saves and backups still carry them
    for (const k of ['bright', 'grain', 'wind', 'fov', 'bob', 'padlook']) if (!Number.isFinite(this.s[k])) this.s[k] = DEFAULT[k]
    if (!SKINS[this.s.skin]) this.s.skin = DEFAULT.skin
    const now = { lightest: 'low', best: 'high' }[this.s.preset]; if (now) this.set({ preset: now }); else if (this.s.preset !== 'auto' && !PRESETS[this.s.preset]) this.s.preset = 'auto' // there used to be five levels
    const old = settings.get('tier', null)
    if (old !== null) { settings.remove('tier'); if (this.s.preset === 'auto') this.set({ preset: ['low', 'medium', 'high'][old] ?? 'auto' }) } // from before there were presets
  }
  /** The options in force: the preset, with whatever you changed by hand on top. auto: the detail this device was given, -1 if it has no graphics card. */
  all(auto = 1) { const p = PRESETS[this.s.preset] ?? PRESETS[['low', 'medium', 'high'][auto] ?? 'low']; return { ...p, ...(auto < 0 && !this.detail ? BARE : null), ...(this.s.preset === 'auto' && matchMedia('(pointer: coarse)').matches ? { grass: Math.min(p.grass, 0.5) } : null), ...this.s } }
  get detail() { return this.s.detail ?? PRESETS[this.s.preset]?.detail ?? null }
  set(v) { this.s = { ...this.s, ...v }; settings.set('options', this.s); this.listeners.forEach((f) => f(this.s)) }
  preset(id) { const s = { ...this.s, preset: id, adapt: id === 'auto' }; for (const k of Object.keys(PRESETS.low)) delete s[k]; this.s = s; this.set({}) }
  /** These, back to how they came. */
  restore(ids) { this.set(Object.fromEntries(ids.filter((k) => k in DEFAULT).map((k) => [k, DEFAULT[k]]))) }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f) }
}
export const options = new Options()
const paint = ({ theme }) => { const [, pastel, shade] = THEMES[theme] ?? THEMES.green, s = document.documentElement.style; s.setProperty('--accent', pastel); s.setProperty('--accent-shade', shade) }
paint(options.s); options.on(paint)

export const ACTIONS = [['forward', 'Walk forward', 'w'], ['back', 'Walk back', 's'], ['left', 'Step left', 'a'], ['right', 'Step right', 'd'], ['run', 'Run', 'Shift'], ['jump', 'Jump', ' '], ['crouch', 'Crouch, and stand up', 'c'], ['throw', 'Throw what you hold', 'q'], ['turn', 'Turn what you hold, or a second thing to do', 'r'], ['tip', 'Tip it over, or a third thing to do', 't'], ['more', 'A fourth thing to do', 'x'], ['use', 'Use, pick up, put down', 'e'], ['alt', 'Something else to do with it', 'f'], ['call', 'Call the pets', 'b'], ['way', 'Follow the wind to your goal', 'v'], ['goals', 'Goals', 'g'], ['photo', 'Take a photo', 'p'], ['doll', 'Arrange the house from above', 'h']]
const FIXED = ['Escape', 'Tab', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '[', ']', 'm', 'Meta', 'Control', 'Alt']
const plain = (k) => (k.length === 1 ? k.toLowerCase() : k)
export const keys = {
  get map() { const own = settings.get('keys', {}); return Object.fromEntries(ACTIONS.map(([id, , k]) => [id, own[id] ?? k])) },
  /** Which action a key press means, if any. */
  of(e) { const k = plain(e.key), m = (this.now ??= this.map); return Object.keys(m).find((a) => m[a] === k) ?? null },
  name(id) { if (pads.on) return pads.name(id); if (id === 'menu') return 'Esc'; const k = (this.now ??= this.map)[id]; return k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k },
  /** Gives an action a new key. If something else had it, that takes the old one. False if the key is spoken for. */
  bind(id, key) {
    const k = plain(key)
    if (FIXED.includes(k)) return false
    const m = this.map, other = Object.keys(m).find((a) => m[a] === k && a !== id)
    if (other) m[other] = m[id]
    m[id] = k
    settings.set('keys', m)
    this.now = m
    options.set({})
    return true
  },
  reset() { settings.remove('keys'); this.now = null; options.set({}) },
}

/** The buttons of a controller, by their number in the browser's standard layout. They sit where an Xbox one has them. */
const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Press left stick', 'Press right stick', 'Up', 'Down', 'Left', 'Right']
const PADS = { use: 0, alt: 2, jump: 3, crouch: 1, run: 10, throw: 7, turn: 5, tip: 4, more: 15, call: 13, way: 12, goals: 8, photo: 14, view: 11, menu: 9 }
export const pads = {
  on: false, // true while the controller is what you are using
  get map() { return { ...PADS, ...options.s.pad } },
  of(i) { const m = this.map; return Object.keys(m).find((a) => m[a] === i) ?? null },
  name(id) { const i = this.map[id]; return i === undefined ? 'Left stick' : BUTTONS[i] ?? `${i + 1}` },
  /** Gives an action another button; whatever had it takes the old one. */
  bind(id, i) { const m = this.map, other = this.of(i); if (other && other !== id) m[other] = m[id]; m[id] = i; options.set({ pad: m }) },
}
