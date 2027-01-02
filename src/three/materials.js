import * as THREE from 'three'
import { time } from './fx'
import { wx, DRY, RINGS, DAPPLE, DOWN } from './weather'
import BRUSH from '../assets/brush.webp'
// The tip of a turned shape can have a normal with no length. Normalizing that gives NaN, and the glow then spreads one such dot over the whole picture as black.
THREE.ShaderChunk.beginnormal_vertex = THREE.ShaderChunk.beginnormal_vertex.replace('vec3 objectNormal = vec3( normal );', 'vec3 objectNormal = dot( normal, normal ) > 1e-8 ? vec3( normal ) : vec3( 0., 1., 0. );')

/** The brush marks every painted surface shares (tools/build-brush.mjs). Grey until the picture has arrived, which changes nothing. */
export const brush = { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1) }; brush.value.needsUpdate = true
new THREE.TextureLoader().loadAsync(BRUSH).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; brush.value = t }, () => {})

// A soft, room-sized variation layered over every tiling texture: hands, dust and
// sunlight never wear a surface evenly, and it hides the repeat.
const VARY = /* glsl */ `
float vh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// all eight corners at once: the same numbers as asking for each, for a fraction of the work, and it compiles much sooner
float vn(vec3 x){ vec3 i = floor(x), f = fract(x), a = fract(i * .3183099 + .1) * 17., b = fract((i + 1.) * .3183099 + .1) * 17.; f = f*f*(3.-2.*f);
  vec4 X = vec4(a.x, b.x, a.x, b.x), Y = vec4(a.y, a.y, b.y, b.y), S = X + Y, P = X * Y, h = mix(fract(P * a.z * (S + a.z)), fract(P * b.z * (S + b.z)), f.z);
  vec2 q = mix(h.xz, h.yw, f.x); return mix(q.x, q.y, f.y); }
`
/** Soft shade round the foot of everything that stands in a room, from the floor plan: what corner shading does on the strong settings, for one look at a small picture. */
export const base = { map: { value: null }, at: { value: new THREE.Vector4() }, k: { value: 0 } }
/** craft: 1 while a room of the house is drawn, whose lines all lean a little. The world sets it before each room. */
export const cut = { value: 99 }, craft = { value: 0 }, craftIn = { value: new THREE.Vector4() }, keep = { value: new THREE.Vector4(-1e3, -1e3, 1e3, 1e3) } // the room's own walls: x0, z0, x1, z1. cut: nothing stands higher than this, as when you lower the walls of a doll's house. keep: what lies outside these lines is folded flat, so the garden brings no wall or roof of its own
/** Where daylight comes into the room being drawn: up to two openings, each with how much it lets in. k: how much of the soft light is daylight. Near a window a room is bright, and it gets darker the further in you go. */
export const ports = { at: { value: [new THREE.Vector4(), new THREE.Vector4()] }, k: { value: 0 }, sky: { value: new THREE.Vector3() } }
/** The baked light of one room (bake.js). to: from the world into that room's own metres. */
const none = new THREE.Data3DTexture(new Uint8Array([255, 0]), 1, 1, 1); none.format = THREE.RGFormat; none.needsUpdate = true
export const bake = { map: { value: none }, min: { value: new THREE.Vector3() }, inv: { value: new THREE.Vector3() }, to: { value: new THREE.Matrix4() }, k: { value: 0 } }
/**
 * One shader for nearly everything. What differs (wear, cloth pattern, nap) is a number, not
 * a new program, because compiling programs is what makes a 3D page slow to open.
 */
