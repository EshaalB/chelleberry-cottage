// The floor plan. One set of world coordinates for the whole house, in metres.
// Every room is drawn in its own frame (`p` is where its corner sits, `r` how it is turned),
// so a doorway in one room lines up with the same doorway in the next.
import * as THREE from 'three'

export const KITCHEN_TABLE = { x: 3.6, z: 3.5, y: 0.745, seat: 4.12 }
export const BATH_BASKET = [0.31, 1.26]
export const T = 0.16 // wall thickness
/** The living room grew at the fire end: everything past the window moved over by this much. */
export const MORE = 1.1, far = (x) => (x > 4.15 ? x + MORE : x)
/** How far apart the desk and the sideboard stand. They changed places, so that the desk has a window onto the garden. */
export const SWAP = 5.93
/** The sofa, its two tables and the rug stand this much further from the fire than they did, clear of the desk. */
export const ROOMY = 0.75, seated = (room, [x, y, z]) => (room === 'living' && x > 5.2 && x < 7.35 && z > 1.98 && z < 4.6 ? [x - ROOMY, y, z] : [x, y, z])
/** The oak screen beside the bed. */
export const SCREEN = { x: 2.14, z0: 0.02, z1: 1.14, h: 2.46 }
/** How far the window seat stands from the wall: it is built against it. The wool is on one side of it and the plant on the other. */
export const OUT = 0
const PI = Math.PI

