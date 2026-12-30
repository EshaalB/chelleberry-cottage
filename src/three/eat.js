// Food that can be eaten. A bite is really taken out of the model: what lies past the bite isn't drawn. The models are
// empty shells, so where you would see into one, the face of the bite is worked out along your line of sight and drawn
// instead, at its own distance and with its own light: it is solid all the way through.
import * as THREE from 'three'
import { tube, sheet, tint, merge, V } from './geo'

// what is in each is said out loud the first time you have some
const EAT = {
  cake: { n: 8, wedge: true, crumb: '#c98a4e', cream: '#fdf1dc', verb: 'Eat a slice', with: 'Carrot cake: carrots, flour, eggs, sugar, walnuts, butter' },
  'berry-cake': { n: 8, wedge: true, crumb: '#4a2614', cream: '#2f170d', verb: 'Eat a slice', with: 'Chocolate cake: cocoa, flour, eggs, sugar, butter, strawberries' }, bun: { airy: true, n: 4, crumb: '#efdcb2', verb: 'Eat the bun', with: 'Bread bun: flour, milk, butter, yeast, sesame' },
  lychee: { n: 1, crumb: '#f2ece2', verb: 'Peel and eat the lychee', with: 'Lychee: cool and sweet, with one big stone' },
  croissant: { airy: true, n: 4, crisp: true, crumb: '#ecd3a0', verb: 'Eat the croissant', with: 'Butter croissant: flour, butter, milk, yeast' },
  tomatoes: { n: 2, crumb: '#c43a22', verb: 'Eat the tomato' }, strawberries: { n: 1, crumb: '#e8837a', verb: 'Eat the strawberry' }, peppers: { n: 4, crisp: true, crumb: '#ecc25a', verb: 'Eat the pepper' },
  carrots: { n: 5, crisp: true, crumb: '#e58a3c', verb: 'Eat the carrot' }, lettuce: { n: 4, crisp: true, thin: true, crumb: '#b8cf86', verb: 'Eat some lettuce' }, apples: { n: 5, crisp: true, crumb: '#f3e8c4', verb: 'Eat the apple' },
  pomegranate: { n: 5, crumb: '#a3203a', verb: 'Eat some pomegranate' }, bananas: { n: 5, bunch: true, verb: 'Take a banana' }, banana: { n: 5, crumb: '#f1e4b4', verb: 'Eat the banana' },
  // these are for the pan; once cooked they are gone until tomorrow
  ...Object.fromEntries([...[1, 2, 3, 4].map((i) => `onion-${i}`), ...[1, 2, 3].map((i) => `potato-${i}`), ...[1, 2, 3, 4, 5, 6].map((i) => `egg-${i}`)].map((k) => [k, { n: 1 }])),
  'baked-potato': { n: 4, crumb: '#f6e6b4', verb: 'Eat the baked potato', with: 'Baked potato: crisp outside, soft in the middle' },
  orange: { n: 4, crumb: '#f0a03a', verb: 'Eat the orange' }, pear: { n: 4, crisp: true, crumb: '#f3ecc6', verb: 'Eat the pear' }, peach: { n: 4, crumb: '#f2b45e', verb: 'Eat the peach' },
  // bread; and things you take from what they are kept in: pick is the colour of a mouthful
  slice: { airy: true, n: 4, crumb: '#efdcb2', verb: 'Eat the bread' }, loaf: { airy: true, n: 6, crumb: '#efdcb2', verb: 'Tear off some bread', with: 'White bread: flour, water, yeast, salt' }, tin: { n: 1 }, rice: { n: 6 }, lentils: { n: 6 }, pasta: { n: 6 }, noodles: { n: 1 }, crisps: { n: 8, crisp: true, pick: '#f2c552', verb: 'Eat some crisps', with: 'Crisps: potatoes, sunflower oil, salt' }, biscuits: { n: 6, crisp: true, pick: '#d19a55', verb: 'Eat a biscuit', with: 'Butter biscuits: flour, butter, sugar' }, rusks: { n: 6, crisp: true, pick: '#c98a44', verb: 'Eat a rusk', with: 'Rusks: wheat flour, sugar, cardamom' }, almonds: { n: 6, crisp: true, pick: '#a5683a', verb: 'Eat some almonds' }, honey: { n: 10, pick: '#e09a1c', verb: 'Have a little honey' }, jam: { n: 10, pick: '#b02c34', verb: 'Have a little jam', with: 'Strawberry jam: strawberries, sugar, lemon' }, peanut: { n: 10, pick: '#b9813f', verb: 'Have some peanut butter', with: 'Peanut butter: peanuts, salt' }, oats: { n: 6 }, peas: { n: 5 },
  milk: { n: 6, sip: true, verb: 'Drink some milk' }, berries: { n: 6, pick: '#39406a', verb: 'Eat some berries' }, yogurt: { n: 3, pick: '#f4efe4', verb: 'Eat some yogurt' }, dates: { n: 6, pick: '#5a2d16', verb: 'Eat a date' }, walnuts: { n: 6, crisp: true, pick: '#b58a58', verb: 'Eat some walnuts' }, olives: { n: 6, pick: '#6a7430', verb: 'Eat an olive' }, cornflakes: { n: 5, crisp: true, pick: '#e0a03c', verb: 'Eat a handful' },
  'burger-chicken': { airy: true, stack: true, n: 5, crumb: '#f0dcb8', verb: 'Bite the burger', with: 'Chicken burger, halal: fried chicken, cheese, tomato, lettuce, a sesame bun' }, 'burger-beef': { airy: true, stack: true, n: 5, crumb: '#8a5234', verb: 'Bite the burger', with: 'Beef burger, halal: beef, cheese, tomato, lettuce, a sesame bun' },
  pizza: { n: 8, wedge: true, crumb: '#edcf96', cream: '#f0b94a', verb: 'Eat a slice', with: 'Chicken pizza, halal: chicken, cheese, tomato, peppers, olives' }, roti: { n: 4, thin: true, crumb: '#ecc88c', verb: 'Tear off some roti', with: 'Roti: wholewheat flour, water' },
  tender: { n: 3, crumb: '#f6ead4', crisp: true, verb: 'Eat the tender', with: 'Chicken tenders, halal: chicken breast, flour, crumbs, spices' }, strip: { n: 3, crumb: '#f6ead4', crisp: true, verb: 'Eat the strip', with: 'Chicken strips, halal: chicken breast, flour, crumbs, chilli' },
  drumstick: { n: 4, crumb: '#f0dcbc', crisp: true, verb: 'Eat the fried chicken', with: 'Fried chicken, halal: chicken, flour, spices' }, samosa: { n: 3, crumb: '#e0b55e', crisp: true, verb: 'Eat the samosa', with: 'Samosa: potato, peas, cumin, pastry' },
  mince: { n: 1 }, chicken: { n: 1 }, spice: { n: 12 }, cardamom: { n: 12 }, sugar: { n: 12 }, 'tea-tin': { n: 12 }, ice: { n: 6, crisp: true, pick: '#dcebf0', verb: 'Crunch some ice' },
  icecream: { n: 6, pick: '#fbe9bd', verb: 'Eat some ice cream', with: 'Ice cream: milk, cream, sugar' }, mangoes: { n: 5, crumb: '#ffb52e', verb: 'Eat the mango', with: 'A chaunsa, by the look of it' },
  kiwi: { n: 3, crumb: '#8fae3a', verb: 'Eat the kiwi' }, avocado: { n: 4, crumb: '#cdd583', verb: 'Eat the avocado' }, lemon: { n: 3, crumb: '#f0de84', verb: 'Bite the lemon' },
  'apple-1': { n: 5, crisp: true, crumb: '#f3e8c4', verb: 'Eat the apple' }, 'apple-2': { n: 5, crisp: true, crumb: '#f3e8c4', verb: 'Eat the apple' },
}
/** The entry for a thing by its id: tomatoes-2 is a tomato like any other. */
export const edible = (id) => EAT[id] ?? EAT[id.replace(/-\d+$/, '')]
/** The separate shells a model is made of, each as its own list of corners. */
export function shells(geo) {
  const p = geo.attributes.position, ix = geo.index.array, up = Array.from({ length: p.count }, (_, i) => i), at = new Map(), parts = new Map()
  const top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(5)).join(); if (at.has(k)) up[i] = at.get(k); else at.set(k, i) }
  for (let i = 0; i < ix.length; i += 3) { up[top(ix[i])] = top(ix[i + 1]); up[top(ix[i + 1])] = top(ix[i + 2]) }
  for (let i = 0; i < ix.length; i += 3) { const k = top(ix[i]); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(ix[i], ix[i + 1], ix[i + 2]) }
  return [...parts.values()]
}
/** The bunch, taken apart: each banana in it is a piece of its own, so the one you take is the one that goes. */
export function bunch(g) {
  const m = g.children.find((q) => q.isMesh), geo = (m.geometry = m.geometry.clone()), v = new THREE.Vector3(), list = shells(geo)
  m.userData.whole = true // simplified, they would grow together
  g.userData.left = (n) => geo.setIndex(list.slice(list.length - n).flat())
  /** One of them by itself, lying along x with the stalk at the far end. at: where its middle was, in the bunch's own metres. */
  g.userData.one = (i) => {
    const src = list[i % list.length], id = [...new Set(src)], no = new Map(id.map((q, k) => [q, k])), out = new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(geo.attributes)) { const w = a.itemSize, f = new Float32Array(id.length * w); id.forEach((q, j) => { for (let e = 0; e < w; e++) f[j * w + e] = a.getComponent(q, e) }); out.setAttribute(k, new THREE.BufferAttribute(f, w)) }
    out.setIndex(src.map((q) => no.get(q))); out.applyMatrix4(m.matrix)
    const q = out.attributes.position, far = (c) => { let b = 0, d = 0; for (let j = 0; j < q.count; j++) { const l = v.fromBufferAttribute(q, j).distanceToSquared(c); if (l > d) { d = l; b = j } } return new THREE.Vector3().fromBufferAttribute(q, b) }
    out.computeBoundingBox(); const c = out.boundingBox.getCenter(new THREE.Vector3()), a = far(c), b = far(a), dir = (a.y > b.y ? a.clone().sub(b) : b.clone().sub(a)).normalize()
    out.translate(-c.x, -c.y, -c.z).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(1, 0, 0)))
    out.computeBoundingBox(); const e = out.boundingBox.getCenter(new THREE.Vector3()); out.translate(-e.x, -e.y, -e.z)
    const o = new THREE.Mesh(out, m.material); o.castShadow = o.receiveShadow = true; o.userData.whole = true
    const h = new THREE.Group(); h.add(o); h.scale.copy(g.scale)
    return { g: h, at: c }
  }
  return g
}
/** The same banana opened: the flesh, and the skin folded down round it. peel(0…1); flesh is what gets eaten. */
export function peeled(M) {
  const g = new THREE.Group(), R = 0.0155, bend = (x) => 0.02 * (1 - (x / 0.085) ** 2), pts = (a, b) => Array.from({ length: 9 }, (_, i) => { const x = a + ((b - a) * i) / 8; return [x, bend(x), 0] })
  const wax = (geo) => { const m = new THREE.Mesh(geo, M.wax); m.castShadow = m.receiveShadow = true; m.userData.whole = true; return m }
  const flesh = wax(tint(tube(pts(-0.082, 0.084), R, { seg: 40, rs: 18, taper: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.02 + t * 0.97)), 0.42) }), '#f1e6bd'))
  const skin = wax(merge([tint(tube(pts(-0.092, -0.004), R + 0.0018, { seg: 24, rs: 18, taper: (t) => Math.min(1, 0.16 + Math.pow(t, 0.5) * 1.1) }), '#d8ab2c')])), flaps = [0, 1, 2, 3].map((i) => {
    const o = new THREE.Group(), f = new THREE.Group(), curl = (s) => (u, v) => { const a = (u - 0.5) * 1.5, r = (R + 0.0018 - s) * (1 - v * v * 0.75); return V(v * 0.085, Math.cos(a) * r + v * v * 0.02, Math.sin(a) * r) }
    f.add(wax(merge([tint(sheet(6, 12, curl(0)), '#d8ab2c'), tint(sheet(6, 12, curl(0.0009)), '#efe2b0')]))); f.children[0].material = M.wax.clone(); f.children[0].material.side = THREE.DoubleSide
    o.rotation.x = i * Math.PI / 2; o.position.set(-0.005, bend(-0.005), 0); o.add(f); g.add(o); return f
  })
  g.add(flesh, skin); g.userData.flesh = flesh; g.userData.peel = (k) => flaps.forEach((f, i) => { f.rotation.z = (1.75 + (i % 2) * 0.3) * k; f.position.y = -0.004 * k }); g.userData.peel(1)
  return g
}
/** Gives every part of `g` a copy of its material that can be bitten into. c: the middle, in the thing's own frame. */
export function bitable(g, c, { crumb, wedge, thin, cream, airy, stack }) {
  const u = { uC: { value: c }, uAx: { value: new THREE.Vector3(1, 0, 0) }, uEnd: { value: 9 }, uBow: { value: 10 }, uFrom: { value: 0 }, uLo: { value: 0 }, uHi: { value: 7 }, uCore: { value: 0 }, uCrumb: { value: new THREE.Color(crumb) }, uCream: { value: new THREE.Color(cream ?? crumb) }, uWedge: { value: wedge ? 1 : 0 }, uRim: { value: new THREE.Vector2() }, uSolid: { value: thin ? 0 : 1 }, uAiry: { value: airy ? 1 : 0 }, uStack: { value: stack ? 1 : 0 } }
  g.updateWorldMatrix(true, true)
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); g.matrixWorld.decompose(p, q, s)
  const frame = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)).invert(), made = []
  if (wedge) { const b = new THREE.Box3(), at = new THREE.Vector3(); g.traverse((m) => { const a = m.isMesh && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i += 7) b.expandByPoint(at.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(frame)) }); u.uRim.value.set(Math.min(b.max.x - c.x, b.max.z - c.z) * 0.97, b.max.y - c.y) } // how far the cake itself reaches
  const all = []; g.traverse((m) => all.push(m)); all.forEach((m) => {
    if (!m.isMesh) return
    const was = m.userData.uncut ?? m.material, mat = was.clone(), to = { value: new THREE.Matrix4().multiplyMatrices(frame, m.matrixWorld) }
    m.userData.uncut = was; mat.side = THREE.DoubleSide
    mat.onBeforeCompile = (sh, r) => {
      was.onBeforeCompile?.(sh, r); Object.assign(sh.uniforms, u, { uTo: to })
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBite, vEye, vAt; uniform mat4 uTo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBite = (uTo * vec4(position, 1.)).xyz; vEye = (uTo * inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = mvPosition.xyz;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vBite, vEye, vAt; uniform vec3 uC, uAx, uCrumb, uCream; uniform float uEnd, uBow, uFrom, uLo, uHi, uCore, uWedge, uSolid, uAiry, uStack; uniform vec2 uRim; uniform highp mat4 projectionMatrix;
        float crumbs(vec3 p){ p = fract(floor(p * 420.) * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        // the holes the yeast left: how far it is to the middle of the nearest one
        float holes(vec3 p){ vec3 c = floor(p), f = p - c; float m = 1.; for (int i = 0; i < 27; i++) { vec3 o = vec3(i % 3, (i / 3) % 3, i / 9) - 1., h = fract(sin(vec3(dot(c + o, vec3(12.7, 31.1, 7.4)), dot(c + o, vec3(26.9, 18.3, 24.6)), dot(c + o, vec3(11.3, 27.1, 12.4)))) * 4375.5); m = min(m, length(o + h - f)); } return m; }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        bool flesh = !gl_FrontFacing && uWedge > .5; float along = 1.; gl_FragDepth = gl_FragCoord.z;
        { vec3 bq = vBite - uC;
          if (uWedge > .5) { float a = mod(atan(bq.z, bq.x) - uFrom, 6.28319); if (a < uLo || a >= uHi || length(bq.xz) < uCore + .0022 * sin(a * 15. + bq.y * 70.) + .0014 * sin(a * 37. - bq.y * 130.)) discard;
            if (flesh) { // the face the knife left: where the line from your eye goes in through one of its two sides
              vec3 o = vEye - uC, d = vBite - vEye; float best = 0.;
              for (int i = 0; i < 2; i++) { float e = uFrom + (i == 0 ? uLo : min(uHi, 6.28319)); vec2 along2 = vec2(cos(e), sin(e)), n = vec2(-along2.y, along2.x); float t = -dot(o.xz, n) / dot(d.xz, n); float far = dot(o.xz + d.xz * t, along2); if (t > best && t < 1. && far > uCore && far < uRim.x && o.y + d.y * t < uRim.y) best = t; }
              if (best > 0.) { along = best; vec4 at = projectionMatrix * vec4(vAt * best, 1.); gl_FragDepth = gl_DepthRange.near + gl_DepthRange.diff * (at.z / at.w * .5 + .5); } } }
          else { float al = dot(bq, uAx); vec3 off = bq - uAx * al; if (al > uEnd + dot(off, off) * uBow) discard;
            if (!gl_FrontFacing && uSolid > .5) { // where does the line from your eye to here go in through the bite?
              vec3 o = vEye - uC, d = vBite - vEye; float ao = dot(o, uAx), ad = dot(d, uAx); vec3 po = o - uAx * ao, pd = d - uAx * ad;
              float A = uBow * dot(pd, pd), B = 2. * uBow * dot(po, pd) - ad, C = uBow * dot(po, po) + uEnd - ao, D = B * B - 4. * A * C;
              if (D > 0.) { float q = sqrt(D), t = B < 0. ? (-B + q) / (2. * A) : 2. * C / (-B - q);
                if (t > 0. && t < 1.) { flesh = true; along = t; vec4 at = projectionMatrix * vec4(vAt * t, 1.); gl_FragDepth = gl_DepthRange.near + gl_DepthRange.diff * (at.z / at.w * .5 + .5); } } } } }
        vec3 inside = mix(vEye, vBite, along);`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nif (flesh) { float bun = 1.; vec3 fill = uCrumb;
          if (uStack > .5) { // what is between the two halves of the bun, from the bottom up
            float y = inside.y - uC.y + .0352 + sin(inside.x * 310. + inside.z * 190.) * .0009 + sin(inside.z * 530.) * .0005; bun = step(y, .0145) + step(.0392, y);
            fill = bun > .5 ? vec3(.90, .72, .43) : y < .0188 ? vec3(.24, .43, .07) : y < .0312 ? uCrumb : y < .0346 ? vec3(.92, .46, .04) : vec3(.62, .06, .02); }
          diffuseColor.rgb = fill * (.94 + .1 * step(.8, crumbs(inside * .4)));
          if (uAiry > .5 && bun > .5) { float h = holes((inside - uC) * 210.), w = fwidth(h) + .05; diffuseColor.rgb *= mix(vec3(.8, .66, .48), vec3(1.08), smoothstep(.22 - w, .42 + w, h)); }
          if (uWedge < .5) diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .5, .3), uAiry * bun * (1. - smoothstep(.0008, .0035, distance(vBite, vEye) * (1. - along))));
           if (uWedge > .5) { vec3 q = inside - uC; float w = fwidth(q.y) + .0004; diffuseColor.rgb = mix(diffuseColor.rgb, uCream, max((1. - smoothstep(.0035, .0035 + w, abs(q.y + .016))), max(smoothstep(.086, .087, length(q.xz)), smoothstep(.0125, .0135, q.y)))); } }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (flesh) { vec3 v = vAt * along; normal = uWedge > .5 ? normalize(-vAt) : normalize(cross(dFdx(v), dFdy(v))); }')
      sh.fragmentShader = sh.fragmentShader.replaceAll('* uShine *', '* (flesh && uAiry > .5 ? 0. : uShine) *') // bread is dry inside
    }
    mat.customProgramCacheKey = () => `${was.customProgramCacheKey?.() ?? ''}|bite`
    m.material = mat; made.push([m, mat, was])
  })
  return { u, off() { for (const [m, mat, was] of made) { if (m.material === mat) m.material = was; mat.dispose() } } }
}