// Every material asks these two for its light. A lamp that is out, or out of reach, is now skipped instead of being worked out and
// multiplied by nothing, and the soft edge of a lamp's shadow takes four looks instead of nine.
const C = THREE.ShaderChunk
C.lights_fragment_begin = C.lights_fragment_begin.replace(/(get(?:Point|Spot)LightInfo\([^;]+;)([\s\S]*?)(RE_Direct\([^;]+;)/g, '$1\n\t\tif ( directLight.visible ) {$2$3\n\t\t}')
// The shadow of a bare lamp, with an edge that fades evenly: nine looks at the map, weighed by where the point lies between its squares. Three.js looks at spread out places, which showed as steps
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/shadow = \(\s*texture2DCompare\( shadowMap, cubeToUV[\s\S]*?\( 1\.0 \/ 9\.0 \);/, `vec2 size = vec2( 1. ) / texelSize, at = cubeToUV( bd3D, texelSize.y ) * size, f = fract( at ), mid = floor( at ) + .5; vec3 wx = vec3( .5 * ( 1. - f.x ) * ( 1. - f.x ), .5 + f.x * ( 1. - f.x ), .5 * f.x * f.x ), wy = vec3( .5 * ( 1. - f.y ) * ( 1. - f.y ), .5 + f.y * ( 1. - f.y ), .5 * f.y * f.y );
				shadow = ${[-1, 0, 1].map((y) => `wy[ ${y + 1} ] * ( ${[-1, 0, 1].map((x) => `wx[ ${x + 1} ] * texture2DCompare( shadowMap, ( mid + vec2( ${x}., ${y}. ) ) * texelSize, dp )`).join(' + ')} )`).join(' + ')};`)
export const lite = { on: false } // weak graphics: leave out the layered noise, which every pixel would otherwise pay for
const BOARDS = { kind: { value: 5 }, color: { value: new THREE.Color(0.62, 0.6, 0.58) } } // tongue and groove
const drawn = (kind) => ({ kind: { value: kind }, color: { value: new THREE.Color(0.5, 0.5, 0.5) } }), PLAIN = drawn(0)
/** How an anime background is painted: true material and true light, simply put. The colour of a surface is one calm colour carrying the grain of
 *  the real thing, planks and bricks are drawn as shapes, light turns warm where it ends, and shade is filled by the sky above and the floor below. */
export const FLAT = {
  head: `uniform highp sampler3D uBake; uniform mat4 uBakeTo; uniform vec3 uBakeMin, uBakeInv; uniform float uBakeK; uniform vec3 uPortSky; uniform sampler2D uBrush, uTread; uniform vec4 uFootAt; uniform float uFootK; uniform vec4 uIn; uniform vec3 uLift; uniform float uGrain, uDap; uniform vec3 uGust; uniform vec4 uPort[2]; uniform float uPortK, uPlaster, uRelief; float crease = 1.;\n#define ROOMY\n`, tail: `// tiles set by hand: each a touch off level and rounded at its edge. Plaster: the sweeps of the trowel. Both in metres
    float tileH(vec2 uv){ vec2 g = uv * 6., f = fract(g) - .5, id = floor(g); return dot(f, vec2(vh(vec3(id, 1.)), vh(vec3(id, 2.))) - .5) * .0042 + .0013 * smoothstep(0., .014, (.5 - max(abs(f.x), abs(f.y))) * .1); }
    float wallH(vec3 p){ return vn(p * vec3(4.4, 5.6, 4.4)) * .0062 + vn(p * vec3(19., 15., 19.)) * .0009; }
    float N(vec2 p){ return vn(vec3(p, 2.)); }
    // brush marks lie flat on whichever way a surface faces; along the grain where there is grain
    vec3 strokes(vec3 p, vec3 n, float s){ vec3 a = abs(n), dx = dFdx(p), dy = dFdy(p); s = 1. / s; return a.y > max(a.x, a.z) ? textureGrad(uBrush, p.xz * s, dx.xz * s, dy.xz * s).rgb : a.x > a.z ? textureGrad(uBrush, p.zy * s, dx.zy * s, dy.zy * s).rgb : textureGrad(uBrush, p.xy * s, dx.xy * s, dy.xy * s).rgb; }` + DAPPLE,
  map: `#ifdef USE_MAP
    vec4 sampledDiffuseColor = texture2D(map, vMapUv);
    if (uWear > .01 && uPat < 8.5) { vec3 fine = texture2D(map, vMapUv, uNap > .001 ? .9 : -.2).rgb, soft = textureLod(map, vMapUv, 4.).rgb, calm = textureLod(map, vMapUv, 10.).rgb; if (uNap > .001) fine = mix(fine, soft, smoothstep(.1, .34, max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 40.)); // stitches too small for the screen become plain wool instead of beating against its squares
      // the grain without the blotches: only what is finer than a hand
      sampledDiffuseColor.rgb = mix(calm, soft, .3) * mix(vec3(1.), clamp(fine / max(soft, vec3(.02)), .45, 1.7), uGrain); crease = dot(fine, vec3(1.)) / max(dot(soft, vec3(1.)), .06); }
    else if (uWear > .01 && uPat < 9.5) crease = dot(sampledDiffuseColor.rgb, vec3(1.)) / max(dot(textureLod(map, vMapUv, 4.).rgb, vec3(1.)), .06);
    crease = mix(1., clamp(crease, .35, 1.), uGrain); // how deep in the weave or the grain this is; far off it evens out by itself
    diffuseColor *= sampledDiffuseColor;
    #endif`,
  // 9: painted whole, shown as it is. 10: a rug; what is only red in its picture takes your colour, the cream and the blue stay
  color: `
    // out in the weather: rain runs down in streaks, splashes the foot of a wall and lets moss in there, and the sun bleaches what stands highest
    if (uOut > .5) { vec3 W = normalize((vec4(vNormal, 0.) * viewMatrix).xyz); float side = 1. - smoothstep(.3, .7, abs(W.y)), n = vn(vWp * vec3(3.1, 1.3, 3.1)), run = vn(vec3(vWp.x * 13., vWp.y * .7, vWp.z * 13.)) * .65 + vn(vec3(vWp.x * 41., vWp.y * 1.9, vWp.z * 41.)) * .35 * (1. - smoothstep(4., 11., length(vViewPosition))), low = 1. - smoothstep(.02, .62, vWp.y + (n - .5) * .5);
      diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.84, .83, .81), vec3(1.05), smoothstep(.2, .8, run)), side * (.25 + .75 * smoothstep(.45, .7, n))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.6, .61, .5), side * low * .55); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.36))), side * .18 * smoothstep(.8, 2.4, vWp.y) * step(uPat, 8.5)); }
    #ifdef USE_MAP
    if (uPat > 9.5) { vec3 t = texture2D(map, vMapUv).rgb; diffuseColor.rgb = t.ggb + diffuse * max(0., t.r - t.g) * 1.25; }
    #endif
    diffuseColor.rgb *= uLift; if (uWear > .01) {
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .33, .22), .07); // the mother colour, a warm oat: a little of it in everything indoors, so it all looks mixed on one palette
      vec3 Nw = normalize((vec4(vNormal, 0.) * viewMatrix).xyz); diffuseColor.rgb *= mix(.95, 1.04, smoothstep(0., 2.4, vWp.y));
      { float wash = vn(vWp * 1.3) * .6 + vn(vWp * 3.7 + 7.) * .4 - .5; diffuseColor.rgb *= 1. + wash * vec3(.13, .1, .05) * uGrain; } // laid on by hand: never quite the same colour twice, warmer here and cooler there
      if (uNap > .001 && uPat < 8.5) { float f = length(fwidth(vPat)) * 150., k = 1. - smoothstep(.45, 1.5, f); if (k > .01) diffuseColor.rgb *= 1. + (vn(vec3(vPat * vec2(11., 150.), 1.)) + vn(vec3(vPat * vec2(150., 11.), 5.)) - 1.) * .2 * k; } // thick and thin yarn, both ways: what you see of a weave from across the room

      #ifdef USE_MAP
      if (uPlaster > 1.5) { vec2 g = vMapUv * 6., f = abs(fract(g) - .5), id = floor(g); float e = .5 - max(f.x, f.y); diffuseColor.rgb *= .95 + .08 * vh(vec3(id, 3.)); diffuseColor.rgb *= mix(vec3(1.03, 1., .95), vec3(.97, 1., 1.02), vh(vec3(id, 4.))) * mix(.8, 1., smoothstep(.02, .16, e)) * (.95 + .1 * vn(vec3(g * 2.3, 6.))); } // every tile fired a little differently, the glaze thicker and darker toward its edge
      #endif
      if (uPlaster > .5 && uPlaster < 1.5) { vec3 q = vWp * vec3(2.2, 2.6, 2.2); float n = vn(q) * .6 + vn(q * 2.7 + 3.) * .4; diffuseColor.rgb *= 1. + (n - .5) * .085; } // laid on with a trowel, in sweeps about an arm long
      if (uPat > 8.5) {} else if (uPat > 7.5) { vec2 q = vPat * vec2(1.6, 34.); float f = fwidth(q.y); diffuseColor.rgb *= 1. - .09 * smoothstep(.52, .66, vn(vec3(q, 3.))) * (1. - smoothstep(.3, .9, f)); }
      else if (uPat > 6.5) { vec2 c = vPat / vec2(.225, .075); c.x += mod(floor(c.y), 2.) * .5; vec2 e = (.5 - abs(fract(c) - .5)) * vec2(.225, .075); float f = max(length(fwidth(vPat)), .0004), j = (1. - smoothstep(.004 - f * .2, .004 + f, min(e.x, e.y))) * min(1., .009 / f);
        diffuseColor.rgb *= 1. + (vh(vec3(floor(c), 4.)) - .5) * .15 * (1. - smoothstep(.015, .05, f)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4))) * 1.15 + .05, j * .6 * (1. - .75 * smoothstep(.004, .02, f))); }
      vec3 d = vec3(min(vWp.x - uIn.x, uIn.z - vWp.x), vWp.y, min(vWp.z - uIn.y, uIn.w - vWp.z)); float a = min(d.x, d.z), b = max(d.x, d.z); // how far into the corner this is
      float deep = min(b, max(a, d.y)); diffuseColor.rgb *= mix(vec3(.74, .64, .56), vec3(1.), smoothstep(-.15, .4, deep) * .5 + smoothstep(0., 1.3, deep) * .5);
      if (uFootK > .01) { float o = texture2D(uTread, (vWp.xz - uFootAt.xy) * uFootAt.zw).r * (1. - smoothstep(0., .55, vWp.y)) * step(-.3, vWp.y) * (1. - .6 * smoothstep(.02, .14, vWp.y));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.4, .31, .27), o * uFootK) * mix(vec3(1.), vec3(.82, .74, .68), uFootK * max((1. - smoothstep(-.1, .3, deep)) * .55, max(0., -Nw.y) * .8)); }
      { vec3 px = dFdx(vWp), py = dFdy(vWp), nx = dFdx(Nw), ny = dFdy(Nw); float p = max(length(px), length(py)), k = (dot(nx, px) + dot(ny, py)) / max(dot(px, px) + dot(py, py), 1e-9), near = (1. - smoothstep(.003, .0085, p)); // a clean light along each edge, and shade in every fold
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.16 + .015, smoothstep(60., 200., k) * near * .6);
        diffuseColor.rgb *= 1. - (uNap > .001 ? .1 : .24) * (1. - smoothstep(-110., -25., k)) * near; }
      if (uDap > .01) diffuseColor.rgb *= dappled(vWp.xz - vWp.y * ${DOWN}, uDap); }`,
  light: `
    #undef RE_Direct
    #define RE_Direct RE_Flat
    void RE_Flat(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
      float n = dot(geometryNormal, directLight.direction), small = clamp(abs(n) + 2. * crease * crease - 1., 0., 1.), k = small * mix(max(n, 0.), smoothstep(-.02, .5, n) * .8, .45); // small: threads and grain shade themselves, most where the light only grazes
      // round things stay round, but the shade gathers a little, as a painter would put it
      reflectedLight.directDiffuse += k * directLight.color * mix(vec3(1.1, .94, .85), vec3(1.), smoothstep(0., .42, n)) * BRDF_Lambert(material.diffuseColor); // light burns warm along the edge where it ends
      if (material.roughness < .78 && material.roughness >= .35) reflectedLight.directSpecular += small * max(n, 0.) * directLight.color * BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material); // a sheen on wood and paint
      else if (material.roughness < .35) { float h = max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.), s = 1. - material.roughness; reflectedLight.directSpecular += directLight.color * mix(vec3(.05), material.specularColor, .6) * s * smoothstep(1. - .05 * material.roughness - .002, 1. - .02 * material.roughness, h) * smoothstep(0., .1, n) * 1.6; }
    }`,
  /** Close to a lamp it gets brighter slowly, the way a painter would do it, and never burns out. */
  soft: `\n{ float l = dot(reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.04)), vec3(.3, .6, .1)); reflectedLight.directDiffuse *= 1.22 / (1. + .62 * l); reflectedLight.indirectDiffuse *= mix(1., crease, uPat > 8.5 && uPat < 9.5 ? .75 : .5);
  vec3 Pn = (vec4(normalize(normal), 0.) * viewMatrix).xyz; float up = Pn.y;
  float shade = 1.; if (uBakeK > 0.) { vec3 u = ((uBakeTo * vec4(vWp + Pn * .24, 1.)).xyz - uBakeMin) * uBakeInv; if (all(greaterThan(u, vec3(0.))) && all(lessThan(u, vec3(1.)))) { vec2 b = texture(uBake, u).rg; // corners and undersides gather shade, what sees a window is lit by it
    float open = smoothstep(.16, .8, b.r);\n    reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(.22 + .9 * open) + b.g * vec3(.34, .32, .27) * uPortK, uBakeK); reflectedLight.directDiffuse *= 1. + uBakeK * (open - .68) * .5; shade = mix(1., .45 + .8 * open, uBakeK); } }
#ifdef ROOMY
  if (uPortK > .01) { float g = 0.; for (int i = 0; i < 2; i++) { vec3 d = uPort[i].xyz - vWp; float q = dot(d, d); g += uPort[i].w * (.3 + .8 * max(0., dot(Pn, d) * inversesqrt(q + .01))) / (1. + q * .16); } reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(.7, .69, .68) + g * vec3(1.12, 1.17, 1.22), uPortK); reflectedLight.indirectDiffuse += diffuseColor.rgb * uPortSky * (.4 + .6 * g) * shade; } // and the sky's own light, which is there with every lamp off
#endif
  reflectedLight.indirectDiffuse *= mix(vec3(1., .985, .97), vec3(.97, .995, 1.05), up * .5 + .5); } // from above the shade takes the sky, from below the floor`,
  /** What you eat has to look good to eat: its own skin and crumb, light glowing a little way into it, a wet shine, and the thinnest brown edge. */
  food: `{ vec3 Vw = normalize(vViewPosition), Nw = normalize((vec4(normal, 0.) * viewMatrix).xyz); float v = dot(normal, Vw), fw = max(fwidth(v), .0001), d = length(vViewPosition);
      float g = dot(outgoingLight, vec3(.3, .6, .1)), eat = step(.01, uEdge); outgoingLight = max(vec3(0.), mix(vec3(g), outgoingLight, 1.08 + .34 * eat)) * .66 / (1. + .95 * max(0., g / max(dot(diffuseColor.rgb, vec3(.3, .6, .1)), .04) - .5)); // however bright the lamp, it keeps its colour
      float wob = (texture2D(uBrush, vLp.xy * 1.7 + vLp.z).b - .5) * .08, sh = dot(Nw, normalize(mix(vec3(.46, .74, .49), normalize(uPort[0].xyz - vWp + vec3(0., .6, 0.)), uPortK))) + wob, sw = max(fwidth(sh), uEdge > .01 ? .045 : .2); // the shade has an edge, soft as wet paint; on cloth it only fades
      outgoingLight *= mix(mix(vec3(.7, .7, .73), vec3(.84, .6, .47), eat), vec3(1.05, 1., .94), smoothstep(-.6, .35, sh)); outgoingLight += eat * diffuseColor.rgb * diffuseColor.rgb * vec3(1., .55, .3) * min(g, .7) * 1.15 * pow(1. - clamp(v, 0., 1.), 2.); // it lets light in: the edges glow with its own colour
      { vec3 a = diffuseColor.rgb; float w = smoothstep(.08, .5, (a.r - a.b) / max(a.r, .02)), gr = smoothstep(.04, .3, (a.g - a.r) / max(a.g, .02)); outgoingLight *= mix(vec3(1.), vec3(1.05, .95, .62), eat * w * (1. - gr)) * mix(vec3(1.), vec3(.86, .74, .62), eat * gr); } // sauce and crust lean to amber, never to pink; herbs stay a quiet green
      vec2 h = normal.xy - vec2(-.36, .5); h = mat2(.81, -.59, .59, .81) * h; outgoingLight += vec3(1., .94, .82) * max(min(g, .5), .14) * uShine * (1. - smoothstep(-fw, .012 + fw, length(h * vec2(.5, 1.25)) - .1));
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(.55, .4, .38), uEdge * (1. - smoothstep(1.4, 2.6, v / fw)) * (1. - smoothstep(.15, .4, fw)) * (1. - smoothstep(1.4, 3.2, d))); }`,
  env: `#if defined(USE_ENVMAP) && defined(STANDARD) && defined(ENVMAP_TYPE_CUBE_UV)
      iblIrradiance += getIBLIrradiance(geometryNormal); if (material.roughness < .78) radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
    #endif`,
}
/** The parts of the shader this one can never need: rain, moss and snow indoors, plaster and tiles on a mug. Left in, they made each shader take two and a half times as long to compile, and a first visit a minute long. */
const absent = ({ userData: { wet, trowel } }) => [...(wet ? [] : ['uOut > .5', 'uWet > .004', 'poolK > .01', 'uSnow > .01']), ...(trowel ? [] : ['uPlaster > .5 && uPlaster < 1.5', 'uPlaster > .5']), ...(trowel === 2 ? [] : ['uPlaster > 1.5'])]
export function vary(mat, amount = 1, pat = PLAIN, nap = 0) {
  mat.userData.vary = [amount, nap]; const lift = { value: new THREE.Vector3(...(mat.userData.lift ?? [1, 1, 1])) }; const grain = mat.userData.grain ?? 0, food = mat.userData.food; if (pat === PLAIN) pat = mat.userData.drawn ? drawn(mat.userData.drawn) : PLAIN
  mat.onBeforeCompile = (s) => {
    s.uniforms.uCraft = craft; s.uniforms.uRelief = wx.uRelief; s.uniforms.uPort = ports.at; s.uniforms.uPlaster = { value: mat.userData.trowel ?? 0 }; s.uniforms.uPortK = ports.k; s.uniforms.uPortSky = ports.sky; s.uniforms.uBake = bake.map; s.uniforms.uBakeMin = bake.min; s.uniforms.uBakeInv = bake.inv; s.uniforms.uBakeTo = bake.to; s.uniforms.uBakeK = bake.k; s.uniforms.uBrush = brush; s.uniforms.uDap = wx.uDap; s.uniforms.uLift = lift; s.uniforms.uGust = wx.uGust; s.uniforms.uCut = cut; s.uniforms.uKeep = keep; s.uniforms.uIn = craftIn; s.uniforms.uTread = base.map; s.uniforms.uFootAt = base.at; s.uniforms.uFootK = base.k; s.uniforms.uWear = { value: amount }; s.uniforms.uNap = { value: nap }
    // outdoors: how wet it is, and whether water stands on it
    const [wet, pool] = mat.userData.wet?.() ?? [DRY, 0]
    s.uniforms.uOut = { value: mat.userData.wet ? 1 : 0 }; s.uniforms.uWet = wet; s.uniforms.uPool = { value: pool }; s.uniforms.uFall = wx.uFall; s.uniforms.uSnow = mat.userData.wet ? wx.uSnow : DRY; s.uniforms.uTime ??= time
    if (food) { s.uniforms.uShine = { value: food.shine }; s.uniforms.uEdge = { value: food.edge } }
    s.uniforms.uGrain = { value: grain * 0.55 }; s.uniforms.uPat = pat.kind; s.uniforms.uPatC = pat.color
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp, vLp; varying vec2 vPat; uniform float uCraft, uCut; uniform vec4 uIn, uKeep;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vPat = uv; vLp = position;
        #ifndef USE_INSTANCING
        if (uCut < 50. || uKeep.x > -900.) { vec3 q = vWp; q.y = min(q.y, uCut); if (any(lessThan(q.xz, uKeep.xy)) || any(greaterThan(q.xz, uKeep.zw))) { q.xz = clamp(q.xz, uKeep.xy, uKeep.zw); q.y = min(q.y, -.03); }
          mvPosition = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mvPosition; }
        #endif`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp, vLp; varying vec2 vPat; uniform float uCraft, uPat, uWear, uNap; uniform vec3 uPatC; uniform float uWet, uPool, uFall, uSnow, uTime; float wetK, poolK;\n' + FLAT.head + (food ? 'uniform float uShine, uEdge;' : '') + 'uniform float uOut;' + VARY + FLAT.tail + RINGS)
      .replace('#include <lights_physical_pars_fragment>', (q) => q + FLAT.light)
      .replace('#include <lights_fragment_maps>', () => FLAT.env).replace('#include <lights_fragment_end>', (q) => q + FLAT.soft)
      .replace('#include <map_fragment>', food ? `#ifdef USE_MAP
        { vec3 t = texture2D(map, vMapUv, ${food.blur}).rgb; diffuseColor.rgb *= ${food.blur > 2 && food.blur < 5 ? 'mix(t, sqrt(t), .42)' : 't'}; } // photographs of fruit are darker than paint
        #endif` : FLAT.map)
      .replace('#include <color_fragment>', `#include <color_fragment>
        wetK = poolK = 0.;
        if (uWet > .004) { float up = clamp(dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), 0., 1.);
          // walls are wettest low down, where it splashes; flat ground takes it all
          wetK = uWet * mix(.55 * (1. - smoothstep(.1, 2.6, vWp.y + vn(vWp * vec3(2.6, .5, 2.6)) * 1.1)), 1., up);
          float n = vn(vec3(vWp.xz * 1.15, 4.)) * .7 + vn(vec3(vWp.xz * 4.2, 1.)) * .3; poolK = max(0., uPool) * up * smoothstep(1. - uWet * .56, 1.05 - uWet * .56, n);
          diffuseColor.rgb *= mix(1., .6, wetK) * mix(1., .72, poolK); }
        ${FLAT.color}
        if (uPat > 5.5) {} else if (uPat > 4.5) { float w = .094, g = .005, x = vPat.y / w, f = max(fwidth(x) * 1.2, .0001), at = abs(fract(x) - .5) * w, wide = max(g, f * w);
          // a groove narrower than a pixel is spread over the pixel and made fainter by as much, so its darkness stays the same
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uPatC, (1. - smoothstep(wide * .5 - .0006, wide * .5 + f * w * .5 + .0006, w * .5 - at)) * g / wide);
          diffuseColor.rgb *= 1. + (vh(vec3(floor(x) * .37, 2.3, 1.1)) - .5) * .09 * (1. - smoothstep(.3, .9, f)); }
        else if (uPat > .5) { vec2 q = vPat; float k = 0.;
          if (uPat < 1.5) k = smoothstep(.0, .06, abs(fract(q.x / .09) - .5) - .3);
          else if (uPat < 2.5) k = (step(.5, fract(q.x / .07)) + step(.5, fract(q.y / .07))) * .5;
          else if (uPat < 3.5) { vec2 c = q / .075; c.x += mod(floor(c.y), 2.) * .5; k = (1. - smoothstep(.16, .2, length(fract(c) - .5))); }
          else { vec2 c = q / .16; c.x += mod(floor(c.y), 2.) * .5; vec2 f = fract(c) - .5; float a = atan(f.y, f.x), r = length(f); k = (1. - smoothstep(.0, .03, r - .17 - .07 * cos(a * 5.))) * step(.05, r) * .85 + (1. - smoothstep(.0, .02, abs(f.x + .3 - f.y * .3) - .012)) * step(abs(f.y), .16) * .7; }
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uPatC, k); }
        if (uSnow > .01) { float up = dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), n = vn(vWp * 1.7) * .6 + vn(vWp * 6.3) * .4; // it lies on what faces the sky, in drifts first
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.58, .65, .78) * (.92 + .14 * n), smoothstep(.42, .72, up + (n - .5) * .5) * smoothstep(0., .55, uSnow * 1.5 - (1. - n) * .9)); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(roughnessFactor, uPool < -.5 ? roughnessFactor * .8 : roughnessFactor * .42 + .06, wetK * .85), .035, max(0., poolK));
        #ifdef USE_MAP
        if (uPlaster > 1.5) { vec2 g = vMapUv * 6., f = abs(fract(g) - .5); roughnessFactor = mix(.92, .2 + .2 * vh(vec3(floor(g), 5.)), smoothstep(.012, .04, .5 - max(f.x, f.y))); }
        #endif
        if (uWear > .01 && roughnessFactor > .1) roughnessFactor = clamp(roughnessFactor + ((vn(vLp * vec3(9., 5., 9.)) - .5) * .22 + (vn(vLp * vec3(150., 14., 150.)) - .5) * .16 * (1. - smoothstep(.8, 2.6, length(vViewPosition)))) * (uGrain > .01 ? uGrain : 1.), .08, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (poolK > .01) { vec2 g = rings(vWp.xz, uTime) * uFall * .3; normal = normalize(mix(normal, normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1., -g.y)), 0.)).xyz), poolK)); }
        if (uPlaster > .5) { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1), hx, hy;
          #ifdef USE_MAP
          if (uPlaster > 1.5) { float h = tileH(vMapUv); hx = tileH(vMapUv + dFdx(vMapUv)) - h; hy = tileH(vMapUv + dFdy(vMapUv)) - h; } else
          #endif
          { float h = wallH(vWp); hx = wallH(vWp + dFdx(vWp)) - h; hy = wallH(vWp + dFdy(vWp)) - h; }
          vec3 q = abs(det) * normal + sign(det) * (hx * r1 + hy * r2) * (1. - smoothstep(.003, .012, max(length(px), length(py)))); if (dot(q, q) > 1e-20) normal = normalize(q); }
        #if defined(USE_MAP) && !defined(USE_NORMALMAP)
        if (uGrain > .01 && uWear > .01) { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float b = uNap > .001 ? .9 : .35, h = dot(texture2D(map, vMapUv, b).rgb, vec3(.33)), p = max(length(px), length(py)), hx = dot(texture2D(map, vMapUv + ux, b).rgb, vec3(.33)) - h, hy = dot(texture2D(map, vMapUv + uy, b).rgb, vec3(.33)) - h; // the grain stands up: light catches threads, brick and wood
          vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 q = abs(det) * normal + sign(det) * (hx * r1 + hy * r2) * (uPat > 8.5 && uPat < 9.5 ? .017 : uPat > 7.5 && uPat < 8.5 ? .008 : .0045) * uRelief * uGrain * (1. - (uNap > .001 ? smoothstep(.0007, .0024, p) : smoothstep(.006, .022, p))); if (dot(q, q) > 1e-20) normal = normalize(q); }
        #endif`)
      // the soft pale edge that wool and linen have where they turn away from you
      .replace('#include <opaque_fragment>', `outgoingLight += reflectedLight.indirectDiffuse * (.3 + uNap * (1. + uCraft)) * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.6);
        ${food ? FLAT.food : ''}
        #include <opaque_fragment>`)
    for (const c of absent(mat)) s.fragmentShader = s.fragmentShader.replaceAll(c, 'false')
  }
  mat.customProgramCacheKey = () => (food ? 'food' + food.blur : 'flat') + (mat.userData.wet ? 'wet' : '') + (mat.userData.trowel ?? '')
  return mat
}
const dished = new WeakMap(), GRAINY = ['wicker', 'cork', 'rug', 'knit', 'bark'] // what is woven keeps its weave
/** Gives a thing to eat its paint. A material that belongs to the whole room is copied first, once; one of its own is changed where it is. */
export function tasty(g, food = true, blur) {
  g.traverse((m) => {
    const was = m.isMesh && m.material; if (!was?.isMeshStandardMaterial || (!food && was.userData.adopted) || was.isMeshPhysicalMaterial || (was.transparent && !was.opacity) || was.userData.food || (was.transparent && was.opacity < 0.5)) return
    if (dished.has(was)) return void (m.material = dished.get(was))
    const { room } = was.userData, q = room ? was.clone() : was, scan = !room && was.map && !was.map.isCanvasTexture
    Object.assign(q.userData, { food: { shine: room === 'leaf' ? 0 : was.roughness < 0.6 || scan ? 0.9 : 0.3, edge: room === 'leaf' || !food ? 0 : 0.3, blur: blur ?? (GRAINY.includes(room) || !food ? '1.' : room ? '3.' : scan ? '0.' : '0.') }, room: undefined, lift: undefined })
    if (scan) { q.metalnessMap = q.aoMap = null; q.metalness = 0 } if (scan && food === 'bread') { q.roughnessMap = null; q.userData.food.shine = 0.12; q.userData.food.blur = '2.1' } // a crust is dry, and paler than its photograph
    if (food && room === 'wax') q.emissiveIntensity = 0.07; q.roughness = food ? (q.userData.food.shine > 0.5 ? 0.42 : 0.62) : 0.8; vary(q, food ? 0 : 0.7); q.needsUpdate = true // what you eat is painted smooth; pans, cups and machines keep their grain and their worn edges
    if (room) dished.set(was, q); m.material = q
  })
  return g
}

/**
 * Every different kind of material is one more program for the graphics driver to translate, and that is
 * what makes a first visit stutter. So the odd ones out are made to fit the common kind: same shader, blank picture.
 */
export function alike(root) {
  const blank = (alike.map ??= (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t })())
  root.traverse((q) => { for (const m of [q.material].flat()) {
    if (!m?.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.userData.alike || q.geometry.attributes.uv === undefined) continue
    m.userData.alike = true
    m.map ??= blank
    if (!m.userData.vary && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) vary(m, 0)
  } })
}

/** One tiny object of each common kind, so its program is ready before anything of that kind turns up later (a picture, a letter, a cup). */
export function kinds() {
  if (kinds.made) return kinds.made
  const g = (kinds.made = new THREE.Group()), box = new THREE.BoxGeometry(0.001, 0.001, 0.001), tinted = box.clone()
  tinted.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(box.attributes.position.count * 3).fill(1), 3))
  for (const color of [false, true]) for (const side of [THREE.FrontSide, THREE.DoubleSide]) for (const transparent of [false, true]) {
    const m = new THREE.Mesh(color ? tinted : box, new THREE.MeshStandardMaterial({ side, transparent, vertexColors: color })); m.receiveShadow = true; g.add(m)
  }
  alike(g)
  return g
}

