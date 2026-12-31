// TEMPORARY, for choosing the garden's look: add ?grass=b&trees=b&view=b (or c) to the address. Once chosen, the numbers move
// into grass.js, fir.js and land.js and this file goes.
const q = new URLSearchParams(globalThis.location?.search ?? '')
const pick = (name, set) => set[q.get(name)] ?? set.a

export const GRASS = pick('grass', {
  a: { tall: 0.36, clump: 0.34, wide: 1, root: '.13, .17, .14', soft: 0 }, // as it is
  b: { tall: 0.21, clump: 0.26, wide: 1.6, root: '.46, .54, .36', soft: 0.6 }, // a short, even, soft lawn
  c: { tall: 0.33, clump: 0.6, wide: 1.45, root: '.3, .4, .25', soft: 0.3 }, // a meadow in broad tufts
})
export const TREES = pick('trees', {
  a: { deep: '#31462f', pale: '#62733f', blue: '#38564a', wide: 1 },
  b: { deep: '#3d5a38', pale: '#86934c', blue: '#466b55', wide: 1.18 }, // fuller, warmer
  c: { deep: '#2f4a46', pale: '#557a63', blue: '#3c5f68', wide: 0.95 }, // cool blue-green
})
export const VIEW = pick('view', {
  a: { haze: 0.0028, mist: 1, rock: 1 },
  b: { haze: 0.0052, mist: 1.9, rock: 0.45 }, // soft and misty, one ridge behind another
  c: { haze: 0.0036, mist: 1.25, rock: 0.2 }, // smooth painted mountains, little grain
})
