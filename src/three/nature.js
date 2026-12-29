// What the trees and the mountains are made from: sprays of real leaves, fir and pine boughs, the far trees, bare rock, and the worn-down valley.
// Made by tools/build-leaves.mjs, build-valley.mjs and build-forest.mjs from CC0 photographs; under one megabyte altogether.
import * as THREE from 'three'

const url = Object.fromEntries(Object.entries(import.meta.glob('../assets/nature/*', { eager: true, query: '?url', import: 'default' })).map(([k, v]) => [k.split('/').pop(), v]))
export const nature = {}
export const bring = () => (bring.got ??= Promise.all([
  ...['spray', 'bough', 'pine', 'trees', 'rock', 'valley'].map(async (n) => {
    const img = new Image(); img.src = url[n + '.webp']; await img.decode()
    const t = nature[n] = new THREE.Texture(img); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true
    if (n === 'rock') t.wrapS = t.wrapT = THREE.RepeatWrapping; if (n === 'valley') { t.wrapS = THREE.RepeatWrapping; t.flipY = false }
  }),
  fetch(url['valley.bin']).then((r) => r.arrayBuffer()).then((b) => { nature.heights = new Uint16Array(b) }),
]))
