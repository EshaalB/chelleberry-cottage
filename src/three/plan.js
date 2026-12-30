// The floor plan. One set of world coordinates for the whole house, in metres.
// Every room is drawn in its own frame (`p` is where its corner sits, `r` how it is turned),
// so a doorway in one room lines up with the same doorway in the next.
import * as THREE from 'three'

export const KITCHEN_TABLE = { x: 3.9, z: 3.85, y: 0.745, seat: 4.47, w: 1.5, d: 0.82 }
/** The kitchen grew towards the hill and the hall took 46 cm of what it left. The run under the window stands this much further along its wall, so the windows are where they were in the garden's. */
export const ALONG = 1.24, HALL = 0.46
/** Where the hot pot for the rotis stands, on the dresser. */
export const HOTPOT = [0.74, 0.9055, 5.16]
export const BATH_BASKET = [5.17, 0.26]
export const T = 0.16 // wall thickness
/** The living room grew at the fire end: everything past the window moved over by this much. */
export const MORE = 1.1, far = (x) => (x > 4.15 ? x + MORE : x)
/** How far apart the desk and the sideboard stand. They changed places, so that the desk has a window onto the garden. */
export const SWAP = 5.93
/** The sofa, its two tables and the rug stand this much further from the fire than they did, clear of the desk. */
export const ROOMY = 0.75, seated = (room, [x, y, z]) => (room === 'living' && x > 5.2 && x < 7.35 && z > 1.98 && z < 4.6 ? [x - ROOMY, y, z] : [x, y, z])
/** The oak screen beside the bed. */
export const SCREEN = { x: 2.14, z0: 0.02, z1: 1.14, h: 2.46 }
/** The bed loft, as it is drawn (living.js turns it into the far corner): how high its floor is, how far it reaches, and the ladder on its front edge. */
export const LOFT = { top: 2.16, x1: 2.14, z1: 2.36, ladder: { foot: 2.43, x0: 1.5, x1: 1.98 },
  /** In the living room's own measure: the boards you can walk on up there, where the ladder sets you down, and where you stand at its foot. */
  walk: [4.85, 3.2, 6.45, 3.86], landing: [5.06, 3.3], below: [5.06, 2.15], eye: 1.25 }
/** How far the window seat stands from the wall: it is built against it. The wool is on one side of it and the plant on the other. */
export const OUT = 0
const PI = Math.PI