export function makeMaterials(tex, tier, slots, out, room) {
  for (const t of Object.values(tex)) for (const m of [t.map, t.normal, t.rough]) { const size = (m === t.map && t.mapSize) || t.size; m?.repeat.set(1 / size[0], 1 / size[1]) }
  // indoors: which painted surface takes which scan
  const SCAN = ['living', 'hall', 'kitchen', 'bath'].includes(room) && tex['scan-planks'] && !new URLSearchParams(location.search).has('painted') /* add ?painted to the address to compare */ ? { floor: 'planks', pine: 'planks', linen: 'fabric', knit: 'fabric', rug: 'wool' } : {}

  const std = (name, o = {}) => {
    const { sheen, vary: v = 1, grain = 0.8, drawn: d = 0, flat = 0.92, lift, ...rest } = o
    const m = new THREE.MeshStandardMaterial({
      map: tex[name].map,
      roughness: flat,
      metalness: 0,
      vertexColors: true,
      ...rest,
    })
    const key = Object.keys(SCAN).find((k) => k === name), s = tex['scan-' + SCAN[key]], whole = Boolean(s?.rough)
    if (s) { m.normalMap = s.normal; m.normalScale.setScalar(whole ? 1 : 0.7) }
    if (whole) { // wood: the scan takes over; its picture was already tinted to match the painted one
      m.map = s.map; m.roughnessMap = s.rough; m.roughness = Math.min(1, flat + (name === 'floor' ? 0.28 : 0.35)); m.normalScale.setScalar(1.8)
    }
    Object.assign(m.userData, { grain: whole ? 0.15 : grain, drawn: whole ? 0 : d, lift, shade: name === 'needles' ? [0.4, 0.46, 0.55] : undefined })
    return vary(m, v, undefined, sheen ? sheen * 3 : 0)
  }

  const M = {
    floor: room === 'living' && !SCAN.floor ? std('pine', { drawn: 9, flat: 0.6, grain: 1 }) : std('floor', { flat: 0.52, grain: 0.9, lift: [1.3, 1.31, 1.24] }),
    wood: std('wood', { drawn: 8, flat: 0.72, grain: 1, lift: out ? [1.38, 1.42, 1.46] : undefined }),
    pine: std('pine', { drawn: 9, flat: 0.6, grain: 1 }),
    slate: std('slate', { drawn: 9, flat: 0.6, grain: 1, lift: out ? [1.36, 1.33, 1.28] : [0.68, 0.64, 0.585], shadowSide: THREE.DoubleSide }),
    drystone: std('drystone', { drawn: 9, grain: 0.7, lift: [1.22, 1.19, 1.15] }),
    kilim: std('kilim', { drawn: 10, sheen: 0.3 }),
    needles: std('needles', { drawn: 9, grain: 0.7, lift: [1.12, 1.2, 1.2] }),
    painted: std('painted', { flat: 0.74, grain: 0.12 }), // doors and cupboards: a whisper of brush, or it reads as damp patches
    boarded: std('painted', { flat: 0.76, grain: 1 }),
    plaster: std('plaster', { shadowSide: THREE.DoubleSide }), // walls and ceilings are single sheets; both faces have to stop light
    linen: std('linen', { sheen: 0.35, side: THREE.DoubleSide }),
    knit: std('knit', { sheen: 0.5, side: THREE.DoubleSide }),
    rug: std('rug', { grain: 0.8, sheen: 0.3 }),
    brick: std('brick', { drawn: 7, lift: out ? [1.75, 1.6, 1.7] : undefined, shadowSide: THREE.DoubleSide }),
    glaze: std('glaze', { envMapIntensity: 1.7, grain: 0.5, flat: 0.13 }),
    tile: std('glaze', { envMapIntensity: 1.15, grain: 0.5, flat: 0.3 }), // on the walls of the bathroom
    polished: std('stone', { envMapIntensity: 1.5, grain: 0.6, flat: 0.2 }), // stone rubbed smooth, for a floor that gets wet
    ceramic: std('ceramic', { flat: 0.48 }),
    iron: std('metal', { metalness: 0.25, flat: 0.52 }),
    brass: std('metal', { metalness: 0.45, color: '#e6ecdc', vary: 0.4, flat: 0.34 }),
    enamel: std('metal', { flat: 0.5, grain: 0.35 }),
    wicker: std('wicker', { grain: 0.7 }),
    bark: std('bark', { grain: 0.4, lift: [1.9, 2.1, 2.2] }), // full grain stripes the trunks
    cork: std('cork', { grain: 0.8 }),
    turf: std('turf', { grain: 0.7, color: new THREE.Color(3.4, 3.9, 2.2) }),
    slab: std('slab', { grain: 0.9, flat: 0.7 }),
    stone: std('stone', { grain: 0.9 }),
    paper: std('paper', { side: THREE.DoubleSide }),
    fur: std('fur', { sheen: 0.8 }),
    wax: vary(new THREE.MeshStandardMaterial({ roughness: 0.42, vertexColors: true, emissive: '#5a2b0c', emissiveIntensity: 0.25 }), 0.5),
    leaf: vary(new THREE.MeshStandardMaterial({ roughness: 0.8, vertexColors: true, side: THREE.DoubleSide, userData: { lift: [1.25, 1.35, 1.15] } }), 1.6),
    soil: vary(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, userData: out ? { lift: [1.42, 1.32, 1.14] } : {} }), 3),
    liquid: vary(new THREE.MeshStandardMaterial({ roughness: 0.06, vertexColors: true }), 0),
    plastic: vary(new THREE.MeshStandardMaterial({ roughness: 0.3, vertexColors: true, envMapIntensity: 1.3 }), 0),
    steel: vary(new THREE.MeshStandardMaterial({ metalness: 0.78, roughness: 0.38, vertexColors: true, envMapIntensity: 1.25 }), 0), // brushed: the fridge
    chrome: vary(new THREE.MeshStandardMaterial({ metalness: 0.92, roughness: 0.13, vertexColors: true, envMapIntensity: 1.7 }), 0),
    // thin glass: no refraction pass, just reflections over a faint body
    glass: new THREE.MeshStandardMaterial({ color: '#dfe9e6', roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.2 }),
  }
  // painted glass: hardly there in the middle, drawn at its edges, so you can find it on a white sink
  M.glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float e = 1. - abs(dot(normal, normalize(vViewPosition))); e = smoothstep(.35, .95, e); diffuseColor.a = mix(.2, .72, e); outgoingLight = mix(outgoingLight, outgoingLight * vec3(.5, .68, .7), e); }\n#include <opaque_fragment>`) }; M.glass.customProgramCacheKey = () => 'glass-flat'
  M.plaster.userData.trowel = 1; vary(M.plaster); M.tile.userData.trowel = 2; vary(M.tile)
  vary(M.boarded, 1, BOARDS); M.boarded.userData.boards = true
  // userData is copied as plain text when a material is cloned, so this is handed on by name
  const soak = (m, k) => { if (out) m.userData.wet = () => [k.startsWith('soil') ? wx.beds[k.slice(4) || 0] : wx.uWet, k === 'slab' || k === 'slate' ? 1 : k.startsWith('soil') || k === 'turf' || k === 'needles' ? -1 : 0]; return m }
  if (out) for (const i of [1, 2, 3, 4, 5]) M['soil' + i] = vary(M.soil.clone(), 3) // each bed dries by itself
  for (const [k, m] of Object.entries(M)) { m.userData.room = k; if (k !== 'glass') soak(m, k) } // room: shared by everything in it
  // recolourable copies, shared by every object that names the same slot
  const made = {}
  Object.defineProperty(M, 'tier', { value: tier }) // not enumerable: M is walked as a list of materials
  M.slot = (base, name) => (made[`${base}@${name}`] ??= soak(slots.adopt(name, M[base], room), base))
  return M
}
/** The same materials, with one colour of a piece swapped for another: `of` is what it is called in its build. */
export const dyed = (M, of, color) => (of && color ? Object.create(M, { dye: { value: [of, color] } }) : M)

