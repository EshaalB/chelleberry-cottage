// Turns the untouched originals in assets-src/ into the small GLBs the app ships (src/assets/models/).
//   npm run models            all of them
//   npm run models -- lemon   just the ones named
// Each entry: our name, where it came from, a triangle budget, a texture size, and the pieces to keep
// (piece name in the file → the name the app asks for). Geometry is quantised rather than meshopt-packed,
// because a packed file needs a WebAssembly decoder and the page's security policy does not allow one.
import fs from 'node:fs'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, weld, simplify, quantize, textureCompress } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const SRC = 'assets-src/polyhaven', OUT = 'src/assets/models'
const LIST = {
  bananas: { src: 'bananas', tris: 7500, tex: 512, keep: { bananas_bunch: 'bunch', bananas_a: 'single' } },
  apple: { src: 'food_apple_01', tris: 1800, tex: 512 },
  avocado: { src: 'food_avocado_01', tris: 1600, tex: 512 },
  kiwi: { src: 'food_kiwi_01', tris: 1400, tex: 512 },
  lime: { src: 'food_lime_01', tris: 1400, tex: 512 },
  pomegranate: { src: 'food_pomegranate_01', tris: 2200, tex: 512 },
  lemon: { src: 'lemon', tris: 1500, tex: 512 },
  onion: { src: 'yellow_onion', tris: 2200, tex: 512 },
  'sweet-potato': { src: 'sweet_potato', tris: 2042, tex: 512 },
  croissant: { src: 'croissant', tris: 1990, tex: 512 },
  'carrot-cake': { src: 'carrot_cake', tris: 7000, tex: 1024 },
  'cutting-board': { src: 'wooden_cutting_board', tris: 2200, tex: 1024 },
  'wooden-spoon': { src: 'wooden_spoon', tris: 1800, tex: 512 },
  'wooden-bowl': { src: 'wooden_bowl_02', tris: 4666, tex: 512 },
  'brass-pan': { src: 'brass_pan_01', tris: 4340, tex: 512 },
  jug: { src: 'jug_01', tris: 4500, tex: 512 },
  'tea-set': { src: 'tea_set_01', tris: 16000, tex: 1024, keep: { tea_set_01_teapot_01: 'pot', tea_set_01_teapot_01_lid: 'pot-lid', tea_set_01_cup_small_01: 'cup', tea_set_01_saucer_circular_03: 'saucer', tea_set_01_plate_large_circular_03: 'plate', tea_set_01_sugar_cup_01: 'sugar', tea_set_01_sugar_cup_01_lid: 'sugar-lid' } },
  kettle: { src: 'vintage_electric_kettle', tris: 9000, tex: 1024 },
  microwave: { src: 'vintage_microwave', tris: 8120, tex: 1024 },
  'wicker-tray': { src: 'wicker_basket_01', tris: 12000, tex: 1024 },
  'wicker-basket': { src: 'wicker_basket_02', tris: 9000, tex: 1024, keep: { wicker_basket_02_base: 'base', wicker_basket_02_lid: 'lid' } },
  'wall-clock': { src: 'wall_clock', tris: 3658, tex: 1024, keep: { wall_clock: 'body', wall_clock_hours_hand: 'hour', wall_clock_minute_hand: 'minute', wall_clock_second_hand: 'second' } },
  'alarm-clock': { src: 'alarm_clock_01', tris: 7000, tex: 512, keep: { alarm_clock_01: 'body', houd_hand: 'hour', minute_hand: 'minute', second_hand: 'second' } },
  lantern: { src: 'Lantern_01', tris: 14000, tex: 512, keep: { Lantern_01: 'body', Lantern_01_glass: 'glass' } },
  encyclopedia: { src: 'book_encyclopedia_set_01', tris: 9000, tex: 1024, keep: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`book_encyclopedia_set_01_book${String(i + 1).padStart(2, '0')}`, `v${i + 1}`])) },
  notebook: { src: 'binder_notebook', tris: 5000, tex: 1024, keep: { binder_notebook_closed: 'closed', binder_notebook: 'open' } },
  vase: { src: 'ceramic_vase_01', tris: 3000, tex: 512 },
  succulent: { src: 'potted_plant_04', tris: 6097, tex: 512, keep: { potted_plant_04_pot: 'pot', potted_plant_04_ground: 'ground', potted_plant_04_dirt: 'dirt', potted_plant_04_plant: 'plant' }, still: true },
  'watering-can': { src: 'watering_can_metal_01', tris: 6500, tex: 1024 },
  'clay-pot': { src: 'planter_pot_clay', tris: 2400, tex: 512 },
  trowel: { src: 'trowel_01', tris: 2600, tex: 512 },
  'garden-gloves': { src: 'garden_gloves_01', tris: 4000, tex: 512 },
  wellies: { src: 'rubber_boots', tris: 7000, tex: 512, keep: { rubber_boots_l: 'left', rubber_boots_r: 'right' } },
  fern: { src: 'fern_02', tris: 2600, tex: 512, keep: { fern_02_a: 'a', fern_02_b: 'b', fern_02_c: 'c' } },
  sorrel: { src: 'shrub_sorrel_01', tris: 1800, tex: 512 },
  daisybush: { src: 'flower_empodium', tris: 1800, tex: 512, keep: { flower_empodium_a_LOD0: 'a', flower_empodium_c_LOD0: 'b' } },
  shrub: { src: 'shrub_03', tris: 3000, tex: 512, keep: { shrub_03_a: 'a', shrub_03_b: 'b' } },
  lychee: { src: 'food_lychee_01', tris: 1800, tex: 512 },
  pear: { src: 'food_pears_asian_01', tris: 900, tex: 512, keep: { food_pears_asian_01_a: 'body' } },
  bun: { src: 'hamburger_buns', tris: 1800, tex: 512, keep: { hamburger_buns_01: 'a', hamburger_buns_02: 'b' } },
  'berry-cake': { src: 'strawberry_chocolate_cake', tris: 7000, tex: 1024 },
  broom: { src: 'wooden_broom', tris: 7000, tex: 512, keep: { wooden_broom: 'head', wooden_broom_handle: 'handle', wooden_broom_bristles: 'bristles' }, still: true },
}

