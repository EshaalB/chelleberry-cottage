// The model library: things made by people who make models for a living, brought in when a room needs them.
// The originals, their authors and licences are in assets-src/; tools/build-models.mjs makes these files.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { vary, lite } from './materials'
import { wx } from './weather'

const files = import.meta.glob('../assets/models/*.glb', { query: '?url', import: 'default', eager: true })
const url = Object.fromEntries(Object.entries(files).map(([k, v]) => [k.split('/').pop().slice(0, -4), v]))
export const NAMES = Object.keys(url)
/** Sizes the originals got wrong, set right in one place: a microwave is not a metre wide. */
const SCALE = { microwave: 0.47, kettle: 0.8, 'garden-gloves': 0.9, kiwi: 0.8, apple: 0.85, pomegranate: 0.8 }
/** Photographs taken too dark for what they show: how much paler, in red, green and blue. */
const PALE = { apple: [2, 1.9, 1.3], pear: [1.6, 1.45, 1.1], bun: [1.7, 1.35, 1] }

const loader = new GLTFLoader(), got = {}
/** One material each for indoors and out: outside it has to be able to get wet. */
const dress = (m, out) => {
  const q = m.clone(); q.name = m.name
  if (lite.on) { q.normalMap = q.roughnessMap = q.metalnessMap = q.aoMap = null; q.roughness = Math.max(q.roughness * 0.7, 0.4); q.metalness *= 0.5 } // the light picture: colour only
  for (const t of [q.map, q.normalMap, q.roughnessMap, q.metalnessMap, q.aoMap]) if (t) t.anisotropy = 16 // steady when seen at a slant
  if (q.transparent) { q.depthWrite = false; if (/glass/i.test(q.name)) { q.opacity = Math.min(q.opacity, 0.22); q.roughness = 0.06; q.envMapIntensity = 1.8 } return q }
  if (out) q.userData.wet = () => [wx.uWet, 0]
  return vary(q, 0.35)
}
/** Fetches a model once and keeps its pieces: { piece: [{ geometry, material, matrix }] }. */
export const load = (name) => (got[name] ??= (async () => {
  if (!url[name]) throw new Error(`No model called ${name}`)
  const { scene } = await loader.loadAsync(url[name]), parts = {}, k = SCALE[name] ?? 1
  scene.scale.setScalar(k); scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    if (!o.isMesh) return
    if (PALE[name]) o.material.color.setRGB(...PALE[name])
    let n = o; while (n.parent && n.parent !== scene && !n.name) n = n.parent
    // three splits a mesh with two materials into children named after it, with a number on the end
    const id = (o.parent !== scene && o.parent.name) || n.name || 'body'
    ;(parts[id] ??= []).push({ geometry: o.geometry, matrix: o.matrixWorld.clone(), src: o.material, mats: {} })
  })
  return parts
})())

/**
 * A copy of a model, or of some of its pieces. Geometry, textures and materials are shared by every copy.
 * piece: one name, a list, or nothing for all of it. Each piece is a child you can find by name and move.
 */
export async function prop(name, { piece, p = [0, 0, 0], r = [0, 0, 0], s = 1, out = false, cast = true, split = false, loose } = {}) {
  const parts = await load(name), want = piece ? [].concat(piece) : Object.keys(parts), g = new THREE.Group()
  g.name = name
  for (const id of want) {
    const h = split ? g.add((() => { const q = new THREE.Group(); q.name = id; return q })()).children.at(-1) : g
    for (const q of parts[id] ?? []) {
      const m = new THREE.Mesh(q.geometry, (q.mats[out] ??= dress(q.src, out)))
      m.name = id; m.applyMatrix4(q.matrix); m.castShadow = cast && !m.material.transparent; m.receiveShadow = true; h.add(m)
    }
  }
  g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s)
  if (loose) g.userData.loose = loose // it can be picked up: { id, name, on: [ids of what it rests on] }
  return g
}
/** The same thing many times over in one draw: at = [[position, rotation, scale], …]. */
export async function many(name, piece, at, { out = false } = {}) {
  const parts = await load(name), g = new THREE.Group(), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3()
  g.name = name
  for (const part of parts[piece ?? 'body']) {
    const i = new THREE.InstancedMesh(part.geometry, (part.mats[out] ??= dress(part.src, out)), at.length)
    at.forEach(([p, r = [0, 0, 0], s = 1], k) => i.setMatrixAt(k, m.compose(v.set(...p), q.setFromEuler(e.set(...r)), w.setScalar(s)).multiply(part.matrix)))
    i.castShadow = i.receiveShadow = true; g.add(i)
  }
  return g
}
