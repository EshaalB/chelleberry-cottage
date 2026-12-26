import * as THREE from 'three'
import { time } from './fx'
import { wx, DRY, RINGS, DAPPLE, DOWN } from './weather'
import BRUSH from '../assets/brush.webp'

/** The brush marks every painted surface shares (tools/build-brush.mjs). Grey until the picture has arrived, which changes nothing. */
export const brush = { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1) }; brush.value.needsUpdate = true
new THREE.TextureLoader().loadAsync(BRUSH).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; brush.value = t }, () => {})

// A soft, room-sized variation layered over every tiling texture: hands, dust and
// sunlight never wear a surface evenly, and it hides the repeat.
const VARY = /* glsl */ `
float vh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(vh(i), vh(i+vec3(1,0,0)), f.x), mix(vh(i+vec3(0,1,0)), vh(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(vh(i+vec3(0,0,1)), vh(i+vec3(1,0,1)), f.x), mix(vh(i+vec3(0,1,1)), vh(i+vec3(1,1,1)), f.x), f.y), f.z); }
`
/** 1 while a room is drawn as if made by hand: clay, paint and felt instead of photographed surfaces. The world sets it before each room. */
/** Soft shade round the foot of everything that stands in a room, from the floor plan: what corner shading does on the strong settings, for one look at a small picture. */
export const base = { map: { value: null }, at: { value: new THREE.Vector4() }, k: { value: 0 } }
export const craft = { value: 0 }, craftIn = { value: new THREE.Vector4() }, cut = { value: 99 }, keep = { value: new THREE.Vector4(-1e3, -1e3, 1e3, 1e3) } // the room's own walls: x0, z0, x1, z1. cut: nothing stands higher than this, as when you lower the walls of a doll's house. keep: what lies outside these lines is folded flat, so the garden brings no wall or roof of its own
// noise that also says which way it slopes, so one look is enough to dent a surface: x = height, yzw = slope
const DENT = /* glsl */ `
vec4 dent(vec3 x){ vec3 i = floor(x), f = fract(x), u = f*f*(3.-2.*f), du = 6.*f*(1.-f);
  float a = vh(i), b = vh(i+vec3(1,0,0)), c = vh(i+vec3(0,1,0)), d = vh(i+vec3(1,1,0)), e = vh(i+vec3(0,0,1)), g = vh(i+vec3(1,0,1)), h = vh(i+vec3(0,1,1)), k = vh(i+vec3(1,1,1));
  float k1 = b-a, k2 = c-a, k3 = e-a, k4 = a-b-c+d, k5 = a-c-e+h, k6 = a-b-e+g, k7 = -a+b+c-d+e-g-h+k;
  return vec4(a + k1*u.x + k2*u.y + k3*u.z + k4*u.x*u.y + k5*u.y*u.z + k6*u.z*u.x + k7*u.x*u.y*u.z,
    du * vec3(k1 + k4*u.y + k6*u.z + k7*u.y*u.z, k2 + k5*u.z + k4*u.x + k7*u.z*u.x, k3 + k6*u.x + k5*u.y + k7*u.x*u.y)); }
`
/**
 * One shader for nearly everything. What differs (wear, cloth pattern, nap) is a number, not
 * a new program, because compiling programs is what makes a 3D page slow to open.
 */