/** Big stones at the edges of the garden: x, z, half their width. */
export const BOULDERS = [[-5.2, 15.4, 0.34], [14.0, 18.0, 0.45], [0.9, 17.7, 0.34]]
/** The porch along the back of the house: its boards, x0, x1 and how far out. And the posts its roof stands on. */
export const PORCH = { x0: -5.66, x1: 5.62, z1: 2.42 }
export const POSTS = [-5.55, -3.5, -1.45, 1.45, 3.5, 5.5] // the same each side of the middle
/** The swing: where it hangs from, and how high its seat is. */
export const SWING = { x: 0.6, z: 1.12, y: 2.62, seat: 0.47 }
/** A solid that no set carries off when it is moved. */
export const still = (q) => Object.assign(q, { still: true })
/** Where the living room's turned furniture stands (sets.js), and where each was drawn: old saves are moved by these too. */
export const START = { sofa: { x: 1.7, z: 2.3, rot: 90 }, low: { x: 3.15, z: 2.2, rot: 0 }, study: { x: 6.66, z: 4.3, rot: 90 } }
export const DRAWN = { sofa: [[4.51, 2.6, 5.35, 4.4]], low: [[6.13, 3.5, 0.4, 0.4, 'o']], study: [[6.45, 4.62, 8.05, 5.4], [7.04, 4.4, 7.52, 4.65]] }
/** size: [x0, z0, x1, z1] in the room's own frame. solids: rects [x0,z0,x1,z1] or ovals [cx,cz,rx,rz,'o']. */
export const ROOMS = {
  hall: { name: 'The hall', p: [-0.6, 0], r: 0, size: [0, 0, 2.5, 5.4], h: 2.72, floor: 'stone', spill: 0.8,
    solids: [[0.79, 0, 1.71, 0.44], [0, 3.0, 0.34, 4.1], [0.04, 4.6, 0.28, 4.84]] },
  // coming in: the kitchen is on the left, and this on the right, turned round so that its door meets the hall
  // one long room: the bed at one end, the fire and the television at the other
  living: { name: 'The living room', p: [-1.16, 5.4], r: PI, size: [-0.4, 0, 7.2, 5.4], h: 3.6, floor: 'wood',
    solids: [
      // fixed: the hearth, the log, the stool, the window seat, the ladder, the post, the pet pen's fence (its gate comes and goes)
      still([1.01, 0, 2.39, 0.5]), still([0.57, 0.15, 0.97, 0.55]), still([2.55, 0.62, 0.18, 0.18, 'o']), still([2.93, 0, 4.57, 0.58]), still([5.51, 0.52, 7.2, 0.58]), still([5.51, 2.92, 7.2, 2.98]), still([5.52, 0.55, 5.58, 1.68]), still([5.52, 2.32, 5.58, 2.95]), still([4.82, 2.96, 5.3, 3.04]), still([4.66, 3.04, 4.8, 3.18]),
      // wool basket, bookcase, floor lamp, sideboard
      [4.54, 0.12, 4.92, 0.5], [4.82, 5.07, 5.88, 5.4], [0, 0.42, 0.17, 0.17, 'o'], [0.57, 4.96, 2.07, 5.4],
      // sofa, low table, desk and its chair: written where they were first drawn (sets.js moves them)
      ...DRAWN.sofa, ...DRAWN.low, ...DRAWN.study] },
  bath: { name: 'The bathroom', p: [-7.36, -4.0], r: 0, size: [0, 0, 6.4, 3.84], h: 2.7, floor: 'tile',
    gate: [5.46, 0.9, 6.4, 0.97], // the shower door, while it is shut
    solids: [[0.45, 0.1, 2.4, 1.0], [0, 1.41, 0.44, 2.43], [2.8, 0, 4.48, 0.58], [5.76, 1.86, 6.4, 2.34], [5.4, 0, 5.46, 0.94], [5.01, 0.1, 5.33, 0.42]] },
  kitchen: { name: 'The kitchen', p: [7.66, 5.4], r: PI, size: [0, 0, 5.6, 5.4], h: 2.72, floor: 'stone',
    solids: [[0, 0, 4.0, 0.64], [0, 0, 0.64, 2.07], [0, 2.07, 0.68, 3.15], [0, 3.32, 0.36, 3.68], [0.5, 4.96, 1.4, 5.4], [1.58, 4.98, 2.52, 5.4], [3.15, 3.44, 4.65, 4.26], [3.68, 3.05, 4.12, 3.46], [3.68, 4.25, 4.12, 4.66]] },
  garden: { name: 'The garden', p: [2.92, 5.56], r: 0, size: [-5.72, 0, 14.32, 18.5], h: 9, floor: 'grass', out: true,
    soft: [[10.7, 3.5, 2.55, 2.25, 'o']], // the pond: you can walk in, but nobody is led through it
    solids: [...POSTS.map((x) => [x - 0.09, 2.11, x + 0.09, 2.29]), [-5.55, 2.16, -3.5, 2.24], [-5, 11.85, -4.9, 11.95], [-5.72, 12.28, -5.02, 13.52], [1.45, 2.16, 5.5, 2.24], [-0.2, 0.8, 1.4, 1.4], [-4.5, 17.2, 0.16, 0.16, 'o'], ...[[-1.9, 4.2], [-1.9, 6.1], [-1.9, 8.0], [-4.3, 4.2], [-4.3, 6.1], [-4.3, 8.0]].map(([x, z]) => [x - 0.88, z - 0.5, x + 0.88, z + 0.5]), [-5.6, 3.15, -1.0, 3.25], [-5.6, 3.2, -5.5, 9.0], [-5.6, 8.95, -1.0, 9.05], [5, 13.75, 6.4, 13.85], [7.6, 13.75, 13.6, 13.85], [13.55, 13.8, 13.65, 17.6], [5, 17.55, 13.6, 17.65], [4.95, 13.8, 5.05, 17.6], [-0.65, 5.01, -0.55, 5.11], [10.05, 6.75, 11.35, 7.25], [13.75, 3.5, 0.6, 1.2, 'o'], [-1.95, 0, -1.1, 0.72], [1.15, 0.2, 2.5, 0.7], [-5.56, 0.72, -4.86, 2.06], [-5.05, 0, -4.35, 0.74], [-4.1, 0, -3.4, 0.74], [-4.95, 9.3, 0.06, 0.06, 'o'], [3.93, 0.15, 5.07, 0.95],
      [-4.1, 13.8, 0.2, 0.2, 'o'], [-3.18, 13.11, -1.22, 14.09], [10.3, 10.29, 10.44, 10.41], [11.66, 10.29, 11.8, 10.41], [12.27, 10.51, 12.97, 10.83], ...BOULDERS.map(([x, z, s]) => [x, z, s * 0.9, s * 0.75, 'o'])] },
}

/**
 * Doors hang in the wall between `a` and `b` and swing either way: whoever opens one pushes it away from them.
 * max: how far into b. A swing into a stops at BACK, clear of what stands there.
 * mid: centre of the opening, in the middle of the wall. n: from a to b. along: the way the door is wide.
 * hinge: which end of `along` the hinges are on (0 means a pair of leaves, one each side).
 */
