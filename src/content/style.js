// What can be changed. Colours are real cloth, paint and timber, not neon.
export const SWATCH = {
  wood: { Oak: '#ab8a66', Ash: '#c9b391', Cherry: '#96603f', Walnut: '#6d5442', Black: '#3b3530', White: '#d6d0c4' },
  cloth: { Clay: '#a98d80', Rose: '#a8665f', Rust: '#a3603a', Ochre: '#b98f45', Olive: '#6d7452', Sage: '#8a977f', Sea: '#4f6d73', Navy: '#36425a', Plum: '#6b4a5e', Lilac: '#8f88a0', Oat: '#d8ccb4', White: '#e4ded2', Grey: '#87847e', Ink: '#33343a' },
  paint: { Sage: '#75846f', Olive: '#6d6f4f', Ink: '#38434f', Plum: '#5a4350', Clay: '#a06b55', Cream: '#cfc5b2', Grey: '#8b8a84', Sky: '#8aa0a8' },
  wall: { Chalk: '#d8cdb9', White: '#ded9cf', Blush: '#d3b9a9', Straw: '#d6c394', Mist: '#b7c0bd', Dusk: '#8f8d9c', Moss: '#a5ab93', Clay: '#c39a80' },
  floor: { Slate: '#ffffff', Sand: '#fff3e0', Dark: '#7d6a5a', Grey: '#cfd0cf' },
  door: { Red: '#a8322a', Blue: '#3f5f78', Green: '#4d6a4c', Ochre: '#b98f45', Black: '#3b3530', White: '#d6d0c4' },
}
/** Where each of these is seen best (SHOTS). */
export const SEE = { bedFrame: 'see-bed', bed: 'see-bed', bedding: 'see-bed', throw: 'see-bed', sofaStyle: 'see-sofa', sofa: 'see-sofa', rug: 'see-sofa', wood: 'see-wood', cabinet: 'see-kitchen', curtain: 'see-window', wall: 'see-walls', boards: 'see-walls', door: 'see-door', floor: 'see-floor', tiles: 'see-bath' }
export const PARTS = [
  { id: 'bed', name: 'Bed', rows: [
    { kind: 'shape', key: 'bedFrame', name: 'Frame', options: { spindle: 'Soft nest', panel: 'Panelled', padded: 'Padded' } },
    { slot: 'bed', name: 'Frame wood', set: 'wood' }, { slot: 'bedding', name: 'Bedspread', set: 'cloth', pattern: true }, { slot: 'throw', name: 'Blanket', set: 'cloth' } ] },
  { id: 'sofa', name: 'Sofa', rows: [ { kind: 'shape', key: 'sofaStyle', name: 'Shape', options: { loose: 'Loose cushions', buttoned: 'Buttoned' } }, { slot: 'sofa', name: 'Cover', set: 'cloth', pattern: true }, { slot: 'rug', name: 'Rug', set: 'cloth' } ] },
  { id: 'wood', name: 'Furniture', rows: [ { slot: 'wood', name: 'Wood', set: 'wood' }, { slot: 'cabinet', name: 'Kitchen', set: 'paint' }, { slot: 'curtain', name: 'Curtains', set: 'cloth', pattern: true } ] },
  { id: 'walls', name: 'Walls and floor', rows: [ { slot: 'wall', name: 'Walls', set: 'wall' }, { slot: 'boards', name: 'Boards', set: 'paint' }, { slot: 'door', name: 'Front door', set: 'door' }, { slot: 'floor', name: 'Floor', set: 'floor' }, { slot: 'tiles', name: 'Bathroom tiles', set: 'paint' } ] },
]
export const PATTERN_NAMES = { plain: 'Plain', stripe: 'Stripe', gingham: 'Check', dots: 'Spot', floral: 'Flowers' }
export const STYLE_DEFAULT = {
  color: { wood: '#ab8a66', bed: '#8f7355', bedding: '#a98d80', throw: '#8d8894', curtain: '#9a93a0', sofa: '#6d7452', rug: '#66705e', cabinet: '#5c6860', wall: '#d8cdb9', boards: '#75846f', door: '#a8322a', floor: '#ffffff', tiles: '#8fa097' },
  pattern: { bedding: 'plain', curtain: 'plain', sofa: 'plain' }, bedFrame: 'spindle', sofaStyle: 'loose',
}
/** Pigments for a room made by hand, used for whatever still has its original colour. */
export const PIGMENT = { wood: '#b98f66', bed: '#9c7755', bedding: '#ece5d8', throw: '#8f9f94', curtain: '#d9cbae', sofa: '#8d947c', rug: '#94392d', wall: '#eee5d2', boards: '#bcbd98', cabinet: '#989f86', tiles: '#d3c6ae', floor: '#ffffff' } 
/** What one room does differently: every room has walls of its own. */
export const ROOM_PIGMENT = { living: { wall: '#e6bd84', floor: '#e3b17a', curtain: '#9fae8d' }, hall: { wall: '#e9ddc6', curtain: '#9fae8d', boards: '#dfc29d', floor: '#ffe3c4' }, kitchen: { wall: '#f0e9dc', floor: '#ffe3c4' }, bath: { wall: '#eeeae0', wood: '#b98f64' } }
export const fullStyle = (s) => ({ ...STYLE_DEFAULT, ...s, color: { ...STYLE_DEFAULT.color, ...s?.color }, pattern: { ...STYLE_DEFAULT.pattern, ...s?.pattern } })