// Every material asks these two for its light. A lamp that is out, or out of reach, is now skipped instead of being worked out and
// multiplied by nothing, and the soft edge of a lamp's shadow takes four looks instead of nine.
const C = THREE.ShaderChunk
C.lights_fragment_begin = C.lights_fragment_begin.replace(/(get(?:Point|Spot)LightInfo\([^;]+;)([\s\S]*?)(RE_Direct\([^;]+;)/g, '$1\n\t\tif ( directLight.visible ) {$2$3\n\t\t}')
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/shadow = \(\s*texture2DCompare\( shadowMap, cubeToUV[\s\S]*?\( 1\.0 \/ 9\.0 \);/, `shadow = 0.25 * ( ${['xyy', 'yyx', 'yxy', 'xxx'].map((o) => `texture2DCompare( shadowMap, cubeToUV( bd3D + offset.${o}, texelSize.y ), dp )`).join(' + ')} );`)
export const lite = { on: false, flat: false } // weak graphics: leave out the layered noise, which every pixel would otherwise pay for
const BOARDS = { kind: { value: 5 }, color: { value: new THREE.Color(0.62, 0.6, 0.58) } } // tongue and groove
const drawn = (kind) => ({ kind: { value: kind }, color: { value: new THREE.Color(0.5, 0.5, 0.5) } }), PLANKS = drawn(6), BRICKS = drawn(7), STROKES = drawn(8)
const PLAIN = { kind: { value: 0 }, color: { value: new THREE.Color(0.5, 0.5, 0.5) } }
/** The painted look, and most of why it runs easily: one calm colour to a surface, planks and bricks drawn as shapes, darker corners put in
 *  by hand, and light that is either on a thing or past it. No dents, no grain, one picture looked up instead of three. */
export const FLAT = {
  head: `uniform sampler2D uBrush, uFoot; uniform vec4 uFootAt; uniform float uFootK; uniform vec4 uIn; uniform vec3 uLift; uniform float uGrain, uDap; uniform vec3 uGust;`, tail: `float N(vec2 p){ return vn(vec3(p, 2.)); }
    // brush marks lie flat on whichever way a surface faces; along the grain where there is grain
    vec3 strokes(vec3 p, vec3 n, float s){ vec3 a = abs(n), dx = dFdx(p), dy = dFdy(p); s = 1. / s; return a.y > max(a.x, a.z) ? textureGrad(uBrush, p.xz * s, dx.xz * s, dy.xz * s).rgb : a.x > a.z ? textureGrad(uBrush, p.zy * s, dx.zy * s, dy.zy * s).rgb : textureGrad(uBrush, p.xy * s, dx.xy * s, dy.xy * s).rgb; }` + DAPPLE,
  map: `#ifdef USE_MAP
    vec4 sampledDiffuseColor = texture2D(map, vMapUv);
    if (uWear > .01) sampledDiffuseColor.rgb = mix(textureLod(map, vMapUv, 10.).rgb, texture2D(map, vMapUv, 1.2).rgb, uGrain);
    diffuseColor *= sampledDiffuseColor;
    #endif`,
  color: `diffuseColor.rgb *= uLift; if (uWear > .01) {
      vec3 Nw = normalize((vec4(vNormal, 0.) * viewMatrix).xyz), b1 = strokes(vWp, Nw, 1.9), b2 = strokes(vWp.zyx * vec3(1., -1., 1.) + .37, Nw.zyx, .83); bool along = uPat > 5.5 && uPat < 6.5 || uPat > 7.5;
      if (along) { vec2 q = (uPat > 7.5 ? vPat : vPat.yx) * vec2(.55, 3.2); b1 = texture2D(uBrush, q).rgb; b2 = texture2D(uBrush, q.xy * 2.3 + .4).rgb; }
      { float g = dot(diffuseColor.rgb, vec3(.3, .6, .1)), m = clamp(b1.b + (b1.r - .5) * .5 - .5, -.5, .5), z = (1. - .8 * smoothstep(.3, .7, g)) * (roughness < .6 ? .45 : 1.); // laid on in strokes: each a little lighter or darker, warmer or cooler than the one under it
        { float v = (b1.r - .5) * .24 + (b2.g - .5) * .16 + (b1.b - .5) * .16; diffuseColor.rgb *= 1. + .03 + max(v, v * .6) * z; }
        diffuseColor.rgb *= 1. + m * z * vec3(.13, .03, -.13); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.16 + g * vec3(.1, .05, -.02), .55 * z * smoothstep(.62, .72, b2.g) * smoothstep(.45, .6, b1.r)); }
      if (uPat > 7.5) { vec2 q = vPat * vec2(1.6, 34.); float f = fwidth(q.y); diffuseColor.rgb *= 1. - .09 * smoothstep(.52, .66, vn(vec3(q, 3.))) * (1. - smoothstep(.3, .9, f)); }
      else if (uPat > 6.5) { vec2 c = vPat / vec2(.225, .075); c.x += mod(floor(c.y), 2.) * .5; vec2 e = (.5 - abs(fract(c) - .5)) * vec2(.225, .075); float f = max(length(fwidth(vPat)), .0004), j = (1. - smoothstep(.004 - f * .2, .004 + f, min(e.x, e.y))) * min(1., .009 / f);
        diffuseColor.rgb *= 1. + (vh(vec3(floor(c), 4.)) - .5) * .15 * (1. - smoothstep(.015, .05, f)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4))) * 1.15 + .05, j * .6 * (1. - .75 * smoothstep(.004, .02, f))); }
      else if (uPat > 5.5) { vec2 c = vPat.yx / vec2(1.7, .135); float row = floor(c.y); c.x += vh(vec3(row, 1.7, 5.)); vec2 e = (.5 - abs(fract(c) - .5)) * vec2(1.7, .135); float f = max(length(fwidth(vPat)), .0003), j = (1. - smoothstep(.0016 - f * .2, .0016 + f, min(e.x, e.y))) * min(1., .0034 / f);
        diffuseColor.rgb *= 1. + (vh(vec3(floor(c.x), row, 2.)) - .5) * .17 * (1. - smoothstep(.04, .16, f)); diffuseColor.rgb *= 1. - .5 * j; }
      vec3 d = vec3(min(vWp.x - uIn.x, uIn.z - vWp.x), vWp.y, min(vWp.z - uIn.y, uIn.w - vWp.z)); float a = min(d.x, d.z), b = max(d.x, d.z); // how far into the corner this is
      float deep = min(b, max(a, d.y)) + (b1.r - .5) * .1; diffuseColor.rgb *= mix(vec3(.74, .7, .78), vec3(1.), smoothstep(-.15, .4, deep) * .5 + smoothstep(0., 1.3, deep) * .5);
      if (uFootK > .01) { float o = texture2D(uFoot, (vWp.xz - uFootAt.xy) * uFootAt.zw).r * (1. - smoothstep(0., .55, vWp.y)) * step(-.3, vWp.y);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .44, .55), o * uFootK) * mix(vec3(1.), vec3(.8, .76, .82), uFootK * max((1. - smoothstep(-.1, .3, deep)) * .55, max(0., -Nw.y) * .8)); }
      { vec3 px = dFdx(vWp), py = dFdy(vWp), nx = dFdx(Nw), ny = dFdy(Nw); float p = max(length(px), length(py)), k = (dot(nx, px) + dot(ny, py)) / max(dot(px, px) + dot(py, py), 1e-9), near = (1. - smoothstep(.003, .0085, p)); // edges: paint is worn pale where hands and feet pass, and dark lies in every fold
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.45 + vec3(.05, .044, .03), smoothstep(45., 160., k) * near * smoothstep(.38, .56, b2.g * .6 + b1.r * .4) * .8);
        diffuseColor.rgb *= 1. - .22 * (1. - smoothstep(-110., -25., k)) * near; }
      if (uDap > .01) diffuseColor.rgb *= dappled(vWp.xz - vWp.y * ${DOWN}, uDap); }`,
  light: `
    #undef RE_Direct
    #define RE_Direct RE_Flat
    void RE_Flat(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
      float n = dot(geometryNormal, directLight.direction), k = mix(max(n, 0.), smoothstep(-.35, .6, n) * .8, .62);
      reflectedLight.directDiffuse += k * directLight.color * BRDF_Lambert(material.diffuseColor);
      if (material.roughness < .5) { float h = max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.), s = 1. - material.roughness; reflectedLight.directSpecular += directLight.color * mix(vec3(.05), material.specularColor, .6) * s * smoothstep(1. - .05 * material.roughness - .002, 1. - .02 * material.roughness, h) * smoothstep(0., .1, n) * 1.6; }
    }`,
  /** Close to a lamp it gets brighter slowly, the way a painter would do it, and never burns out. */
  soft: `\n{ float l = dot(reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.04)), vec3(.3, .6, .1)); reflectedLight.directDiffuse *= 1.22 / (1. + .62 * l); }`,
  /** What you eat, painted as the pets are: a clear blue-violet shade, a brown line where it turns away, one stroke of cream for the shine. */
  food: `{ vec3 Vw = normalize(vViewPosition), Nw = normalize((vec4(normal, 0.) * viewMatrix).xyz); float v = dot(normal, Vw), fw = max(fwidth(v), .0001), d = length(vViewPosition);
      float g = dot(outgoingLight, vec3(.3, .6, .1)); outgoingLight = max(vec3(0.), mix(vec3(g), outgoingLight, 1.18)) * 1.08 / (1. + .95 * max(0., g / max(dot(diffuseColor.rgb, vec3(.3, .6, .1)), .04) - .5)); // however bright the lamp, it keeps its colour
      float wob = (texture2D(uBrush, vLp.xy * 1.7 + vLp.z).b - .5) * .08, sh = dot(Nw, vec3(.46, .74, .49)) + wob, sw = max(fwidth(sh), uEdge > .01 ? .045 : .2); // the shade has an edge, soft as wet paint; on cloth it only fades
      outgoingLight *= mix(mix(vec3(.7, .62, .74), vec3(.83, .77, .86), smoothstep(-.7, -.3, sh)), vec3(1.), smoothstep(-.12 - sw * 2., -.12 + sw * 2., sh));
      vec2 h = normal.xy - vec2(-.36, .5); h = mat2(.81, -.59, .59, .81) * h; outgoingLight += vec3(1., .94, .82) * max(min(g, .5), .14) * uShine * (1. - smoothstep(-fw, .012 + fw, length(h * vec2(.5, 1.25)) - .1));
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(.55, .4, .38), uEdge * (1. - smoothstep(1.4, 2.6, v / fw)) * (1. - smoothstep(.15, .4, fw)) * (1. - smoothstep(1.4, 3.2, d))); }`,
  env: `#if defined(USE_ENVMAP) && defined(STANDARD) && defined(ENVMAP_TYPE_CUBE_UV)
      iblIrradiance += getIBLIrradiance(geometryNormal); if (material.roughness < .5) radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
    #endif`,
}
export function vary(mat, amount = 1, pat = PLAIN, nap = 0) {
  mat.userData.vary = [amount, nap]; const lift = { value: new THREE.Vector3(...((lite.flat && mat.userData.lift) || [1, 1, 1])) }; const flat = lite.flat, grain = mat.userData.grain ?? 0, food = flat && mat.userData.food; if (flat && pat === PLAIN) pat = mat.userData.drawn ? drawn(mat.userData.drawn) : PLAIN
  mat.onBeforeCompile = (s) => {
    s.uniforms.uCraft = craft; s.uniforms.uBrush = brush; s.uniforms.uDap = wx.uDap; s.uniforms.uLift = lift; s.uniforms.uGust = wx.uGust; s.uniforms.uCut = cut; s.uniforms.uKeep = keep; s.uniforms.uIn = craftIn; s.uniforms.uFoot = base.map; s.uniforms.uFootAt = base.at; s.uniforms.uFootK = base.k; s.uniforms.uWear = { value: amount }; s.uniforms.uNap = { value: nap }
    // outdoors: how wet it is, and whether water stands on it
    const [wet, pool] = mat.userData.wet?.() ?? [DRY, 0]
    s.uniforms.uWet = wet; s.uniforms.uPool = { value: pool }; s.uniforms.uFall = wx.uFall; s.uniforms.uSnow = mat.userData.wet ? wx.uSnow : DRY; s.uniforms.uTime ??= time
    if (food) { s.uniforms.uShine = { value: food.shine }; s.uniforms.uEdge = { value: food.edge } }
    s.uniforms.uGrain = { value: grain }; s.uniforms.uPat = pat.kind; s.uniforms.uPatC = pat.color
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp, vLp; varying vec2 vPat; uniform float uCraft, uCut; uniform vec4 uIn, uKeep;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vPat = uv; vLp = position;
        #ifndef USE_INSTANCING
        // nothing made by hand is quite straight. By place, so things that touch lean together; not close up, where what you hold would swim;
        // and not against a wall or the floor, or the flat behind would show through
        if (uCraft > .01 || uCut < 50. || uKeep.x > -900.) { vec3 q = vWp, room = vec3(min(q.x - uIn.x, uIn.z - q.x), q.y, min(q.z - uIn.y, uIn.w - q.z)); room.xz = vec2(min(room.x, room.z)); q += smoothstep(vec3(.12, .03, .12), vec3(.6), room) * vec3(sin(q.y * 2.7 + q.z * 1.3), .35 * sin(q.x * 2.1 + q.z * 1.7), sin(q.y * 3.1 + q.x * 1.9 + 2.)) * .011 * uCraft * smoothstep(.8, 2., length(mvPosition.xyz)); q.y = min(q.y, uCut); if (any(lessThan(q.xz, uKeep.xy)) || any(greaterThan(q.xz, uKeep.zw))) { q.xz = clamp(q.xz, uKeep.xy, uKeep.zw); q.y = min(q.y, -.03); }
          mvPosition = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mvPosition; }
        #endif`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp, vLp; varying vec2 vPat; uniform float uCraft, uPat, uWear, uNap; uniform vec3 uPatC; uniform float uWet, uPool, uFall, uSnow, uTime; float wetK, poolK;\n' + (flat ? FLAT.head : '') + (food ? 'uniform float uShine, uEdge;' : '') + VARY + (flat ? FLAT.tail : DENT) + RINGS)
      .replace('#include <lights_physical_pars_fragment>', (q) => q + (flat ? FLAT.light : ''))
      .replace('#include <lights_fragment_maps>', (q) => (flat ? FLAT.env : q)).replace('#include <lights_fragment_end>', (q) => q + (flat ? FLAT.soft : ''))
      .replace('#include <map_fragment>', food ? `#ifdef USE_MAP
        { vec3 t = texture2D(map, vMapUv, ${food.blur}).rgb; diffuseColor.rgb *= ${food.blur > 2 && food.blur < 5 ? 'mix(t, sqrt(t), .42)' : 't'}; } // photographs of fruit are darker than paint
        #endif` : flat ? FLAT.map : `#ifdef USE_MAP
        vec4 sampledDiffuseColor = texture2D(map, vMapUv);
        // paint keeps the colour of a surface and only a blurred hint of its grain
        if (uCraft * uWear > .01) sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, mix(textureLod(map, vMapUv, 10.).rgb, texture2D(map, vMapUv, 2.4).rgb, .7), uCraft);
        diffuseColor *= sampledDiffuseColor;
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        wetK = poolK = 0.;
        if (uWet > .004) { float up = clamp(dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), 0., 1.);
          // walls are wettest low down, where it splashes; flat ground takes it all
          wetK = uWet * mix(.55 * (1. - smoothstep(.1, 2.6, vWp.y + vn(vWp * vec3(2.6, .5, 2.6)) * 1.1)), 1., up);
          float n = vn(vec3(vWp.xz * 1.15, 4.)) * .7 + vn(vec3(vWp.xz * 4.2, 1.)) * .3; poolK = max(0., uPool) * up * smoothstep(1. - uWet * .56, 1.05 - uWet * .56, n);
          diffuseColor.rgb *= mix(1., .6, wetK) * mix(1., .72, poolK); }
        ${flat ? FLAT.color : lite.on ? '' : `float vA = vn(vWp * 2.3) * .6 + vn(vWp * 7.1) * .4;
        diffuseColor.rgb *= 1. + (vA - .5) * .22 * uWear;`}
        ${flat ? '' : `if (uCraft * uWear > .01) { float m = vn(vLp * 3.3 + 5.), g = dot(diffuseColor.rgb, vec3(.3, .6, .1)); // mixed by hand: a little warmer here, cooler there
          diffuseColor.rgb = max(vec3(0.), mix(vec3(g), diffuseColor.rgb, 1. - .06 * uCraft)) * mix(vec3(1.), mix(vec3(.9, .97, 1.06), vec3(1.1, 1.03, .92), m), uCraft);
          { vec3 b = vLp * vec3(20., 5., 20.) + vn(vLp * 2.6) * 3.; float w = max(length(dFdx(b)), length(dFdy(b))), s = smoothstep(.34, .6, vn(b)) * .6 + smoothstep(.4, .56, vn(b.zxy * .43 + 9.)) * .4; // brush marks, that melt together when they are too small to see
            diffuseColor.rgb *= mix(1., .85 + .26 * s, uCraft * (1. - smoothstep(.35, 1.3, w))); } }`}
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
        ${lite.on || flat ? '' : 'roughnessFactor = clamp(roughnessFactor + (vn(vWp * 5.3 + 9.) - .5) * .2 * uWear, .05, 1.);'}
        roughnessFactor = mix(roughnessFactor, max(roughnessFactor, .78), uCraft * step(.01, uWear) * ${flat ? '0.' : '.8'});
        roughnessFactor = mix(mix(roughnessFactor, uPool < -.5 ? roughnessFactor * .8 : roughnessFactor * .42 + .06, wetK * .85), .035, max(0., poolK));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${lite.on || flat ? '' : `if (uCraft * uWear > .01) { // thumb marks in clay, or the fuzz of felt. Marks too small to see at this distance fade out instead of glittering
          normal = normalize(mix(normal, nonPerturbedNormal, .55 * uCraft));
          vec3 px = dFdx(vLp), py = dFdy(vLp); float w = length(px) + length(py), felt = step(.01, uNap), f2 = mix(31., 150., felt);
          vec3 s1 = dent(vLp * 10.).yzw * 10. * mix(.0062, .0024, felt), s2 = dent(vLp * f2 + 7.).yzw * f2 * mix(.0012, .0008, felt) * (1. - smoothstep(.2, .7, w * f2));
          vec3 sl = (s1 * (1. - smoothstep(.2, .7, w * 10.)) + s2) * uCraft, sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dot(sl, px) * r1 + dot(sl, py) * r2)); }`}
        if (poolK > .01) { vec2 g = rings(vWp.xz, uTime) * uFall * .3; normal = normalize(mix(normal, normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1., -g.y)), 0.)).xyz), poolK)); }`)
      // the soft pale edge that wool and linen have where they turn away from you
      .replace('#include <opaque_fragment>', `outgoingLight += reflectedLight.indirectDiffuse * uNap * (1. + uCraft) * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.6);
        ${food ? FLAT.food : ''}
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => (food ? 'food' + food.blur : flat ? 'flat' : 'vary')
  return mat
}
const dished = new WeakMap(), GRAINY = ['wicker', 'cork', 'rug', 'knit', 'bark'] // what is woven keeps its weave
/** A thin line of ink round a thing: the same shape drawn once more from behind, a hair larger, and as unsteady as a hand. It is one plain
 *  colour and it stands with the others that keep still, so a whole room of lines is one thing to draw. It thins out with distance. */
export const lineRes = { value: new THREE.Vector2(1280, 720) }
const INK = new THREE.MeshStandardMaterial({ side: THREE.BackSide, roughness: 1 })
function pen() {
  if (INK.userData.simple) return INK; vary(INK, 0); const was = INK.onBeforeCompile; INK.userData.simple = true; INK.userData.ink = true
  INK.onBeforeCompile = (s, r) => {
    was.call(INK, s, r); s.uniforms.uRes = lineRes; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uRes;' + VARY).replace('#include <fog_vertex>', `#include <fog_vertex>
      { float d = length(mvPosition.xyz), w = (.7 + .7 * vn(position * 38.)) * (1. - smoothstep(2.4, 8., d)) * clamp(uRes.y / 900., .8, 2.6); vec4 c = projectionMatrix * vec4(-transformedNormal, 0.); vec2 q = c.xy * uRes; q /= max(length(q), 1e-5);
        gl_Position.xy += q * w * 2. / uRes * gl_Position.w; gl_Position.z += .00022 * gl_Position.w; }`)
    s.fragmentShader = '#include <common>\n#include <fog_pars_fragment>\nvoid main() { gl_FragColor = vec4(.095, .05, .045, 1.);\n#include <fog_fragment>\n}'
  }
  INK.customProgramCacheKey = () => 'ink'; return INK
}
export function inked(g) {
  if (!lite.flat) return g; const list = []
  g.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !m.userData.ink && !m.userData.inky && m.geometry.attributes.normal && !Array.isArray(m.material) && m.material.isMeshStandardMaterial && !m.material.transparent && m.material.blending === THREE.NormalBlending && m.material.side !== THREE.DoubleSide) list.push(m) })
  for (const m of list) { m.userData.inky = true; const o = new THREE.Mesh(m.geometry, pen()); o.name = 'ink'; o.userData.ink = true; o.raycast = () => {}; m.add(o) }
  return g
}
/** Gives a thing to eat its paint. A material that belongs to the whole room is copied first, once; one of its own is changed where it is. */
export function tasty(g, food = true) {
  if (!lite.flat) return g
  g.traverse((m) => {
    const was = m.isMesh && m.material; if (!was?.isMeshStandardMaterial || was.userData.ink || (!food && was.userData.adopted) || was.isMeshPhysicalMaterial || (was.transparent && !was.opacity) || was.userData.food || (was.transparent && was.opacity < 0.5)) return
    if (dished.has(was)) return void (m.material = dished.get(was))
    const { room } = was.userData, q = room ? was.clone() : was, scan = !room && was.map && !was.map.isCanvasTexture
    Object.assign(q.userData, { food: { shine: room === 'leaf' ? 0 : was.roughness < 0.6 || scan ? 0.9 : 0.3, edge: room === 'leaf' || !food ? 0 : 0.85, blur: GRAINY.includes(room) ? '1.' : room ? '9.' : scan ? (food ? '2.4' : '4.5') : '0.' }, room: undefined, lift: undefined })
    if (scan) { q.normalMap = q.roughnessMap = q.metalnessMap = q.aoMap = null; q.metalness = 0 } q.roughness = 0.9; vary(q, 0); q.needsUpdate = true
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
  for (const t of Object.values(tex)) for (const m of [t.map, t.normalMap, t.ormMap]) m?.repeat.set(1 / t.size[0], 1 / t.size[1])

  const std = (name, o = {}) => {
    const t = tex[name]
    const { n = 1, sheen, vary: v = 1, grain = 0, drawn: d = 0, flat, lift, ...rest } = o, plain = lite.flat
    const m = new THREE.MeshStandardMaterial({
      map: t.map,
      ...(tier > 0 && !plain ? { normalMap: t.normalMap, normalScale: new THREE.Vector2(n, n), roughnessMap: t.ormMap } : {}),
      roughness: 1,
      metalness: 0,
      vertexColors: true,
      ...rest, ...(plain ? { roughness: flat ?? 0.92 } : {}),
    })
    Object.assign(m.userData, { grain, drawn: d, lift })
    return vary(m, v, undefined, sheen ? sheen * 3 : 0)
  }

  const M = {
    floor: std('floor', { drawn: 6, lift: [1.5, 1.62, 1.8] }),
    wood: std('wood', { drawn: 8, lift: out ? [1.8, 1.7, 1.55] : undefined }),
    painted: std('painted'),
    boarded: std('painted'),
    plaster: std('plaster', { shadowSide: THREE.DoubleSide }), // walls and ceilings are single sheets; both faces have to stop light
    linen: std('linen', { sheen: 0.35, side: THREE.DoubleSide }),
    knit: std('knit', { sheen: 0.5, side: THREE.DoubleSide }),
    rug: std('rug', { grain: 0.35, sheen: 0.3 }),
    brick: std('brick', { drawn: 7, lift: out ? [1.75, 1.6, 1.7] : undefined, shadowSide: THREE.DoubleSide }),
    glaze: std('glaze', { envMapIntensity: 1.2, grain: 0.25, flat: 0.3 }),
    ceramic: std('ceramic', { flat: 0.4 }),
    iron: std('metal', { metalness: lite.flat ? 0.1 : 0.75, roughness: 1.15, flat: 0.46 }),
    brass: std('metal', { metalness: lite.flat ? 0.15 : 1, roughness: 0.52, n: 0.45, color: '#e6ecdc', vary: 0.4, flat: 0.34 }),
    enamel: std('metal', { metalness: 0, roughness: 0.6, n: 0.6, flat: 0.4 }),
    wicker: std('wicker', { grain: 0.7 }),
    bark: std('bark', { grain: 0.3, lift: [2.1, 1.95, 1.85] }),
    cork: std('cork', { grain: 0.4 }),
    turf: std('turf', { grain: 0.15, ...(lite.flat ? { color: new THREE.Color(1.9, 3.4, 1.35) } : {}) }),
    slab: std('slab', { grain: 0.3 }),
    stone: std('stone', { grain: 0.2, n: 1.3 }),
    paper: std('paper', { side: THREE.DoubleSide }),
    fur: std('fur', { sheen: 0.8, n: 1.4 }),
    wax: vary(new THREE.MeshStandardMaterial({ roughness: 0.42, vertexColors: true, emissive: '#5a2b0c', emissiveIntensity: 0.25 }), 0.5),
    leaf: vary(new THREE.MeshStandardMaterial({ roughness: lite.flat ? 0.8 : 0.5, vertexColors: true, side: THREE.DoubleSide, userData: { lift: [1.35, 1.7, 1.25] } }), 1.6),
    soil: vary(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true }), 3),
    liquid: vary(new THREE.MeshStandardMaterial({ roughness: 0.06, vertexColors: true }), 0),
    // thin glass: no refraction pass, just reflections over a faint body
    glass: new THREE.MeshStandardMaterial({ color: '#dfe9e6', roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.2 }),
  }
  if (lite.flat) { // painted glass: hardly there in the middle, drawn at its edges, so you can find it on a white sink
    M.glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float e = 1. - abs(dot(normal, normalize(vViewPosition))); e = smoothstep(.35, .95, e); diffuseColor.a = mix(.2, .72, e); outgoingLight = mix(outgoingLight, outgoingLight * vec3(.5, .68, .7), e); }\n#include <opaque_fragment>`) }; M.glass.customProgramCacheKey = () => 'glass-flat'
  }
  vary(M.boarded, 1, BOARDS); M.boarded.userData.boards = true
  // userData is copied as plain text when a material is cloned, so this is handed on by name
  const soak = (m, k) => { if (out) m.userData.wet = () => [k.startsWith('soil') ? wx.beds[k.slice(4) || 0] : wx.uWet, k === 'slab' ? 1 : k.startsWith('soil') || k === 'turf' ? -1 : 0]; return m }
  if (out) for (const i of [1, 2]) M['soil' + i] = vary(M.soil.clone(), 3) // each bed dries by itself
  for (const [k, m] of Object.entries(M)) { m.userData.room = k; if (k !== 'glass') soak(m, k) } // room: shared by everything in it
  // recolourable copies, shared by every object that names the same slot
  const made = {}
  Object.defineProperty(M, 'tier', { value: tier }) // not enumerable: M is walked as a list of materials
  M.slot = (base, name) => (made[`${base}@${name}`] ??= soak(slots.adopt(name, M[base], room), base))
  return M
}

export const PATTERNS = ['plain', 'stripe', 'gingham', 'dots', 'floral']
/** Everything that can be restyled: one colour per slot, plus a pattern for cloth. */
export class Slots {
  constructor() { this.by = {}; this.val = {}; this.pat = {} }
  /** What a slot looks like in a room: your colour, or in a handmade room its own pigment where you left the colour alone. */
  shade(name, room) { const v = this.val[name] ?? '#fff'; return (this.own?.(name, v, room)) ?? v }
  repaint() { for (const [name, list] of Object.entries(this.by)) for (const m of list) m.color.set(this.shade(name, m.userData.room)) }
  adopt(name, base, room) {
    const m = base.clone(), cloth = ['bedding', 'curtain', 'sofa'].includes(name)
    if (cloth) this.pat[name] ??= { kind: { value: 0 }, color: { value: new THREE.Color(0.5, 0.5, 0.5) } }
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