const only = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const count = (d) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
await MeshoptSimplifier.ready
fs.mkdirSync(OUT, { recursive: true })
// colour is what you look at; dents and roughness say the same at half the size
const pictures = (slots, size) => textureCompress({ encoder: sharp, targetFormat: 'webp', slots, resize: [size, size], quality: 82 })
const one = async ([name, o]) => {
  const d = await io.read(path.join(SRC, o.src, `${o.src}.gltf`)), r = d.getRoot()
  // only the plain metal-rough model survives: the extras cost a shader each and say little at arm's length
  for (const e of r.listExtensionsUsed()) e.dispose()
  for (const n of r.listNodes()) {
    if (!n.getMesh()) continue
    if (o.keep && !(n.getName() in o.keep)) { n.dispose(); continue }
    n.setName(o.keep ? o.keep[n.getName()] : 'body')
    if (o.keep && !o.still && !['hour', 'minute', 'second', 'pot-lid', 'sugar-lid'].includes(n.getName())) n.setTranslation([0, n.getName() === 'body' ? n.getTranslation()[1] : 0, 0])
    if (['pot-lid', 'sugar-lid'].includes(n.getName())) n.setTranslation([0, 0, 0])
  }
  await d.transform(prune(), dedup())
  const before = count(d)
  if (before > o.tris) await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: o.tris / before, error: 0.006 }))
  await d.transform(pictures(/baseColor/, o.tex), pictures(/^(?!baseColor)/, Math.max(512, o.tex / 2)), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }), prune())
  const b = await io.writeBinary(d), f = path.join(OUT, `${name}.glb`)
  fs.writeFileSync(f, b)
  return { name, from: o.src, before: before | 0, after: count(d) | 0, kb: Math.round(b.length / 1024) }
}
const todo = Object.entries(LIST).filter(([n]) => !only.length || only.includes(n)), rows = []
for (let i = 0; i < todo.length; i += 6) rows.push(...(await Promise.all(todo.slice(i, i + 6).map(one))))
console.table(rows)
console.log(rows.length, 'models', rows.reduce((s, r) => s + r.kb, 0), 'KB', rows.reduce((s, r) => s + r.after, 0), 'triangles')
