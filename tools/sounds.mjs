// Packs the recordings in assets-src/sounds into src/assets/snd. Needs ffmpeg. Run: node tools/sounds.mjs
// Short ones share one file; `clips.json` says where each begins. A loud blip at the start of the file is the mark they are measured from,
// because decoders disagree about how much silence an mp3 begins with.
import { execFileSync } from 'node:child_process'; import { readdirSync, writeFileSync, statSync } from 'node:fs'
const SRC = 'assets-src/sounds/', OUT = 'src/assets/snd/', SR = 44100, big = { maxBuffer: 1 << 28 }
const read = (f, from = 0, len = 0, af = 'anull') => { const b = execFileSync('ffmpeg', ['-v', 'error', ...(from ? ['-ss', from] : []), ...(len ? ['-t', len] : []), '-i', SRC + f, '-af', af, '-ac', 1, '-ar', SR, '-f', 'f32le', '-'].map(String), big); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const write = (f, d, kbps) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', SR, '-ac', 1, '-i', '-', '-map_metadata', -1, '-b:a', `${kbps}k`, OUT + f].map(String), { input: Buffer.from(d.buffer, d.byteOffset, d.byteLength), ...big })
const level = (d, to) => { let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); return d.map((v) => (v * to) / (p || 1)) }
const trim = (d, floor = 0.012) => { let a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < floor) a++; while (z > a && Math.abs(d[z]) < floor) z--; const o = d.slice(Math.max(0, a - 40), z + 1), n = Math.min(900, o.length >> 1); for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o }
const all = (dir, re) => readdirSync(SRC + dir).filter((f) => re.test(f)).sort().map((f) => [`${dir}/${f}`]), I = (n) => all('kenney-impact', new RegExp(`^${n}_\\d`)), R = (n) => all('kenney-rpg', new RegExp(`^${n}_?\\d*\\.ogg`))
const nox = (key, ...cuts) => { const f = 'noixer/' + readdirSync(SRC + 'noixer').find((q) => q.includes(key)); return cuts.map(([a, l]) => [f, a, l]) }
const CLIPS = {
  wood: I('footstep_wood'), carpet: I('footstep_carpet'), stone: I('footstep_concrete'), grass: I('footstep_grass'),
  tapwood: I('impactWood_light'), knock: I('impactWood_medium'), thump: I('impactWood_heavy'), plank: I('impactPlank_medium'), soft: I('impactSoft_medium'), flop: I('impactSoft_heavy'),
  plate: I('impactPlate_light'), dish: I('impactPlate_medium'), glass: I('impactGlass_light'), smash: I('impactGlass_heavy'), tin: I('impactTin_medium'), metal: I('impactMetal_light'),
  shut: R('doorClose'), open: R('doorOpen'), creak: R('creak'), latch: R('metalLatch'), click: R('metalClick'), pot: R('metalPot'), cloth: R('cloth'), page: R('bookFlip'), bookopen: R('bookOpen'), bookshut: R('bookClose'), book: R('bookPlace'), chop: R('chop'), slice: R('knifeSlice'), coins: R('handleCoins'), leather: R('handleSmallLeather'),
  slurp: nox('slurping', [3.15, 0.8], [8.35, 0.8]), crunch: nox('crunchy', [16, 0.9], [34.2, 0.9], [53, 0.9], [55, 0.9], [71.3, 0.9]), pencil: nox('drawing', [45, 0.7], [50, 0.7], [54, 0.7]), purr: nox('purr', [1, 7]), thunder: nox('thunderstorm', [12.8, 11], [82.9, 14]),
}
const parts = [new Float32Array(SR * 0.1)], index = {}; parts[0][2205] = 1; parts[0][2206] = -1; let at = parts[0].length
for (const [k, list] of Object.entries(CLIPS)) { if (!list.length) throw new Error('nothing called ' + k); index[k] = list.map(([f, a, l]) => { const d = trim(level(read(f, a, l), 0.8)), gap = new Float32Array(SR * 0.05); parts.push(d, gap); const r = [+((at - 2205) / SR).toFixed(4), +(d.length / SR).toFixed(3)]; at += d.length + gap.length; return r }) }
const join = new Float32Array(at); let o = 0; for (const p of parts) { join.set(p, o); o += p.length }
write('clips.mp3', join, 80); writeFileSync(OUT + 'clips.json', JSON.stringify(index))
// The ones that go on. The end is folded into the beginning, and a little of the other side is left on each end, so the loop never touches the edge of the file.
for (const [name, key, from, len, af, to] of [['rain', 'night-rain2', 186, 26, 'highpass=f=140,lowpass=f=9000', 0.6], ['fire', 'campfire', 4, 26, 'highpass=f=50', 0.8], ['birds', 'forestday', 8, 34, 'highpass=f=350', 0.7], ['crickets', 'frogsandcrickets', 6, 22, 'highpass=f=120', 0.6]]) {
  const f = 'noixer/' + readdirSync(SRC + 'noixer').find((q) => q.includes(key)), d = read(f, from, len, af), x = SR, n = d.length - x, l = new Float32Array(n), e = SR * 0.25
  for (let i = 0; i < n; i++) { const k = i / x; l[i] = i < x ? d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k) : d[i] }
  const w = new Float32Array(n + e * 2); for (let i = 0; i < w.length; i++) w[i] = l[(((i - e) % n) + n) % n]
  write(name + '.mp3', level(w, to), 72); index['~' + name] = +(n / SR).toFixed(4)
}
writeFileSync(OUT + 'clips.json', JSON.stringify(index))
for (const f of readdirSync(OUT)) console.log(f, Math.round(statSync(OUT + f).size / 1024) + ' KB')
