// The sounds of Chelleberry Cottage: recordings (CC0, listed in assets-src/sounds/SOURCES.md, packed by tools/sounds.mjs) over sounds made here from
// filtered noise. Until the recordings have loaded, or if they can't, the made ones carry on alone. No instruments and no notes: only rooms, water, wood, cloth and weather.
// The context is created after the first press or key. Sounds in the house have a place in it.

import { settings } from './storage'
import CLIPS from '../assets/snd/clips.json'
import packUrl from '../assets/snd/clips.mp3'
import { SOUNDS, TAKES } from './uiSounds'
import rainUrl from '../assets/snd/rain.mp3'
import fireUrl from '../assets/snd/fire.mp3'
import birdsUrl from '../assets/snd/birds.mp3'
import cricketsUrl from '../assets/snd/crickets.mp3'

const LOOPS = { rain: [rainUrl, 0.75], fire: [fireUrl, 0.9], birds: [birdsUrl, 0.55], crickets: [cricketsUrl, 0.35] }
// what each sound is made of: [recording, how loud, when, how fast]. `true` at the end keeps the made sound under it, for weight or for what the recording lacks.
const REC = {
  latch: [['shut', 0.55]], handle: [['latch', 0.4]], hinge: [['creak', 0.16, 0.05, 0.9], true], 'hinge-back': [['creak', 0.1, 0.05, 1.05], true],
  cupboard: [['latch', 0.34, 0, 1.35], ['creak', 0.1, 0.06, 1.45]], 'cupboard-shut': [['tapwood', 0.42, 0.5, 0.9], ['latch', 0.1, 0.53, 1.5]], drawer: [['tapwood', 0.25, 0.46], true], cutlery: [['tapwood', 0.25, 0.46], ['tin', 0.09, 0.14, 1.7], ['tin', 0.07, 0.29, 1.95], ['metal', 0.05, 0.45, 1.6], true], 'drawer-shut': [['knock', 0.4, 0.36], true],
  switch: [['click', 0.45, 0, 1.3]], lever: [['latch', 0.35], true], 'set-down': [['tapwood', 0.42]], knock: [['knock', 0.5]], pick: [['tapwood', 0.16, 0, 1.4], ['soft', 0.1, 0.02, 1.3]],
  // taking a thing up and putting it down sound like what it is made of: lighter and higher on the way up, with the table under it on the way down
  'pick:china': [['plate', 0.17, 0, 1.4]], 'set-down:china': [['plate', 0.26, 0, 1.08], ['tapwood', 0.22, 0.004, 0.85]], 'pick:glass': [['glass', 0.17, 0, 1.25]], 'set-down:glass': [['glass', 0.24], ['tapwood', 0.18, 0.004, 0.9]],
  'pick:metal': [['tin', 0.16, 0, 1.2]], 'set-down:metal': [['metal', 0.2, 0, 0.92], ['tapwood', 0.2, 0.005, 0.8]], 'pick:cloth': [['cloth', 0.28, 0, 1.12]], 'set-down:cloth': [['soft', 0.28, 0, 0.82], ['cloth', 0.12, 0.03]],
  'pick:paper': [['page', 0.26, 0, 1.1]], 'set-down:paper': [['book', 0.28, 0, 1.12]], 'pick:food': [['soft', 0.2, 0, 1.4]], 'set-down:food': [['soft', 0.26, 0, 1.05], ['tapwood', 0.1, 0.01, 0.8]], clink: [['plate', 0.45, 0, 1.12]], plate: [['plate', 0.5]], glass: [['glass', 0.4]],
  smash: [['smash', 0.6], ['glass', 0.3, 0.09, 0.9], ['plate', 0.25, 0.17, 1.3]], cloth: [['cloth', 0.42]], sit: [['cloth', 0.3], ['flop', 0.28, 0.1, 0.8]], springs: [['flop', 0.3, 0, 0.7], true], soft: [['soft', 0.22]], settle: [['cloth', 0.3], ['flop', 0.25, 0.2]], pat: [['soft', 0.16, 0, 1.15]], stir: [['tin', 0.06, 0, 2], ['tin', 0.05, 0.24, 2.15], ['tin', 0.06, 0.46, 1.95], ['tin', 0.04, 0.72, 2.1]], rubbish: [['page', 0.16, 0, 0.9], ['flop', 0.2, 0.06, 1.2]],
  paper: [['page', 0.4]], book: [['bookopen', 0.5]], 'book-shut': [['bookshut', 0.5]], 'book-down': [['book', 0.5]], log: [['thump', 0.45, 0, 0.85], true], chair: [['creak', 0.12, 0.1, 1.2], true], keys: [['coins', 0.4, 0.2, 1.15]],
  can: [['tin', 0.3]], 'can-down': [['tin', 0.4, 0, 0.85]], lid: [['pot', 0.3, 0.6]], 'lid-down': [['pot', 0.3]], bin: [['tin', 0.18, 0, 1.2]], 'bin-shut': [['tin', 0.3, 0.1]], chop: [['chop', 0.5], ['chop', 0.45, 0.24], ['chop', 0.5, 0.47]], slice: [['slice', 0.35]],
  crack: [['plate', 0.3, 0, 1.7], true], sip: [['slurp', 0.4, 0.05]], bite: [['crunch', 0.5]], munch: [['crunch', 0.28], ['crunch', 0.28, 0.75], ['crunch', 0.24, 1.5]], 'munch-one': [['crunch', 0.2, 0, 1.2]], purr: [['purr', 0.55]], pencil: [['pencil', 0.35]], thunder: [['thunder', 0.7]], knocking: [['knock', 0.5], ['knock', 0.45, 0.2], ['knock', 0.5, 0.4]],
  splash: [true], land: [['flop', 0.35, 0, 0.8], true], oven: [['latch', 0.2, 0, 0.8], ['creak', 0.08, 0.08, 0.75], ['metal', 0.2, 0.7, 0.7]], 'oven-shut': [['metal', 0.28, 0.08, 0.65], ['thump', 0.22, 0.09, 1.15], ['tin', 0.05, 0.16, 0.8]], fridge: [['soft', 0.4, 0, 0.8]], 'fridge-shut': [['soft', 0.5, 0.7, 0.7], ['thump', 0.14, 0.7, 0.8], ['glass', 0.05, 0.74, 1.1], ['glass', 0.03, 0.81, 1.3]], rustle: [['grass', 0.2, 0, 1.3], true], hit: [['tapwood', 0.4, 0, 1.2]],
}
const STEPS = { wood: ['wood', 0.5], rug: ['carpet', 0.5], tile: ['stone', 0.34], stone: ['stone', 0.42], grass: ['grass', 0.4] }

