// The house's own surfaces: oak, plaster, brick, linen and the rest. They were painted from the recipes in
// tools/textures (npm run textures) and arrive as small images, because painting them here froze slow computers.
import * as THREE from 'three'
import SIZES from '../assets/textures/sizes.json'
import { lite } from './materials'

const URLS = import.meta.glob('../assets/textures/*.webp', { eager: true, query: '?url', import: 'default' })
const url = (name, kind, big) => URLS[`../assets/textures/${name}.${kind}.${big ? 'l' : 's'}.webp`] ?? URLS[`../assets/textures/${name}.${kind}.s.webp`]

/** Fetches every surface at the size this device can use. Returns { name: { map, normalMap, ormMap, size } }.
 *  The painted house has no dents, so it goes without the last two: 53 MB of graphics memory on Medium, 162 on High. */
export async function surfaces(renderer, tier) {
  const aniso = Math.min(tier ? 8 : 4, renderer.capabilities.getMaxAnisotropy()), out = {}
  const one = async (name, kind) => {
    const img = new Image(); img.src = url(name, kind, tier === 2)
    await img.decode() // off the main thread, so nothing stutters when it is first used
    const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true
    if (kind === 'map') t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  await Promise.all(Object.entries(SIZES).map(async ([name, size]) => {
    const [map, normalMap, ormMap] = await Promise.all((tier && !lite.flat ? ['map', 'normal', 'rough'] : ['map']).map((k) => one(name, k)))
    out[name] = { map, normalMap, ormMap, size }
  }))
  let n = 0; for (const t of Object.values(out)) for (const m of [t.map, t.normalMap, t.ormMap]) if (m) { renderer.initTexture(m); if (++n % 4 === 0) await new Promise((ok) => setTimeout(ok)) }
  return out
}
