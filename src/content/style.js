// What can be changed. Colours are real cloth, paint and timber, not neon.
export const SWATCH = {
  wood: { Oak: '#ab8a66', Ash: '#c9b391', Cherry: '#96603f', Walnut: '#6d5442', Black: '#3b3530', White: '#d6d0c4' },
  cloth: { Clay: '#a98d80', Rose: '#a8665f', Rust: '#a3603a', Ochre: '#b98f45', Olive: '#6d7452', Sage: '#8a977f', Sea: '#4f6d73', Navy: '#36425a', Plum: '#6b4a5e', Lilac: '#8f88a0', Oat: '#d8ccb4', White: '#e4ded2', Grey: '#87847e', Ink: '#33343a' },
  paint: { Sage: '#75846f', Olive: '#6d6f4f', Ink: '#38434f', Plum: '#5a4350', Clay: '#a06b55', Cream: '#cfc5b2', Grey: '#8b8a84', Sky: '#8aa0a8' },
  wall: { Chalk: '#d8cdb9', White: '#ded9cf', Blush: '#d3b9a9', Straw: '#d6c394', Mist: '#b7c0bd', Dusk: '#8f8d9c', Moss: '#a5ab93', Clay: '#c39a80' },
  floor: { Oak: '#ffffff', Pale: '#fff3e0', Dark: '#7d6a5a', Grey: '#cfd0cf' },
}
/** Where each of these is seen best (SHOTS). */
export const SEE = { bedFrame: 'see-bed', bed: 'see-bed', bedding: 'see-bed', throw: 'see-bed', sofaStyle: 'see-sofa', sofa: 'see-sofa', rug: 'see-sofa', wood: 'see-wood', cabinet: 'see-kitchen', curtain: 'see-window', wall: 'see-walls', boards: 'see-walls', floor: 'see-floor', tiles: 'see-bath' }
export const PARTS = [
  { id: 'bed', name: 'Bed', rows: [
    { kind: 'shape', key: 'bedFrame', name: 'Frame', options: { spindle: 'Spindles', panel: 'Panelled', padded: 'Padded' } },
    { slot: 'bed', name: 'Frame wood', set: 'wood' }, { slot: 'bedding', name: 'Bedspread', set: 'cloth', pattern: true }, { slot: 'throw', name: 'Blanket', set: 'cloth' } ] },
  { id: 'sofa', name: 'Sofa', rows: [ { kind: 'shape', key: 'sofaStyle', name: 'Shape', options: { loose: 'Loose cushions', buttoned: 'Buttoned' } }, { slot: 'sofa', name: 'Cover', set: 'cloth', pattern: true }, { slot: 'rug', name: 'Rug', set: 'cloth' } ] },
  { id: 'wood', name: 'Furniture', rows: [ { slot: 'wood', name: 'Wood', set: 'wood' }, { slot: 'cabinet', name: 'Kitchen', set: 'paint' }, { slot: 'curtain', name: 'Curtains', set: 'cloth', pattern: true } ] },
  { id: 'walls', name: 'Walls and floor', rows: [ { slot: 'wall', name: 'Plaster', set: 'wall' }, { slot: 'boards', name: 'Boards', set: 'paint' }, { slot: 'floor', name: 'Floor', set: 'floor' }, { slot: 'tiles', name: 'Bathroom tiles', set: 'paint' } ] },
]
export const PATTERN_NAMES = { plain: 'Plain', stripe: 'Stripe', gingham: 'Check', dots: 'Spot', floral: 'Flowers' }
export const STYLE_DEFAULT = {
  color: { wood: '#ab8a66', bed: '#8f7355', bedding: '#a98d80', throw: '#8d8894', curtain: '#9a93a0', sofa: '#6d7452', rug: '#66705e', cabinet: '#5c6860', wall: '#d8cdb9', boards: '#75846f', floor: '#ffffff', tiles: '#8fa097' },
  pattern: { bedding: 'plain', curtain: 'plain', sofa: 'plain' }, bedFrame: 'spindle', sofaStyle: 'loose',
}
/** Pigments for a room made by hand, used for whatever still has its original colour. */
export const PIGMENT = { wood: '#c0946a', bed: '#a56c40', bedding: '#c98672', throw: '#dfb567', curtain: '#cdb878', sofa: '#8f9c86', rug: '#b3705a', wall: '#ecdfc6', boards: '#bcbd98', cabinet: '#858c58', tiles: '#648874', floor: '#ffffff' } // the floor's picture is dark, so white is as light as this can make it; materials.js lifts it further
export const fullStyle = (s) => ({ ...STYLE_DEFAULT, ...s, color: { ...STYLE_DEFAULT.color, ...s?.color }, pattern: { ...STYLE_DEFAULT.pattern, ...s?.pattern } })