export const PATTERNS = ['plain', 'stripe', 'gingham', 'dots', 'floral']
/** Everything that can be restyled: one colour per slot, plus a pattern for cloth. */
export class Slots {
  constructor() { this.by = {}; this.val = {}; this.pat = {} }
  /** What a slot looks like in a room: your colour, or in a handmade room its own pigment where you left the colour alone. */
  shade(name, room) { const v = this.val[name] ?? (name[0] === '#' ? name : '#fff'); // '#…': a colour of its own, not one of the house's
    return (this.own?.(name, v, room)) ?? v }
  adopt(name, base, room) {
    const m = base.clone(), cloth = ['bedding', 'curtain', 'sofa'].includes(name)
    if (cloth) this.pat[name] ??= drawn(0)
    vary(m, base.userData.vary[0], cloth ? this.pat[name] : m.userData.boards ? BOARDS : undefined, base.userData.vary[1])
    m.userData.room = room; m.userData.adopted = true; m.color.set(this.shade(name, room))
    ;(this.by[name] ??= []).push(m)
    return m
  }
  set(name, color, pattern) {
    this.val[name] = color
    this.by[name]?.forEach((m) => m.color.set(this.shade(name, m.userData.room)))
    if (!pattern) return
    const p = (this.pat[name] ??= { kind: { value: 0 }, color: { value: new THREE.Color() } })
    p.kind.value = Math.max(0, PATTERNS.indexOf(pattern))
    // dark cloth gets a light pattern, light cloth a dark one
    const l = new THREE.Color(color).getHSL({}).l
    p.color.value.setScalar(l < 0.35 ? 2.6 : 0.52)
  }
}