const VOICES = new Set(['meow', 'mew', 'trill', 'purr', 'bark', 'whine', 'pant', 'sniff', 'thump-foot'])
const DEFAULTS = { master: 0.65, sfx: 0.6, pets: 0.6, steps: 0.42, rain: 0.45, fire: 0.5, wind: 0.25, clock: 0.22, brown: 0.35, birds: 0.3, crickets: 0.25, ui: 0.6, muted: false }
// what they were before everything was made softer: a level still at one of these was never chosen, so it moves with the rest
const LOUD = { master: 0.7, sfx: 0.8, pets: 0.8, steps: 0.6, rain: 0.6, fire: 0.6, wind: 0.5, clock: 0.35, birds: 0.4, crickets: 0.4 }
const levels = ({ v, ...was } = {}) => ({ ...DEFAULTS, ...(v === 2 ? was : Object.fromEntries(Object.entries(was).filter(([k, x]) => x !== LOUD[k]))), v: 2 })
/** How each recording is voiced: how fast it runs (lower is deeper and heavier), where its top is rolled off in Hz, and how loud. The thin bright ones come down most. */
const TONE = { tin: [0.8, 3000, 0.7], metal: [0.78, 2800, 0.7], plate: [0.86, 3600, 0.75], glass: [0.9, 4400, 0.75], smash: [0.9, 4600, 0.7], pot: [0.84, 2800, 0.7], coins: [0.88, 4200, 0.6], latch: [0.86, 3000, 0.7], shut: [0.9, 2600, 0.75], click: [0.84, 3200, 0.65], creak: [0.84, 1900, 0.6], tapwood: [0.88, 2600, 0.8], knock: [0.9, 2400, 0.8], chop: [0.88, 2800, 0.75], slice: [0.92, 4200, 0.7], crunch: [0.88, 3600, 0.65], slurp: [0.92, 3800, 0.6], wood: [0.88, 2400, 0.85], thump: [0.92, 1600, 0.6], flop: [0.92, 2200, 0.75], stone: [0.88, 2600, 0.85], grass: [0.9, 4000, 0.8], page: [0.94, 5000, 0.75], cloth: [0.92, 4000, 0.8], pencil: [0.94, 4200, 0.7] }, PLAINLY = [0.94, 4200, 0.85]
const EXTRAS = ['rain', 'brown', 'birds', 'crickets'] // ones you can leave playing wherever you are
const FLOOR = { wood: [820, 0.06, 0.05, 150, 0.32], rug: [380, 0.03, 0.07, 95, 0.2], tile: [2000, 0.05, 0.03, 210, 0.2], stone: [1600, 0.05, 0.04, 170, 0.24], grass: [3000, 0.035, 0.13, 90, 0.08] }