export const BACK = 1.5
/** The cold cupboards, side by side: what is behind each door, the middle of it along the wall, and how high each shelf stands. */
export const COLD = { fridge: { box: [[0, 0.05, 2.07], [0.67, 1.83, 2.7]], z: 2.39, w: 0.62, y: [0.105, 0.315, 0.52, 0.78, 1.02, 1.26, 1.5] }, freezer: { box: [[0, 0.05, 2.7], [0.67, 1.83, 3.15]], z: 2.92, w: 0.44, y: [0.105, 0.42, 0.72, 1.0, 1.28, 1.52] } }
/** In front of one: x across it, y up, z out from the wall. */
export const inCold = (k) => (x, y, z) => [z, COLD[k].y[y] ?? y, COLD[k].z - x]
export const DOORS = {
  living: { a: 'hall', b: 'living', mid: [-0.68, 2.35], n: [-1, 0], along: [0, 1], w: 0.9, h: 2.04, hinge: -1, max: 1.75, name: 'living room door' },
  bath: { a: 'living', b: 'bath', mid: [-5.06, -0.08], n: [0, -1], along: [1, 0], w: 0.82, h: 2.04, hinge: 1, max: 1.6, name: 'bathroom door' },
  kitchen: { a: 'hall', b: 'kitchen', mid: [1.98, 3.05], n: [1, 0], along: [0, 1], w: 0.9, h: 2.04, hinge: 1, max: 1.7, name: 'kitchen door' },
  back: { a: 'hall', b: 'garden', mid: [0.42, 5.48], n: [0, 1], along: [1, 0], w: 0.92, h: 2.08, hinge: 1, max: 1.5, name: 'front door', glass: true }, // the only way in. Called "back" since it was one of two: saved houses know it by that name
}
for (const [id, d] of Object.entries(DOORS)) d.id = id

export const WINDOWS = {
  living: { x0: 3.02, x1: 4.48, y0: 0.96, y1: 2.24 },
  desk: { x0: 3.65, x1: 4.95, y0: 0.92, y1: 1.88 }, // in the living room's far wall, under the loft: x is along that wall (z)
  /** The living room's big window, as it stands in the garden's own wall: the view from that window is taken from here. */
  back: { x0: -4.62, x1: -3.16, y0: 0.96, y1: 2.24 },
  bath: { x0: 0.95, x1: 2.05, y0: 1.32, y1: 2.12 },
  kitchen: { x0: 0.92 + ALONG, x1: 1.98 + ALONG, y0: 1.14, y1: 2.12 },
}

const spin = (r, x, z) => (r ? [-x, -z] : [x, z]) // rooms are only ever turned by half a circle
export const toWorld = (room, x, z) => { const { p, r } = ROOMS[room], [a, b] = spin(r, x, z); return [p[0] + a, p[1] + b] }
export const toLocal = (room, x, z) => { const { p, r } = ROOMS[room]; return spin(r, x - p[0], z - p[1]) }
export const point = (room, [x, y, z]) => { const [a, b] = toWorld(room, x, z); return new THREE.Vector3(a, y, b) }
export const vector = (room, [x, y, z]) => { const [a, b] = spin(ROOMS[room].r, x, z); return new THREE.Vector3(a, y, b) }
export const rect = (room, [x0, z0, x1, z1]) => {
  const a = toWorld(room, x0, z0), b = toWorld(room, x1, z1)
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]
}
export const worldBox = (room, lo, hi) => new THREE.Box3().setFromPoints([point(room, lo), point(room, hi)])

/** Where the hinge of a leaf is, and which way the leaf points from it when shut. side: which leaf of a pair. */
export function leafAt(d, side = d.hinge) {
  const w = d.hinge ? d.w : d.w / 2, off = T / 2 - 0.022
  return { w, dir: [-side * d.along[0], -side * d.along[1]], at: [d.mid[0] + (d.along[0] * side * d.w) / 2 + d.n[0] * off, d.mid[1] + (d.along[1] * side * d.w) / 2 + d.n[1] * off] }
}
export const leaves = (d) => (d.hinge ? [d.hinge] : [-1, 1])
/** The rotation about y of a leaf that has been opened by `a` radians. */
export function leafTurn(d, side, a) {
  const { dir } = leafAt(d, side), c = Math.cos(a), s = Math.sin(a), x = dir[0] * c + d.n[0] * s, z = dir[1] * c + d.n[1] * s
  return Math.atan2(-z, x)
}
export const doorBox = (d) => {
  const [x, z] = d.mid, hx = d.along[0] ? d.w / 2 : T / 2 + 0.02, hz = d.along[1] ? d.w / 2 : T / 2 + 0.02
  return new THREE.Box3(new THREE.Vector3(x - hx, 0, z - hz), new THREE.Vector3(x + hx, d.h, z + hz))
}
/** Which side of a door a point is on: negative in `a`, positive in `b`. */
export const side = (d, x, z) => (x - d.mid[0]) * d.n[0] + (z - d.mid[1]) * d.n[1]

// here, because the list of things needs them before any room is drawn
export const TOWEL_HOOK = [4.55, 1.36, 3.765]
export const HOB = [['front left', -1.49, 0.42, 0.046], ['back left', -1.49, 0.17, 0.062], ['back right', -1.21, 0.17, 0.05], ['front right', -1.21, 0.42, 0.058]]
