// What a pet can look like. Kept apart from the 3D so the menu can read it without loading any of that.
export const COATS = { Snow: '#fff6e9', Cream: '#f6dcb0', Honey: '#eeb055', Ginger: '#f2a05c', Caramel: '#c9824a', Cocoa: '#7d4b35', Soot: '#4a4350', Silver: '#aeb4c4', Smoke: '#7289ad', Blush: '#f0a9a0', Lilac: '#b79bd0' }
export const MARKS = { plain: 'Plain', stripes: 'Stripes', patches: 'Patches', spots: 'Spots', points: 'Dark ears and paws', back: 'Dark back', half: 'Half and half' }
export const EYES = { Hazel: '#9a6a2c', Amber: '#e59a26', Green: '#5fa04a', Blue: '#3f8fd6', Violet: '#8a68c8', Dark: '#2a1a12' }
export const EARS = { kitten: { up: 'Up', folded: 'Folded', long: 'Tufted' }, rabbit: { up: 'Up', folded: 'Lop', long: 'Extra long' }, puppy: { folded: 'Floppy', up: 'Up', long: 'Extra long' } }
EARS.green = EARS.blue = EARS.parrot = { up: 'None', folded: 'A tuft', long: 'Tall crest' }
/** The birds: brighter coats to begin with, and markings that feathers have. */
export const FEATHERS = { Leaf: '#86cc62', Mint: '#8fdcb4', Sky: '#86c2f2', Sea: '#3fa7ad', Sun: '#fbd052', Coral: '#fb8a6c', Red: '#ea5a50', Rose: '#f7a8c0', Lilac: '#b9a2ea', Snow: '#fff6e9', Navy: '#4668b4', Soot: '#4a4350' }
export const BIRDMARKS = { plain: 'Plain', stripes: 'Barred', spots: 'Speckled', back: 'Dark back', half: 'Half and half' }
export const isBird = (k) => k === 'green' || k === 'blue' || k === 'parrot'
export const COATLENGTH = { short: 'Short', fluffy: 'Fluffy', cloud: 'Like a cloud' }
export const SIZES = { small: 'Tiny', middle: 'Small', big: 'Big' }, SCALE = { small: 0.84, middle: 1, big: 1.22 }
export const NECK = { none: 'Nothing', collar: 'Collar and tag', bow: 'Bow tie', scarf: 'Scarf', jumper: 'Jumper' }
export const HEAD = { none: 'Nothing', bow: 'Bow', daisy: 'Daisy', glasses: 'Round glasses', hat: 'Bobble hat' }
export const CLOTH = { Red: '#d8453e', Coral: '#f27a5e', Sun: '#f4b63a', Leaf: '#6fa24d', Sea: '#3d9a9e', Sky: '#5a96dc', Plum: '#8a4f95', Rose: '#ee7fa0', Milk: '#fff3dd', Ink: '#3a3f55' }
/** Each choice, what it may be, and whether any colour at all will do. */
export const LOOK = {
  kitten: { coat: COATS.Snow, second: COATS.Ginger, marks: 'patches', bib: true, eyes: EYES.Amber, ears: 'up', fluff: 'short', size: 'middle', neck: 'none', neckC: CLOTH.Sea, head: 'none', headC: CLOTH.Rose },
  rabbit: { coat: COATS.Cream, second: COATS.Caramel, marks: 'plain', bib: true, eyes: EYES.Hazel, ears: 'up', fluff: 'short', size: 'middle', neck: 'none', neckC: CLOTH.Sky, head: 'none', headC: CLOTH.Milk },
  puppy: { coat: COATS.Honey, second: COATS.Caramel, marks: 'plain', bib: true, eyes: EYES.Dark, ears: 'folded', fluff: 'short', size: 'middle', neck: 'collar', neckC: CLOTH.Red, head: 'none', headC: CLOTH.Sun },
  green: { coat: FEATHERS.Leaf, second: '#4d9a63', marks: 'stripes', bib: true, eyes: EYES.Dark, ears: 'up', fluff: 'short', size: 'middle', neck: 'none', neckC: CLOTH.Coral, head: 'none', headC: CLOTH.Sun },
  blue: { coat: FEATHERS.Sky, second: FEATHERS.Navy, marks: 'stripes', bib: true, eyes: EYES.Dark, ears: 'up', fluff: 'short', size: 'middle', neck: 'none', neckC: CLOTH.Sun, head: 'none', headC: CLOTH.Rose },
  parrot: { coat: FEATHERS.Coral, second: FEATHERS.Sea, marks: 'plain', bib: true, eyes: EYES.Dark, ears: 'folded', fluff: 'short', size: 'middle', neck: 'none', neckC: CLOTH.Sky, head: 'none', headC: CLOTH.Leaf },
}
const OF = { marks: MARKS, fluff: COATLENGTH, size: SIZES, neck: NECK, head: HEAD }, hex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
/** A saved look, with anything that makes no sense put back as it was. */
export const fullLook = (kind, l = {}) => Object.fromEntries(Object.entries(LOOK[kind]).map(([k, d]) => { const v = l?.[k]; return [k, (k === 'bib' ? typeof v === 'boolean' : k === 'ears' ? Object.hasOwn(EARS[kind], v ?? '') : OF[k] ? Object.hasOwn(OF[k], v ?? '') : hex(v)) ? v : d] }))