class AudioEngine {
  constructor() {
    this.ctx = null
    this.levels = levels(settings.get('audio', {}))
    this.active = {}; this.air_ = {}; this.buffers = {}; this.listeners = new Set()
    document.addEventListener('visibilitychange', () => this.#onVisibility())
  }

  /* ---------- state ---------- */
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  #emit() { settings.set('audio', this.levels); this.listeners.forEach((fn) => fn(this.snapshot())) }
  snapshot() { return { ...this.levels, playing: Object.fromEntries(EXTRAS.map((n) => [n, Boolean(this.active[n])])) } }
  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return null
      this.ctx = new Ctx()
      this.master = this.ctx.createGain(); this.master.gain.value = 0; this.master.connect(this.ctx.destination)
      this.bus = {}
      for (const n of ['sfx', 'pets', 'steps', 'rain', 'fire', 'wind', 'clock', 'brown', 'birds', 'crickets']) {
        const g = (this.bus[n] = this.ctx.createGain())
        g.gain.value = this.levels[n]
        g.connect(this.master)
      }
      // every short sound goes through one small desk: a little more body, less hiss, never a sudden peak. Then the room answers it
      const low = this.#filter('lowshelf', 200), high = this.#filter('highshelf', 3600), even = this.ctx.createDynamicsCompressor(); low.gain.value = 3.5; high.gain.value = -7
      even.threshold.value = -28; even.knee.value = 24; even.ratio.value = 2.5; even.attack.value = 0.008; even.release.value = 0.35 // slow to let go, or a row of small sounds pumps
      this.desk = low; const calm = this.ctx.createGain(); calm.gain.value = 0.62 // the compressor lifts everything back up by itself; this takes that off again
      low.connect(high).connect(even).connect(calm).connect(this.master); this.rooms = {}
      for (const [n, sec, dark] of [['room', 0.42, 2600], ['tiles', 1.1, 5200]]) { const c = this.ctx.createConvolver(), g = this.ctx.createGain(); c.buffer = this.#echo(sec, dark); g.gain.value = 0; calm.connect(c).connect(g).connect(this.master); this.rooms[n] = g }
      for (const n of ['sfx', 'pets', 'steps']) { this.bus[n].disconnect(); this.bus[n].connect(this.desk) }
      this.bus.ui = this.ctx.createGain(); this.bus.ui.connect(this.master) // the menu's sounds come already balanced, so they pass the desk by
      this.#applyLevels()
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    this.#load()
    return this.ctx
  }
  /** What a room gives back: noise that dies away, duller as it goes. */
  #echo(sec, dark) {
    const { sampleRate: s } = this.ctx, n = Math.floor(sec * s), b = this.ctx.createBuffer(2, n, s)
    for (const ch of [0, 1]) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = 1 - Math.exp((-6.283 * dark * (1 - 0.75 * t)) / s); y += k * (Math.random() * 2 - 1 - y); d[i] = i < 0.006 * s ? 0 : y * Math.pow(1 - t, 3) } }
    return b
  }
  /** Where you stand: tiles ring, a furnished room hardly does, and outdoors nothing comes back. */
  stand(place) { if (!this.rooms || this.place === place) return; this.place = place; const t = this.ctx.currentTime, wet = { bath: [0, 0.34], hall: [0.2, 0.05], kitchen: [0.16, 0.07], living: [0.14, 0] }[place] ?? [0, 0]; this.rooms.room.gain.setTargetAtTime(wet[0], t, 0.25); this.rooms.tiles.gain.setTargetAtTime(wet[1], t, 0.25) }
  #applyLevels() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.levels.muted ? 0 : this.levels.master, t, 0.08)
    for (const [n, g] of Object.entries(this.bus)) g.gain.setTargetAtTime(this.levels[n] * (n === 'ui' ? 1.6 : 1), t, 0.1)
  }
  setLevel(name, value) { this.levels[name] = value; this.#applyLevels(); this.#emit() }
  reset() { this.levels = levels(); this.stopAllAmbient(); this.#applyLevels(); this.#emit() }
  toggleMute() { this.levels.muted = !this.levels.muted; this.#applyLevels(); this.#emit() }
  #onVisibility() {
    if (!this.ctx) return
    // something you chose to leave on keeps going in the background; the house itself goes quiet
    if (document.hidden) { this.air({}); if (!Object.keys(this.active).length) setTimeout(() => document.hidden && this.ctx.suspend().catch(() => {}), 600) }
    else this.ctx.resume().catch(() => {})
  }

  /* ---------- recordings ---------- */
  async #fetch(url) { const r = await fetch(url); return this.ctx.decodeAudioData(await r.arrayBuffer()) }
  /** The short ones, all in one piece. Its first blip says where counting starts. */
  async #load() {
    if (this.pack !== undefined) return; this.pack = null
    try { const b = await this.#fetch(packUrl), d = b.getChannelData(0); let i = 0; while (i < 20000 && Math.abs(d[i]) < 0.12) i++; this.mark = i < 20000 ? i / b.sampleRate : 0.05; this.pack = b } catch { /* the made sounds do */ }
  }
  #clip(out, name, gain = 1, when = 0, rate = 1) {
    const list = CLIPS[name]; let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === this.last?.[name]) i = (i + 1) % list.length; (this.last ??= {})[name] = i // never the same one twice running
    const [at, len] = list[i], [slow, top, soft] = TONE[name] ?? PLAINLY, s = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.#filter('lowpass', top * (0.9 + Math.random() * 0.25), 0.4), v = gain * soft * (0.88 + Math.random() * 0.24), run = rate * slow * (0.95 + Math.random() * 0.1), t = this.ctx.currentTime + when, end = t + len / run, out_ = Math.min(0.09, (len / run) * 0.45); s.buffer = this.pack; s.playbackRate.value = run; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.setValueAtTime(v, end - out_); g.gain.linearRampToValueAtTime(0, end) // eased in and out: a recording cut off dead is what sounds choppy // no two alike: higher or lower, brighter or duller, nearer or further
    s.connect(f).connect(g).connect(out); s.start(t, this.mark + at, len); s.onended = () => [s, f, g].forEach((n) => n.disconnect())
  }

  /** A menu sound. Its takes come round in turn, and one asked for again at once is let be. */
  #ui(name) {
    const parts = SOUNDS[name], now = performance.now(), said = (this.said ??= {})
    if (!parts || !this.pack || now - (said[name]?.at ?? -1e3) < (name === 'slide' ? 120 : 70)) return
    const turn = (said[name]?.turn ?? 0) + 1 + Math.floor(Math.random() * 2), sp = 0.97 + Math.random() * 0.06, t = this.ctx.currentTime + 0.005; said[name] = { at: now, turn }
    for (const [n, gain, when, speed, top, fade = 0.003, longest] of parts) {
      const ok = TAKES[n].map((x, j) => [...x, j]).filter((x) => x[0]), [level, skip, j] = ok[turn % ok.length], [at, long] = CLIPS[n][j], s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain()
      const rate = speed * sp, len = (long - skip) / rate, d = Math.min(len, longest ?? 9), a = t + when
      f.frequency.value = top; f.Q.value = -3; s.buffer = this.pack; s.playbackRate.value = rate
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(gain * level, a + fade); if (d < len) { g.gain.setValueAtTime(gain * level, a + d - 0.03); g.gain.linearRampToValueAtTime(0, a + d) }
      s.connect(f).connect(g).connect(this.bus.ui); s.start(a, at + skip, d * rate); s.onended = () => [s, f, g].forEach((x) => x.disconnect())
    }
  }

  /** The press of a button: a soft little squash, made from a handful of numbers (ZzFX). */
  async squish() {
    if (this.levels.muted || !this.ensure() || document.hidden) return
    this.zz ??= import('zzfx').then(({ ZZFX }) => { ZZFX.audioContext?.close?.(); // it opens one of its own, which is not used
      const d = ZZFX.buildSamples(0.5, 0.04, 190, 0.008, 0.012, 0.07, 0, 1.4, -6), b = this.ctx.createBuffer(1, d.length, ZZFX.sampleRate); b.getChannelData(0).set(d); return b })
    const s = this.ctx.createBufferSource(); s.buffer = await this.zz; s.playbackRate.value = 0.94 + Math.random() * 0.12
    s.connect(this.bus.ui); s.start(); s.onended = () => s.disconnect()
  }

  /* ---------- building blocks ---------- */
  #noise(kind) {
    if (this.buffers[kind]) return this.buffers[kind]
    const ctx = this.ctx, len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0)
    let last = 0, b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 }
      else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18 } else d[i] = w
    }
    // fold the end into the start so the loop has no seam
    const f = Math.floor(ctx.sampleRate * 0.1); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[len - f + i] * (1 - k) }
    return (this.buffers[kind] = buf)
  }
  #filter(type, freq, q = 0.7) { const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f }
  /** A click, tap, drop or crackle. */
  #tick(out, freq, peak, decay, when = 0, q = 1.2) {
    const ctx = this.ctx, t = ctx.currentTime + when, src = ctx.createBufferSource(), bp = this.#filter('bandpass', freq * (0.93 + Math.random() * 0.14), q), g = ctx.createGain()
    src.buffer = this.#noise('white')
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * 0.8, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + decay * 1.5 + 0.02)
    src.connect(bp).connect(g).connect(out); src.start(t, Math.random() * 2, decay * 1.5 + 0.06)
    src.onended = () => [src, bp, g].forEach((n) => n.disconnect())
  }
  /** Weight: something heavy landing. Low noise with no pitch to it. */
  #thud(out, freq, peak, decay = 0.12, when = 0) {
    const ctx = this.ctx, t = ctx.currentTime + when, src = ctx.createBufferSource(), lp = this.#filter('lowpass', freq, 0.6), g = ctx.createGain()
    src.buffer = this.#noise('brown')
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + decay * 1.3)
    src.connect(lp).connect(g).connect(out); src.start(t, Math.random() * 3, decay * 1.3 + 0.05)
    src.onended = () => [src, lp, g].forEach((n) => n.disconnect())
  }
  /** Air, water or cloth, moving from one colour to another. */
  #swell(out, dur, { from = 600, to = 1800, q = 0.8, gain = 0.25, when = 0, kind = 'pink', type = 'bandpass', attack = Math.min(0.3, dur / 3) } = {}) {
    const ctx = this.ctx, t = ctx.currentTime + when, src = ctx.createBufferSource(), f = this.#filter(type, from, q), g = ctx.createGain()
    src.buffer = this.#noise(kind); src.loop = true
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setValueAtTime(gain, t + Math.max(attack, dur * 0.7)); g.gain.linearRampToValueAtTime(0, t + dur)
    src.connect(f).connect(g).connect(out); src.start(t, Math.random() * 3); src.stop(t + dur + 0.05)
    src.onended = () => [src, f, g].forEach((n) => n.disconnect())
  }
  /** A small animal's voice: a buzzing throat, and a mouth that opens and shuts. pitch and mouth: [when, Hz], [when, Hz, Hz] with when from 0 to 1. */
  #voice(out, dur, { pitch, mouth, gain = 0.2, breath = 0.1, when = 0, attack = 0.05 }) {
    const ctx = this.ctx, t = ctx.currentTime + when, o = ctx.createOscillator(), n = ctx.createBufferSource(), nb = ctx.createGain(), g = ctx.createGain(), f = [0, 1].map(() => this.#filter('bandpass', 800, 3.2)), lp = this.#filter('lowpass', 5200, 0.4), all = [o, n, nb, g, ...f, lp]
    o.type = 'sawtooth'; n.buffer = this.#noise('pink'); n.loop = true; nb.gain.value = breath
    pitch.forEach(([k, hz], i) => (i ? o.frequency.exponentialRampToValueAtTime(hz, t + k * dur) : o.frequency.setValueAtTime(hz, t)))
    f.forEach((q, j) => { mouth.forEach((m, i) => (i ? q.frequency.exponentialRampToValueAtTime(m[j + 1], t + m[0] * dur) : q.frequency.setValueAtTime(m[j + 1], t))); o.connect(q); nb.connect(q); q.connect(lp) }); n.connect(nb)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setValueAtTime(gain, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0005, t + dur)
    lp.connect(g).connect(out); o.start(t); n.start(t, Math.random() * 3); o.stop(t + dur + 0.02); n.stop(t + dur + 0.02); o.onended = () => all.forEach((q) => q.disconnect())
  }
  /** Old wood or a dry hinge: it catches and slips, never evenly. */
  #creak(out, dur, freq, gain) {
    let t = 0.02
    while (t < dur) {
      const k = t / dur
      this.#tick(out, freq * (0.8 + Math.random() * 0.5), gain * Math.sin(Math.PI * Math.min(1, k + 0.15)) * (0.4 + Math.random() * 0.6), 0.016, t, 5)
      t += 0.012 + Math.random() * 0.05 * (1.3 - k)
    }
  }

  /* ---------- things that go on ---------- */
  #source(name, out) { // `out` may be put behind the recording
    const ctx = this.ctx, nodes = [], timers = new Set()
    let on = true
    const run = (kind, chain, gain) => {
      const s = ctx.createBufferSource(), g = ctx.createGain()
      s.buffer = this.#noise(kind)
      s.loop = true
      g.gain.value = gain
      let n = s
      for (const f of chain) n = n.connect(f)
      n.connect(g).connect(out)
      s.start(0, Math.random() * 3)
      nodes.push(s, g, ...chain)
      return g
    }
    const again = (fn, lo, hi) => { const go = () => { if (!on) return; fn(); const id = setTimeout(() => { timers.delete(id); go() }, lo + Math.random() * (hi - lo)); timers.add(id) }; go() }
    const F = (a, b, c) => this.#filter(a, b, c), drift = (p, amt, lo, hi, slow = 1.6) => again(() => p.setTargetAtTime(amt[0] + Math.random() * (amt[1] - amt[0]), ctx.currentTime, slow), lo, hi)
    if (LOOPS[name]) { // the recording takes over from the made one as soon as it is here
      const [url, vol] = LOOPS[name], made = ctx.createGain(); made.connect(out); const real = out; out = made; nodes.push(made)
      ;(this.loops_ ??= {})[name] ??= this.#fetch(url).catch(() => null)
      this.loops_[name].then((b) => {
        if (!on || !b) return
        const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, len = CLIPS['~' + name]; s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + len
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 1.2); made.gain.setValueAtTime(1, t); made.gain.linearRampToValueAtTime(name === 'fire' ? 0.3 : 0, t + 1.2)
        s.connect(g).connect(real); s.start(0, 0.2 + Math.random() * len); nodes.push(s, g)
      })
    }
    if (name === 'rain') {
      const g = run('pink', [F('highpass', 450), F('lowpass', 7200)], 0.55)
      drift(g.gain, [0.42, 0.66], 1800, 5200)
      again(() => this.#tick(out, 2400 + Math.random() * 2600, 0.04 + Math.random() * 0.05, 0.03), 50, 260)
    }
    else if (name === 'wind') {
      // low, slow air with no hiss in it: it leans and eases off over many seconds, it never gusts
      const f = F('lowpass', 260, 0.3), g = run('pink', [f, F('highpass', 70)], 0.3)
      drift(g.gain, [0.2, 0.42], 5000, 11000, 4)
      drift(f.frequency, [190, 360], 5000, 11000, 4)
    }
    else if (name === 'waves') {
      const f = F('lowpass', 700), g = run('pink', [f], 0.3), h = run('white', [F('bandpass', 2600, 0.4)], 0.02)
      drift(g.gain, [0.14, 0.75], 2600, 6200)
      drift(f.frequency, [380, 1700], 2600, 6200)
      drift(h.gain, [0.004, 0.05], 2600, 6200)
    }
    else if (name === 'drips') again(() => {
      this.#tick(out, 700 + Math.random() * 2600, 0.12 + Math.random() * 0.16, 0.05, 0, 3)
      if (Math.random() < 0.3) this.#thud(out, 500, 0.1, 0.05, 0.03)
    }, 160, 1900)
    else if (name === 'fire') {
      run('brown', [F('lowpass', 380)], 0.6)
      again(() => {
        const n = Math.random() < 0.2 ? 3 : 1
        for (let i = 0; i < n; i++) this.#tick(out, 1700 + Math.random() * 4000, 0.1 + Math.random() * 0.24, 0.012 + Math.random() * 0.02, i * (0.02 + Math.random() * 0.03))
      }, 60, 480)
    }
    else if (name === 'brown') run('brown', [F('lowpass', 900)], 0.9)
    else if (name === 'water') {
      run('pink', [F('bandpass', 900, 0.5)], 0.19)
      run('pink', [F('bandpass', 2400, 0.6)], 0.05)
      again(() => this.#tick(out, 380 + Math.random() * 600, 0.04, 0.1, 0, 3), 60, 160)
    }
    else if (name === 'dispense') { // a thin stream into a glass, and over it the big bottle breathing in: round bubbles, each a little higher as it climbs
      run('pink', [F('bandpass', 1900, 1.1)], 0.32); again(() => this.#tick(out, 700 + Math.random() * 1000, 0.035, 0.1, 0, 5), 50, 130)
      again(() => { const f = 150 + Math.random() * 90, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) this.#tick(out, f * (1 + i * 0.22), 0.4 - i * 0.07, 0.22, i * (0.07 + Math.random() * 0.035), 7) }, 260, 620)
    }
    else if (name === 'shower') { run('pink', [F('bandpass', 2300, 0.5)], 0.17); run('pink', [F('bandpass', 700, 0.6)], 0.17) }
    else if (name === 'gas') { run('pink', [F('bandpass', 760, 0.5)], 0.07); run('brown', [F('lowpass', 300)], 0.12) }
    else if (name === 'sizzle') { run('pink', [F('bandpass', 3600, 0.5)], 0.06); again(() => this.#tick(out, 1800 + Math.random() * 2400, 0.03 + Math.random() * 0.05, 0.022), 40, 170) }
    else if (name === 'simmer') { run('brown', [F('lowpass', 420)], 0.2); again(() => this.#tick(out, 240 + Math.random() * 420, 0.14, 0.06, 0, 3), 40, 150) }
    else if (name === 'spray') run('pink', [F('bandpass', 3000, 0.6)], 0.16)
    else if (name === 'drain') { run('brown', [F('bandpass', 260, 0.9)], 0.7); again(() => this.#tick(out, 220 + Math.random() * 380, 0.35, 0.07, 0, 4), 50, 190) }
    else if (name === 'falls') { run('white', [F('bandpass', 1500, 0.35)], 0.16); run('brown', [F('lowpass', 500)], 0.35) }
    else if (name === 'deep') { drift(run('brown', [F('lowpass', 170)], 0.55).gain, [0.35, 0.6], 2500, 6000); again(() => this.#tick(out, 420 + Math.random() * 700, 0.1, 0.05, 0, 5), 900, 4200) }
    else if (name === 'rails') { drift(run('brown', [F('lowpass', 230)], 0.55).gain, [0.45, 0.65], 1500, 4000); run('pink', [F('bandpass', 900, 0.5)], 0.03) }
    else if (name === 'washer') { run('brown', [F('lowpass', 190)], 0.55); run('pink', [F('bandpass', 620, 0.7)], 0.07); again(() => this.#swell(out, 0.5, { from: 420, to: 900, q: 0.6, gain: 0.3, attack: 0.2 }), 700, 1500) }
    else if (name === 'fan') { run('brown', [F('lowpass', 240)], 0.3); run('pink', [F('bandpass', 700, 0.6)], 0.05) }
    else if (name === 'microwave') { run('brown', [F('bandpass', 140, 0.6)], 0.42); run('pink', [F('bandpass', 420, 0.5)], 0.04) }
    else if (name === 'birds' || name === 'crickets') {
      const g = run('pink', [F('lowpass', name === 'birds' ? 700 : 420)], 0.12); g.gain.value = 0.12
      if (name === 'birds') again(() => {
        const n = 1 + Math.floor(Math.random() * 3), far = 0.3 + Math.random() * 0.7
        let t = 0
        for (let i = 0; i < n; i++) {
          const a = 2300 + Math.random() * 2200
          this.#swell(out, 0.06 + Math.random() * 0.09, { from: a, to: a * (0.7 + Math.random() * 0.7), q: 22, gain: 0.6 * far, when: t, kind: 'white', attack: 0.012 })
          t += 0.1 + Math.random() * 0.22
        }
      }, 1100, 5200)
      else again(() => { for (let i = 0; i < 3; i++) this.#tick(out, 4300, 0.09, 0.03, i * 0.055, 14) }, 420, 1100)
    }
    return () => { on = false; timers.forEach(clearTimeout); nodes.forEach((n) => { try { n.stop?.() } catch { /* never started */ } n.disconnect() }) }
  }
  #open(name, bus) {
    const ctx = this.ctx, lp = this.#filter('lowpass', 18000, 0.3), g = ctx.createGain(), p = ctx.createStereoPanner?.() ?? ctx.createGain()
    g.gain.value = 0; lp.connect(g).connect(p).connect(bus)
    return { name, lp, g, p, stop: this.#source(name, lp) }
  }
  #close(e) { e.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.32); setTimeout(() => { e.stop(); [e.lp, e.g, e.p].forEach((n) => n.disconnect()) }, 1900) }
  #set(e, { gain = 1, pan = 0, muffle = 0 }, k = 0.18) {
    const t = this.ctx.currentTime
    e.g.gain.setTargetAtTime(gain, t, k)
    e.lp.frequency.setTargetAtTime(18000 * Math.pow(0.02, muffle), t, k)
    e.p.pan?.setTargetAtTime(pan, t, k)
  }

  /** What the house sounds like from where you are standing: { id: { name, gain, pan, muffle } }. */
  air(want) {
    if (!this.ctx || (this.levels.muted && !Object.keys(this.air_).length)) return
    if (this.levels.muted) want = {}
    for (const [id, e] of Object.entries(this.air_)) if (!want[id] || want[id].name !== e.name || want[id].gain < 0.004) { this.#close(e); delete this.air_[id] }
    for (const [id, w] of Object.entries(want)) { if (w.gain < 0.004) continue; this.#set((this.air_[id] ??= this.#open(w.name, this.bus[w.name === 'drips' ? 'rain' : w.name] ?? this.bus.sfx)), w) }
  }
  toggleAmbient(name, on = !this.active[name]) { on ? this.startAmbient(name) : this.stopAmbient(name) }
  startAmbient(name) { if (this.active[name] || !this.ensure()) return; const e = (this.active[name] = this.#open(name, this.bus[name])); this.#set(e, {}, 0.6); this.#emit() }
  stopAmbient(name) { const e = this.active[name]; if (!e) return; delete this.active[name]; this.#close(e); this.#emit() }
  stopAllAmbient() { EXTRAS.forEach((n) => this.stopAmbient(n)); this.air({}) }

  /* ---------- one at a time ---------- */
  play(name, o = {}) {
    if (this.levels.muted || !(name === 'tick' || name === 'step' ? this.ctx : this.ensure()) || document.hidden) return
    if (name.startsWith('ui-')) return this.#ui(name.slice(3))
    this.heard = performance.now()
    const ctx = this.ctx, bus = this.bus[name === 'step' ? 'steps' : name === 'tick' ? 'clock' : VOICES.has(name) ? 'pets' : 'sfx'], g = ctx.createGain()
    let out = g, end = g
    g.gain.value = o.gain ?? 1
    if (o.muffle) end = end.connect(this.#filter('lowpass', 18000 * Math.pow(0.02, o.muffle), 0.3))
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; end = end.connect(p) }
    end.connect(bus)
    if (name !== 'step' && name !== 'tick') { // ten at once is plenty: past that the oldest fades out
      this.live = (this.live ?? []).filter((v) => v.till > ctx.currentTime); this.live.push({ g, till: ctx.currentTime + (o.dur ?? 1.2) })
      if (this.live.length > 10) this.live.shift().g.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
    }
    setTimeout(() => { g.disconnect(); end.disconnect() }, ((o.dur ?? 0) + 6) * 1000)
    const T = (...a) => this.#tick(out, ...a), H = (...a) => this.#thud(out, ...a), S = (...a) => this.#swell(out, ...a), r = (a, b) => a + Math.random() * (b - a), d = o.dur
    if (this.pack) {
      const st = (name === 'step' || name === 'land') && (STEPS[o.on] ?? STEPS.wood); if (st) this.#clip(out, st[0], st[1] * (name === 'land' ? 1.5 : 1))
      const rec = REC[`${name}:${o.of}`] ?? REC[name]; if (rec) { for (const c of rec) if (c !== true) this.#clip(out, ...c); if (rec.at(-1) !== true) return }
      if (st) g.gain.value *= 0.8
    }
    switch (name) {
      case 'step': {
        if (this.pack && !(o.wet > 0.08)) { const [, , , w, v] = FLOOR[o.on] ?? FLOOR.wood; H(w, v * 0.5, 0.1); break }
        const [f, p, l, w, v] = FLOOR[o.on] ?? FLOOR.wood
        T(f * r(0.88, 1.12), p * r(0.7, 1.2), l)
        H(w * r(0.9, 1.1), v * r(0.75, 1.1), 0.1)
        if (o.wet > 0.08) { S(0.09, { from: r(1500, 2300), to: r(700, 1100), q: 0.9, gain: 0.07 * o.wet, attack: 0.012 }); T(r(1700, 3000), 0.05 * o.wet, 0.03, 0.05, 3) }
        break
      }
      case 'land': { const [f, p, , w, v] = FLOOR[o.on] ?? FLOOR.wood; H(w * 0.8, v * 1.7, 0.16); T(f * 0.8, p, 0.05); H(w, v * 0.8, 0.1, 0.035); break }
      case 'tick': T(3200, 0.09, 0.008, 0, 6); T(1500, 0.05, 0.012, 0.004, 3); break
      case 'springs': H(120, 0.2 * (o.gain ?? 1), 0.2); T(420, 0.09, 0.12, 0.02); S(0.16, { from: 900, to: 500, q: 0.8, gain: 0.05 }); break
      case 'soft': T(1100, 0.05, 0.02); H(260, 0.08, 0.05); break
      case 'handle': T(1900, 0.14, 0.018); T(900, 0.1, 0.03, 0.05); S(0.13, { from: 1400, to: 900, gain: 0.03, when: 0.02, attack: 0.02 }); break
      case 'hinge': this.#creak(out, 0.95, 620, 0.05); S(1.0, { from: 240, to: 420, q: 0.7, gain: 0.05 }); break
      case 'hinge-back': this.#creak(out, 0.6, 520, 0.035); S(0.85, { from: 380, to: 220, q: 0.7, gain: 0.05 }); break
      case 'latch': H(170, 0.6, 0.16); T(1500, 0.16, 0.02); T(2300, 0.1, 0.016, 0.045); break
      case 'glass-door': S(0.5, { from: 500, to: 800, q: 0.7, gain: 0.03 }); T(2600, 0.08, 0.02, 0.42); H(220, 0.2, 0.08, 0.42); break
      case 'cupboard': T(1300, 0.08, 0.02); this.#creak(out, 0.35, 700, 0.022); break
      case 'cupboard-shut': S(0.3, { from: 500, to: 350, gain: 0.02 }); H(240, 0.4, 0.09, 0.55); T(1100, 0.1, 0.02, 0.55); break
      case 'drawer': case 'cutlery': S(0.5, { from: 360, to: 620, q: 0.8, gain: 0.1, kind: 'brown', type: 'lowpass' }); H(260, 0.16, 0.07, 0.48); if (name === 'cutlery') for (let i = 0; i < 9; i++) T(r(3200, 6200), r(0.02, 0.07), r(0.02, 0.05), r(0.1, 0.62), 7); break
      case 'drawer-shut': S(0.4, { from: 560, to: 340, q: 0.8, gain: 0.1, kind: 'brown', type: 'lowpass' }); H(210, 0.45, 0.1, 0.4); break
      case 'switch': T(2100, 0.2, 0.012); T(1200, 0.12, 0.016, 0.012); break
      case 'crush': S(1.15, { from: 210, to: 300, q: 0.7, gain: 0.34, kind: 'brown', attack: 0.12 }); for (let i = 0; i < 24; i++) T(r(600, 1500), r(0.04, 0.09), 0.035, 0.08 + i * 0.042 + r(0, 0.02), 2); break
      case 'crushed': for (let i = 0; i < 12; i++) T(r(1300, 2300), r(0.04, 0.09), 0.03, i * 0.022 + r(0, 0.02), 3); break
      case 'whirr': S(2.9, { from: 150, to: 240, q: 1.2, gain: 0.26, kind: 'brown', attack: 0.45 }); S(2.7, { from: 420, to: 520, q: 1.6, gain: 0.05, kind: 'brown', attack: 0.6 }); break
      case 'cubes': for (let i = 0; i < 4; i++) { T(r(1200, 1700), 0.11, 0.05, i * 0.07 + r(0, 0.02), 6); H(330, 0.1, 0.05, i * 0.07) } break
      case 'lever': T(1400, 0.16, 0.03); S(0.16, { from: 900, to: 500, gain: 0.05, attack: 0.02 }); H(240, 0.2, 0.06, 0.16); break
      case 'pop': T(1700, 0.24, 0.02); H(320, 0.3, 0.07); T(2600, 0.06, 0.05, 0.04); break
      case 'tap': S(0.2, { from: 1500, to: 2100, q: 2, gain: 0.03, attack: 0.03 }); T(1700, 0.06, 0.02); break
      case 'drip': for (let i = 0; i < 3; i++) T(620 - i * 40, 0.07, 0.05, 0.3 + i * 0.4, 3); break
      case 'spit': S(0.16, { from: 2600, to: 900, q: 0.8, gain: 0.16, kind: 'white', attack: 0.01 }); S(0.5, { from: 1500, to: 600, q: 0.6, gain: 0.09, when: 0.3 }); break
      case 'pump': S(0.22, { from: 700, to: 1100, q: 1.5, gain: 0.07, attack: 0.03 }); T(1000, 0.08, 0.02, 0.24); break
      case 'lather': for (let i = 0; i < (d ?? 2) * 3; i++) S(0.24, { from: r(1500, 2300), to: r(1200, 2600), q: 0.6, gain: r(0.02, 0.05), when: i * 0.31 + r(0, 0.07), kind: 'white', attack: 0.08 }); break
      case 'brush': for (let i = 0; i < 13; i++) S(0.12, { from: 3200, to: 4300, q: 0.7, gain: r(0.02, 0.04), when: 1.4 + i * 0.13 + r(0, 0.02), kind: 'white', attack: 0.03 }); break
      case 'wipe': for (let i = 0; i < 4; i++) S(0.3, { from: 1700, to: 2700, q: 1.6, gain: 0.04, when: i * 0.35, attack: 0.1 }); break
      case 'wipe-short': S(0.24, { from: 1700 + Math.random() * 500, to: 2500, q: 1.8, gain: 0.025, attack: 0.08 }); break
      case 'lid': H(300, 0.2, 0.07, 0.62); T(900, 0.05, 0.02, 0.62); break
      case 'nibble': S(0.1, { from: 1100, to: 500, q: 1, gain: 0.12, kind: 'pink', attack: 0.015 }); T(900, 0.05, 0.03, 0.04); break
      case 'beep': this.#voice(out, 0.4, { pitch: [[0, 1250], [1, 1250]], mouth: [[0, 1250, 2500], [1, 1250, 2500]], gain: 0.1, breath: 0, attack: 0.006 }); break
      case 'gulp': S(0.7, { from: 520, to: 120, q: 3, gain: 0.26, attack: 0.05 }); for (let i = 0; i < 7; i++) T(r(150, 380), 0.13, 0.07, 0.12 + i * r(0.06, 0.12), 4); S(4.6, { from: 900, to: 1500, q: 0.8, gain: 0.05, when: 0.7, attack: 0.6 }); break
      case 'flush': T(1200, 0.1, 0.02); S(3.4, { from: 1200, to: 240, q: 0.6, gain: 0.2, when: 0.08, attack: 0.25 }); for (let i = 0; i < 12; i++) T(r(220, 520), 0.16, 0.06, 1.6 + i * r(0.09, 0.14), 4); break
      case 'fridge': T(900, 0.05, 0.03); H(200, 0.3, 0.09); S(0.4, { from: 300, to: 500, gain: 0.03, when: 0.05 }); break
      case 'fridge-shut': H(150, 0.5, 0.13, 0.7); for (let i = 0; i < 3; i++) T(r(3500, 5200), 0.03, 0.05, 0.72 + i * 0.03, 8); break
      case 'oven': T(1500, 0.08, 0.02); this.#creak(out, 0.5, 900, 0.02); H(190, 0.35, 0.12, 0.72); break
      case 'oven-shut': H(180, 0.45, 0.12, d ? 0 : 0.1); T(1300, 0.12, 0.02, 0.1); break
      case 'hob': for (let i = 0; i < 4; i++) T(4200, 0.13, 0.006, i * 0.085 + r(0, 0.02)); S(0.5, { from: 320, to: 700, gain: 0.12, when: 0.36, attack: 0.05 }); break
      case 'match': S(0.16, { from: 2600, to: 5200, q: 0.7, gain: 0.16, kind: 'white', attack: 0.02 }); S(0.7, { from: 4200, to: 900, q: 0.5, gain: 0.12, kind: 'white', when: 0.15, attack: 0.03 }); break
      case 'tick-off': S(0.09, { from: 2600, to: 3600, q: 0.8, gain: 0.09, kind: 'white' }); S(0.12, { from: 3400, to: 2200, q: 0.8, gain: 0.08, kind: 'white', when: 0.1 }); H(420, 0.12, 0.05, 0.1); break
      case 'done': S(0.5, { from: 700, to: 3000, q: 0.5, gain: 0.07, kind: 'white', attack: 0.2 }); H(330, 0.3, 0.09, 0.32); T(2300, 0.12, 0.05, 0.32, 5); break
      case 'puff': S(0.26, { from: 1500, to: 480, q: 0.6, gain: 0.13, kind: 'white', attack: 0.03 }); break
      case 'light-fire': S(0.35, { from: 3000, to: 5200, gain: 0.08, kind: 'white', attack: 0.02 }); S(1.6, { from: 200, to: 600, gain: 0.16, when: 0.5, kind: 'brown', type: 'lowpass' }); break
      case 'embers': S(1.8, { from: 700, to: 160, gain: 0.12, kind: 'brown', type: 'lowpass' }); for (let i = 0; i < 5; i++) T(r(1500, 3600), 0.08, 0.02, r(0.1, 1.5)); break
      case 'log': H(210, 0.6, 0.14); T(700, 0.16, 0.05); for (let i = 0; i < 12; i++) T(r(1500, 5000), r(0.06, 0.2), 0.02, r(0.05, 0.9)); break
      case 'keys': for (let i = 0; i < 9; i++) T(r(3600, 7400), r(0.05, 0.14), r(0.02, 0.06), 0.25 + i * r(0.015, 0.04), 9); H(330, 0.12, 0.05, 0.3); break
      case 'chair': S(0.55, { from: 300, to: 460, q: 1.4, gain: 0.14, kind: 'brown', type: 'bandpass' }); T(600, 0.05, 0.05, 0.5); break
      case 'sit': S(0.7, { from: 700, to: 260, q: 0.6, gain: 0.09, attack: 0.08 }); H(120, 0.3, 0.2, 0.12); break
      case 'paper': S(0.28, { from: 2500, to: 4200, q: 0.6, gain: 0.07, kind: 'white' }); T(3400, 0.03, 0.03, 0.2); break
      case 'knock': case 'set-down': H(260, 0.4, 0.08); T(1200, 0.09, 0.03); break
      case 'pick': T(1500, 0.1, 0.03); T(2600, 0.05, 0.06, 0.05); break
      case 'can': T(1300, 0.12, 0.05, 0, 4); H(260, 0.2, 0.08); S(0.4, { from: 500, to: 900, q: 1, gain: 0.05, when: 0.08 }); break
      case 'can-down': H(230, 0.4, 0.1); T(1100, 0.14, 0.06, 0, 4); S(0.5, { from: 800, to: 450, q: 1, gain: 0.05, when: 0.04 }); break
      case 'cloth': S(0.34, { from: 700, to: 1900, q: 0.5, gain: 0.09, attack: 0.08 }); S(0.2, { from: 1500, to: 800, q: 0.6, gain: 0.05, when: 0.2, attack: 0.05 }); break
      case 'bin': T(900, 0.1, 0.03, 0, 3); S(0.16, { from: 500, to: 900, gain: 0.04, attack: 0.03 }); break
      case 'bin-shut': T(1200, 0.14, 0.04, 0.1, 4); H(260, 0.3, 0.08, 0.1); break
      case 'rubbish': S(0.3, { from: 1800, to: 3200, q: 0.6, gain: 0.08, kind: 'white', attack: 0.03 }); H(180, 0.4, 0.12, 0.05); T(1400, 0.08, 0.04, 0.1); break
      case 'squeak': S(0.13, { from: 1500, to: 2500, q: 14, gain: 0.5, attack: 0.02 }); S(0.16, { from: 2300, to: 1300, q: 14, gain: 0.32, when: 0.17, attack: 0.03 }); break // the rubber duck
      case 'squirt': S(0.16, { from: 5200, to: 3800, q: 0.6, gain: 0.12, kind: 'white', attack: 0.02 }); T(1500, 0.06, 0.02); break
      case 'mop': S(0.4, { from: 900, to: 1500, q: 0.7, gain: 0.08, attack: 0.12 }); break
      case 'sweep': S(0.34, { from: 2300, to: 3400, q: 0.6, gain: 0.07, kind: 'white', attack: 0.1 }); break
      case 'knit': T(r(2100, 3300), 0.05, 0.012, 0, 4); S(0.1, { from: 1500, to: 2100, q: 0.8, gain: 0.018, attack: 0.03 }); break
      case 'chirp': for (let i = 0, t = 0; i < 2 + Math.random() * 4; i++) { const a = r(2600, 4300); S(r(0.04, 0.11), { from: a, to: a * r(0.75, 1.35), q: 20, gain: r(0.12, 0.24), when: t, kind: 'white', attack: 0.01 }); t += r(0.07, 0.3) } break
      case 'squawk': for (let i = 0, t = 0; i < 1 + Math.random() * 2; i++) { const a = r(1500, 2100); S(r(0.12, 0.2), { from: a, to: a * r(0.6, 0.85), q: 6, gain: 0.3, when: t, kind: 'white', attack: 0.015 }); t += r(0.22, 0.45) } break
      case 'flutter': for (let i = 0; i < 9; i++) S(0.05, { from: 900, to: 420, q: 0.7, gain: 0.07 * (1 - i / 12), when: i * 0.062 + r(0, 0.01), attack: 0.015 }); break
      case 'pat': H(240, 0.12, 0.05); T(900, 0.04, 0.02); break
      case 'kibble': for (let i = 0; i < 26; i++) T(r(1500, 3400), r(0.03, 0.08), 0.014, i * 0.036 + r(0, 0.03), 3); break
      case 'munch-one': T(r(700, 1300), 0.06, 0.03); S(0.07, { from: 1600, to: 900, q: 0.8, gain: 0.03 }); break
      case 'munch': for (let i = 0; i < 8; i++) { T(r(700, 1500), r(0.04, 0.08), 0.03, i * 0.27 + r(0, 0.06)); S(0.08, { from: 1900, to: 900, q: 0.8, gain: 0.035, when: i * 0.27 + r(0, 0.05) }) } break
      case 'purr': for (let i = 0; i < 74; i++) { const b = Math.sin((i / 74) * Math.PI * 4) * 0.5 + 0.5; H(r(92, 108), 0.03 + b * 0.05, 0.035, i * 0.042 + r(0, 0.006)) } break
      case 'pant': for (let i = 0; i < 11; i++) S(0.16, { from: i % 2 ? 1300 : 900, to: i % 2 ? 900 : 1300, q: 0.9, gain: i % 2 ? 0.03 : 0.022, when: i * 0.21 + r(0, 0.03), kind: 'white', attack: 0.04 }); break
      case 'toss': S(0.26, { from: 500, to: 1500, q: 0.7, gain: 0.07, attack: 0.05 }); break
      case 'clink': T(r(2900, 3600), 0.16, 0.03, 0, 6); T(r(1500, 1900), 0.1, 0.03, 0.006, 3); H(300, 0.18, 0.05); break
      case 'crack': T(2300, 0.2, 0.014); T(3100, 0.12, 0.02, 0.05); S(0.2, { from: 700, to: 400, q: 1, gain: 0.05, when: 0.16 }); break
      case 'chop': for (let i = 0; i < 5; i++) { T(r(1100, 1700), r(0.08, 0.14), 0.02, i * 0.12 + r(0, 0.03)); H(320, 0.14, 0.05, i * 0.12 + 0.01) } break
      case 'hiss': S(0.9, { from: 6200, to: 4200, q: 0.4, gain: 0.1, kind: 'white', attack: 0.03 }); for (let i = 0; i < 9; i++) T(r(2600, 6200), r(0.05, 0.12), 0.014, r(0.05, 0.8)); break
      case 'lid-down': T(1700, 0.1, 0.03); H(300, 0.14, 0.05); break
      case 'snip': T(2800, 0.12, 0.03); S(0.4, { from: 2200, to: 3600, gain: 0.05, kind: 'white', when: 0.04 }); break
      case 'splash': S(0.9, { from: 1500, to: 420, q: 0.5, gain: 0.26, attack: 0.02 }); S(1.6, { from: 2600, to: 1100, q: 0.5, gain: 0.08, when: 0.12, kind: 'white' }); H(170, 0.5, 0.2, 0.02); for (let i = 0; i < 14; i++) T(r(500, 2200), r(0.05, 0.16), 0.05, r(0.15, 1.3), 3); break
      case 'wade': S(0.45, { from: r(420, 620), to: r(800, 1200), q: 0.7, gain: 0.12, attack: 0.08 }); for (let i = 0; i < 4; i++) T(r(500, 1500), r(0.03, 0.08), 0.04, r(0.05, 0.4), 3); break
      case 'rustle': S(0.3, { from: r(2400, 3600), to: r(1800, 4200), q: 0.5, gain: 0.05, kind: 'white', attack: 0.08 }); for (let i = 0; i < 4; i++) T(r(2500, 5200), r(0.02, 0.05), 0.02, r(0, 0.24)); break
      case 'dig': S(0.4, { from: 900, to: 300, q: 0.6, gain: 0.16, attack: 0.03 }); H(220, 0.5, 0.12, 0.03); for (let i = 0; i < 7; i++) T(r(700, 2400), r(0.03, 0.09), 0.03, r(0.15, 0.5)); break
      case 'pluck': T(1400, 0.16, 0.02); S(0.22, { from: 2600, to: 3800, q: 0.7, gain: 0.05, kind: 'white', when: 0.02 }); break
      case 'watering': S(d ?? 2.4, { from: 2600, to: 3100, q: 0.5, gain: 0.09, kind: 'white' }); S(d ?? 2.4, { from: 900, to: 1200, q: 0.6, gain: 0.06 }); break
      case 'settle': S(1.1, { from: 500, to: 220, q: 0.6, gain: 0.1 }); H(200, 0.3, 0.14, 0.15); break
      case 'breath-in': S(d || 4, { from: 300, to: 1100, q: 0.6, gain: 0.09, attack: (d || 4) * 0.5 }); break
      case 'breath-out': S(d || 4, { from: 1000, to: 260, q: 0.6, gain: 0.08, attack: 0.5 }); break
      case 'breath-hold': T(500, 0.04, 0.05); break
      case 'kettle': S(d ?? 3.4, { from: 180, to: 640, q: 0.7, gain: 0.22, kind: 'brown', type: 'lowpass', attack: (d ?? 3.4) * 0.6 }); for (let i = 0; i < 26; i++) T(r(260, 700), r(0.04, 0.16), 0.05, (d ?? 3.4) * (0.45 + r(0, 0.5)), 3); break
      case 'pour': S(d ?? 2, { from: 700, to: 1500, q: 1.6, gain: 0.18 }); S(d ?? 2, { from: 2400, to: 3200, q: 1.4, gain: 0.05 }); for (let i = 0; i < 16; i++) T(r(500, 1200), 0.05, 0.03, r(0.1, d ?? 2), 4); break
      case 'stir': for (let i = 0; i < 6; i++) T(r(2700, 3900), r(0.03, 0.07), 0.03, i * 0.22 + r(0, 0.06), 5); break
      case 'sip': S(0.35, { from: 1400, to: 2400, q: 0.9, gain: 0.03, when: 0.1, attack: 0.1 }); break
      case 'bite': for (let i = 0; i < 6; i++) T(r(900, 2600), r(0.03, 0.09), 0.025, i * 0.07 + r(0, 0.03)); break
      case 'release': S(2.4, { from: 300, to: 2400, q: 0.5, gain: 0.12 }); for (let i = 0; i < 9; i++) T(r(2000, 5000), 0.08, 0.02, 0.4 + i * r(0.1, 0.22)); break
      case 'hit': T(1500, 0.07, 0.02); H(400, 0.08, 0.04); break
      case 'miss': H(260, 0.2, 0.1); break
      case 'over': S(0.8, { from: 700, to: 220, gain: 0.07 }); H(200, 0.3, 0.16, 0.1); break
      case 'smash': case 'plate': case 'glass': case 'slice': case 'pencil': case 'book': case 'book-shut': case 'book-down': T(2400, 0.12, 0.04, 0, 4); H(280, 0.2, 0.06); break
      case 'call': for (let i = 0; i < 3; i++) { T(1900, 0.05, 0.05, i * 0.17); S(0.03, { from: 2600, to: 1500, q: 3, gain: 0.05, when: i * 0.17 }) } break
      case 'meow': { const k = r(0.92, 1.1), L = r(0.48, 0.8); this.#voice(out, L, { pitch: [[0, 520 * k], [0.3, 790 * k], [0.62, 720 * k], [1, 470 * k]], mouth: [[0, 420, 1100], [0.28, 1000, 2500], [0.6, 1050, 1900], [1, 520, 950]], gain: 0.3, breath: 0.12, attack: 0.06 }); break }
      case 'mew': this.#voice(out, 0.24, { pitch: [[0, 640], [0.45, 980], [1, 800]], mouth: [[0, 500, 1500], [0.5, 1000, 2700], [1, 700, 1900]], gain: 0.22, breath: 0.1, attack: 0.03 }); break
      case 'trill': for (let i = 0; i < 5; i++) this.#voice(out, 0.06, { pitch: [[0, 430 + i * 45], [1, 470 + i * 50]], mouth: [[0, 700, 1700], [1, 800, 1900]], gain: 0.15, when: i * 0.052 + r(0, 0.008), attack: 0.01 }); break
      case 'bark': { let at = 0; for (let i = 0, n = 1 + Math.round(r(0, 1.3)); i < n; i++) { this.#voice(out, 0.16, { pitch: [[0, 380], [0.18, 620], [1, 250]], mouth: [[0, 600, 1300], [0.25, 1150, 2200], [1, 520, 1100]], gain: 0.42, breath: 0.6, when: at, attack: 0.008 }); at += r(0.24, 0.42) } break }
      case 'whine': this.#voice(out, 0.6, { pitch: [[0, 720], [0.4, 1050], [1, 760]], mouth: [[0, 800, 1900], [0.5, 1000, 2300], [1, 800, 1800]], gain: 0.1, breath: 0.08, attack: 0.1 }); break
      case 'sniff': for (let i = 0; i < 4; i++) S(0.07, { from: 1500, to: 3200, q: 1.1, gain: 0.07, when: i * 0.13 + r(0, 0.03), kind: 'white', attack: 0.02 }); break
      case 'thump-foot': H(150, 0.5, 0.12); H(150, 0.35, 0.12, r(0.22, 0.34)); break
      case 'chew': for (let i = 0; i < 4; i++) { const w = i * 0.27 + r(0, 0.05); S(0.09, { from: 900, to: 380, q: 1.2, gain: 0.09, when: w, kind: 'pink', attack: 0.02 }); T(700, 0.025, 0.03, w + 0.08) } break
      case 'crunch': for (let i = 0; i < 4; i++) { const w = i * 0.25 + r(0, 0.04); for (let j = 0; j < 5; j++) T(r(1700, 4200), 0.07 / (i + 1), 0.018, w + r(0, 0.07), 9); H(320, 0.07, 0.05, w) } break
      case 'gulp': S(0.12, { from: 260, to: 520, q: 6, gain: 0.2, kind: 'brown', attack: 0.03 }); S(0.09, { from: 480, to: 220, q: 6, gain: 0.14, when: 0.11, kind: 'brown', attack: 0.02 }); break
      case 'alarm': for (let i = 0; i < 3; i++) this.#voice(out, 0.13, { pitch: [[0, 1050], [1, 1050]], mouth: [[0, 1050, 2100], [1, 1050, 2100]], gain: 0.16, breath: 0, when: i * 0.24, attack: 0.006 }); break
      case 'thunder': S(4, { from: 90, to: 60, q: 0.5, gain: 0.5, kind: 'brown', type: 'lowpass', attack: 0.3 }); break
      default: if (import.meta.env?.DEV) console.warn('no such sound:', name)
    }
  }
}

export const audio = new AudioEngine()