/** Big stones at the edges of the garden: x, z, half their width. */
export const BOULDERS = [[-5.0, 11.9, 0.5], [5.05, 14.6, 0.55], [0.9, 14.75, 0.34], [-5.15, 6.6, 0.3]]
/** The veranda's posts, along the back of the house. */
export const POSTS = [-3.2, -1.45, 1.45, 3.2]
/** size: [x0, z0, x1, z1] in the room's own frame. solids: rects [x0,z0,x1,z1] or ovals [cx,cz,rx,rz,'o']. */
export const ROOMS = {
  porch: { name: 'The treehouse deck', p: [-0.6, -T], r: 0, size: [-1.6, -3.5, 4.5, 0], h: 9, floor: 'wood', out: true,
    solids: [[-0.1, -0.5, 0.36, 0], [-1.56, -0.62, -0.24, 0], [1.72, -0.42, 2.14, 0], [3.2, -2.05, 0.4, 0.4, 'o'], [1.93, -2.3, 2.07, -1.8], [2.0, -3.4, 2.14, -3.24], [4.3, -3.4, 4.5, -3.2], [2.0, -0.92, 2.14, -0.78], [4.3, -0.95, 4.5, -0.75]] },
  hall: { name: 'The hall', p: [-0.6, 0], r: 0, size: [0, 0, 2.04, 5.4], h: 2.72, floor: 'stone', spill: 0.8,
    solids: [[1.76, 0.42, 0.15, 0.15, 'o'], [0, 0.16, 0.32, 1.65], [1.72, 0.95, 2.04, 2.0], [0.04, 4.6, 0.28, 4.84]] },
  // coming in: the kitchen is on the left, and this on the right, turned round so that its door meets the hall
  // one long room: the bed at one end, the fire and the television at the other
  living: { name: 'The living room', p: [-1.16, 5.4], r: PI, size: [-0.4, 0, 7.9 + MORE, 5.4], h: 3.6, floor: 'stone',
    solids: [[2.92, 0, 4.58, OUT + 0.56], [2.5, OUT + 0.12, 2.88, OUT + 0.5], [8.67, 1.22, 9, 2.28], [8.5, 2.86, 9, 4.24], [8.45, 2.42, 8.85, 2.82], [8.76, 0.98, 0.17, 0.17, 'o'], [0.57, 4.96, 2.07, 5.4], [4.51, 2.6, 5.35, 4.4], [6.13, 3.5, 0.4, 0.4, 'o'],
      [-0.4, 0, 1.86, 1.42], [2.07, 0, 2.21, 1.29], [2.07, 5.26, 2.21, 5.4], [-0.24, 1.48, 0.28, 1.96], [6.45, 4.62, 8.05, 5.4], [7.04, 4.4, 7.52, 4.65], [8.38, 4.4, 0.18, 0.18, 'o'], [-0.4, 3.72, 0.2, 4.66]] },
  bath: { name: 'The bathroom', p: [-7.36, -3.16], r: 0, size: [0, 0, 3.8, 3.0], h: 2.7, floor: 'tile',
    gate: [2.86, 0.9, 3.8, 0.97], // the shower door, while it is shut
    solids: [[0.6, 0.1, 2.55, 1.0], [0, 1.55, 0.44, 2.56], [0.68, 2.68, 1.32, 3.0], [3.16, 1.86, 3.8, 2.34], [2.8, 0, 2.86, 0.94], [0.15, 1.10, 0.47, 1.42]] },
  kitchen: { name: 'The kitchen', p: [6.42, 5.4], r: PI, size: [0, 0, 4.82, 4.8], h: 2.72, floor: 'stone',
    solids: [[0, 0, 2.75, 0.64], [0, 0, 0.64, 3.01], [0.25, 4.36, 1.15, 4.8], [3.6, 3.5, 0.46, 0.46, 'o'], [3.38, 2.7, 3.82, 3.11], [3.38, 3.9, 3.82, 4.31], [0, 3.02, 0.36, 3.38], [4.4, 0.08, 4.82, 1.0], [2.76, 4.61, 0.15, 0.15, 'o']] },
  garden: { name: 'The garden', p: [2.92, 5.56], r: 0, size: [-5.72, 0, 5.72, 15.5], h: 9, floor: 'grass', out: true,
    soft: [[-3.3, 8.9, 2.05, 1.9, 'o']], // the pond: you can walk in, but nobody is led through it
    solids: [...POSTS.map((x) => [x - 0.09, 2.11, x + 0.09, 2.29]), [1.1, 8.6, 0.16, 0.16, 'o'], [2.42, 3.1, 4.18, 4.1], [2.42, 5.0, 4.18, 6.0], [2.42, 6.9, 4.18, 7.9], [-4.25, 4.1, -3.0, 5.0], [-1.95, 0, -1.1, 0.72], [1.15, 0.2, 2.65, 0.7], [3.68, 0.18, 5.02, 0.72], [-3.8, 0, -3.1, 0.74], [-4.95, 3.3, 0.06, 0.06, 'o'], [-5.3, 0.15, -4.14, 0.95],
      [4.25, 11.9, 0.2, 0.2, 'o'], [2.02, 9.76, 3.98, 10.74], [-4.4, 14.04, -4.26, 14.16], [-3.04, 14.04, -2.9, 14.16], [-2.43, 14.26, -1.73, 14.58], ...BOULDERS.map(([x, z, s]) => [x, z, s * 0.9, s * 0.75, 'o'])] },
}

/** The big tree the deck is built round. */
export const TRUNK = { x: 3.2, z: -2.05, r: 0.34 }
/** Above and below the deck, in its own frame. You only get there by the ladders. */
export const LEVELS = {
  1: { name: 'The lookout', y: 2.55, floor: 'wood', size: [2.05, -3.35, 4.45, -0.8], solids: [[3.2, -2.05, 0.3, 0.3, 'o'], [3.94, -2.85, 4.3, -1.3]], posts: [[2.07, -3.32], [4.4, -3.32], [2.07, -0.85], [4.4, -0.85]] },
  '-1': { name: 'The clearing', y: -2.75, floor: 'grass', size: [-6.6, -10, 7.6, -0.1], log: [-3.7, -5.6, 0.7], solids: [[3.2, -2.05, 0.55, 0.55, 'o'], [-5, -3.6, 0.32, 0.32, 'o'], [-5.7, -7.6, 0.4, 0.4, 'o'], [-1.9, -9.6, 0.34, 0.34, 'o'], [2.6, -9.2, 0.42, 0.42, 'o'], [6, -5.4, 0.36, 0.36, 'o'], [6.9, -8.8, 0.32, 0.32, 'o'], [-3.7, -5.6, 0.85, 0.75, 'o'], [-1.72, -2.66, -1.64, -2.14], [-1.5, -3.4, 0.09, 0.09, 'o'], [1.45, -3.4, 0.09, 0.09, 'o'], [4.4, -3.4, 0.09, 0.09, 'o']] },
}
/** x, z: the rungs. at: where you hang while climbing. foot, head: where you stand below and above. You face +x. */
export const LADDERS = {
  up: { x: 2.0, z: -2.05, y0: 0, y1: 2.55, at: 1.68, foot: [1.62, -2.05], head: [2.42, -2.05], from: 0, to: 1 },
  down: { x: -1.68, z: -2.4, y0: -2.8, y1: 0, at: -2.0, foot: [-2.1, -2.4], head: [-1.2, -2.4], from: -1, to: 0 },
}

/**
 * Doors hang in the wall between `a` and `b` and swing either way: whoever opens one pushes it away from them.
 * max: how far into b. A swing into a stops at BACK, clear of what stands there.
 * mid: centre of the opening, in the middle of the wall. n: from a to b. along: the way the door is wide.
 * hinge: which end of `along` the hinges are on (0 means a pair of leaves, one each side).
 */
export const BACK = 1.5
/** The cold cupboards, side by side: what is behind each door, the middle of it along the wall, and how high each shelf stands. */
export const COLD = { fridge: { box: [[0, 0.05, 2.07], [0.67, 1.8, 2.625]], z: 2.355, w: 0.54, y: [0.105, 0.42, 0.7, 0.97, 1.24, 1.5] }, freezer: { box: [[0, 0.05, 2.625], [0.67, 1.8, 3.012]], z: 2.815, w: 0.38, y: [0.105, 0.56, 0.9, 1.22, 1.5] } }
/** In front of one: x across it, y up, z out from the wall. */
export const inCold = (k) => (x, y, z) => [z, COLD[k].y[y] ?? y, COLD[k].z - x]
export const DOORS = {
  front: { a: 'porch', b: 'hall', mid: [0.42, -T / 2], n: [0, 1], along: [1, 0], w: 0.92, h: 2.08, hinge: 1, max: 1.5, name: 'front door', glass: true },
  living: { a: 'hall', b: 'living', mid: [-0.68, 2.35], n: [-1, 0], along: [0, 1], w: 0.9, h: 2.04, hinge: -1, max: 1.75, name: 'living room door' },
  bath: { a: 'living', b: 'bath', mid: [-5.06, -0.08], n: [0, -1], along: [1, 0], w: 0.82, h: 2.04, hinge: 1, max: 1.6, name: 'bathroom door' },
  kitchen: { a: 'hall', b: 'kitchen', mid: [1.52, 3.05], n: [1, 0], along: [0, 1], w: 0.9, h: 2.04, hinge: 1, max: 1.7, name: 'kitchen door' },
  back: { a: 'hall', b: 'garden', mid: [0.42, 5.48], n: [0, 1], along: [1, 0], w: 0.92, h: 2.08, hinge: 1, max: 1.5, name: 'back door', glass: true }, // straight through from the front door, in the same wall as the garden doors
  garden: { a: 'kitchen', b: 'garden', mid: [2.92, 5.48], n: [0, 1], along: [1, 0], w: 1.16, h: 2.08, hinge: 0, max: 1.85, name: 'garden doors', glass: true },
}
for (const [id, d] of Object.entries(DOORS)) d.id = id

export const WINDOWS = {
  living: { x0: 3.02, x1: 4.48, y0: 0.96, y1: 2.24 },
  desk: { x0: 7.08, x1: 8.12, y0: 1.02, y1: 2.12 }, // in the living room's south wall
  /** The living room's big window, as it stands in the garden's own wall: the view from that window is taken from here. */
  back: { x0: -4.62, x1: -3.16, y0: 0.96, y1: 2.24 },
  bath: { x0: 0.95, x1: 2.05, y0: 1.32, y1: 2.12 },
  kitchen: { x0: 0.92, x1: 1.98, y0: 1.14, y1: 2.12 },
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
