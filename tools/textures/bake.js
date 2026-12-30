// Procedural PBR textures, baked on the GPU once at start-up. Nothing is downloaded.
// Each recipe describes a real surface in real units: height in metres, albedo, roughness.
// The baker derives the normal map from the height, so bumps always agree with the colour.
import * as THREE from 'three'

const NOISE = /* glsl */ `
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oNormal;
layout(location = 2) out vec4 oOrm;
uniform vec2 uSize;   // metres covered by one tile
uniform float uTexel;

float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }

vec2 un(vec2 v){ return v / max(length(v), 1e-3); }
// gradient noise that repeats every 'per' cells, so every tile is seamless
float pn(vec2 p, vec2 per){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(un(h22(mod(i + o, per) + 17.3) * 2. - 1.), f - o)
  return mix(mix(G(vec2(0,0)), G(vec2(1,0)), u.x), mix(G(vec2(0,1)), G(vec2(1,1)), u.x), u.y) * 1.5;
}
float fbm(vec2 uv, vec2 cells, int oct){
  float a = .5, s = 0.;
  for (int i = 0; i < oct; i++) { s += a * pn(uv * cells + float(i) * 0., cells); cells *= 2.; a *= .5; }
  return s;
}
// x: distance to nearest point, y: cell id
vec2 worley(vec2 uv, vec2 cells){
  vec2 p = uv * cells, i = floor(p), f = fract(p); float d = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y); vec2 c = mod(i + g, cells);
    float l = length(g + h22(c + 3.7) - f);
    if (l < d) { d = l; id = h21(c + 9.1); }
  }
  return vec2(d, id);
}
vec3 srgb(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
`

const MAIN = /* glsl */ `
void main(){
  float h, r; vec3 c; float cav = 1.;
  surf(vUv, h, c, r, cav);
  float hx, hy, r2, cv; vec3 c2;
  float e = uTexel;
  surf(vUv + vec2(e, 0.), hx, c2, r2, cv);
  surf(vUv + vec2(0., e), hy, c2, r2, cv);
  vec3 n = normalize(vec3((h - hx) / (e * uSize.x), (h - hy) / (e * uSize.y), 1.));
  oColor = vec4(clamp(c, 0., 1.), 1.);
  oNormal = vec4(n * .5 + .5, 1.);
  oOrm = vec4(clamp(cav, 0., 1.), clamp(r, .04, 1.), 0., 1.);
}`

/* ------------------------------------------------------------------ recipes */
// Colours that will be tinted per object are kept close to white.
const GRAIN = /* glsl */ `
// oak: growth rings stretched along x, open pores, a little ray fleck
void oak(vec2 uv, vec2 off, out float h, out float tone, out float pore){
  vec2 p = uv + off;
  float warp = fbm(p, vec2(2., 6.), 3) * .06;
  float rings = fbm(vec2(p.x, p.y + warp), vec2(1., 26.), 4);
  float fine = fbm(vec2(p.x, p.y + warp), vec2(3., 160.), 3);
  float pr = pn(vec2(p.x * 14., (p.y + warp) * 220.), vec2(14., 220.));
  pore = smoothstep(.28, .62, pr) * smoothstep(-.25, .25, rings);
  tone = .5 + rings * .85 + fine * .35 - pore * .42;
  h = rings * .00022 + fine * .00012 - pore * .0003;
}`

export const RECIPES = {
  // sawn pine, set upright: eight boards to a tile, rings in long arches, knots the grain flows round
  pine: {
    size: [1.12, 2.4],
    res: 2048,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float x = uv.x * 8., id = mod(floor(x), 8.), fx = fract(x), W = .14; vec2 m = vec2((fx - .5) * W, uv.y * 2.4);
  float knot = 0., halo = 0., s = m.x, kr = 0.;
  for (int k = 0; k < 5; k++) {
    vec2 q = h22(vec2(id * 3.1 + 1.7, float(k) * 7.3 + 2.9)); if (h11(id * 5.7 + float(k) * 2.3) < .42) continue;
    float R = mix(.0045, .0135, q.y * q.y); vec2 d = m - vec2((q.x - .5) * .1, (float(k) + .15 + .7 * q.y) * .48); d.y -= 2.4 * floor(d.y / 2.4 + .5);
    float l = length(d * vec2(1., .72)) / R; knot = max(knot, smoothstep(1.12, .82, l)); halo = max(halo, smoothstep(2.6, .9, l)); kr += l < 1.2 ? l : 0.;
    s -= d.x * .85 * exp(-dot(d * vec2(1., .3), d * vec2(1., .3)) / (R * R * 7.));
  }
  float lean = pn(vec2(uv.x * 8., uv.y * 3.) + .5, vec2(8., 3.)), wob = pn(vec2(uv.x * 8., uv.y * 9.), vec2(8., 9.)), o = h11(id + 2.) - .5;
  float ph = (s - o * .05) * (s - o * .05) * mix(1500., 4200., h11(id + 6.)) + s * 46. + lean * 2.6 + wob * .5 + id * 1.7;
  float ring = fract(ph), late = smoothstep(.35, .93, ring) * (1. - smoothstep(.94, 1., ring));
  float fine = pn(vec2(uv.x * 640., uv.y * 22.), vec2(640., 22.)), broad = fbm(uv, vec2(8., 5.), 3);
  c = mix(srgb(250., 236., 208.), srgb(214., 176., 126.), late * .72); c *= 1. + fine * .09 + broad * .16;
  c *= .82 + h11(id + 4.) * .3; c = mix(c, c * vec3(1.04, .9, .76), h11(id + 9.) * .8);
  c = mix(c, srgb(168., 104., 58.), halo * .5); c = mix(c, srgb(84., 45., 26.) * (1. + .35 * sin(kr * 16.)), knot * .92);
  float e = min(fx, 1. - fx) * W, gap = 1. - smoothstep(.0008, .0022, e), bev = 1. - smoothstep(.002, .0075, e);
  c *= 1. - bev * .3; c = mix(c, srgb(48., 27., 16.), gap * .88);
  h = -gap * .004 - bev * .0015 + late * .0002; r = .5; cav = 1. - gap * .7;
}`,
  },
  // split slate laid as it comes, the joints filled: the floor, the terrace and the skin of the gable
  slate: {
    size: [2.4, 2.4],
    res: 2048,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 n = vec2(5.), p = uv * n + vec2(fbm(uv, vec2(24.), 2), fbm(uv + .3, vec2(24.), 2)) * .045, i = floor(p), f = fract(p), mr, mg; float d = 9., e = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = .08 + .84 * h22(mod(i + g, n) + 5.3), q = g + o - f; float l = dot(q, q); if (l < d) { d = l; mr = q; mg = g; } }
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y), o = .08 + .84 * h22(mod(i + g, n) + 5.3), q = g + o - f; if (dot(mr - q, mr - q) > 1e-4) e = min(e, dot(.5 * (mr + q), normalize(q - mr))); }
  vec2 cell = mod(i + mg, n); float a = h21(cell + 1.), b = h21(cell + 8.), k = h21(cell + 15.), m = e * 2.4 / 5.;
  float cleft = fbm(uv + a, vec2(5., 7.), 5), layer = smoothstep(.02, .06, abs(fract(cleft * 3. + a) - .5)), grit = fbm(uv, vec2(150.), 2);
  vec3 s = mix(srgb(134., 139., 141.), srgb(168., 170., 166.), a); s = mix(s, srgb(160., 153., 141.), step(.72, b) * .6); s = mix(s, srgb(120., 125., 131.), step(b, .22) * .8);
  s = mix(s, srgb(168., 132., 98.), smoothstep(.15, .5, cleft) * step(.55, k) * .5); s = mix(s, srgb(152., 151., 146.), .4); s *= 1. + cleft * .2 + grit * .12; s *= .95 + .05 * layer;
  float j = 1. - smoothstep(.0045, .0075, m), edge = 1. - smoothstep(.006, .02, m);
  s *= 1. - edge * .1; c = mix(s, srgb(126., 121., 112.) * (1. + grit * .4), j);
  h = cleft * .006 - j * .007; r = .6; cav = 1. - j * .5;
}`,
  },
  // a wall built without mortar: flat stones of every size, dark between them
  drystone: {
    size: [2.4, 1.6],
    res: 2048,
    glsl: /* glsl */ `
void stones(vec2 uv, vec2 n, float seed, out float m, out vec2 cell){
  vec2 k = vec2(2.4, 1.6) / n, p = uv * n + vec2(fbm(uv, vec2(12., 14.), 3), fbm(uv + .4, vec2(12., 14.), 3)) * vec2(.22, .3), i = floor(p), f = fract(p); float d = 9., d2 = 9.; m = 0.; cell = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), id = mod(i + g, n), o = vec2(.06 + .88 * h22(id + seed).x, .24 + .52 * h22(id + seed).y), q = abs((g + o - f) * k); float l = pow(pow(q.x * .62, 3.) + pow(q.y, 3.), 1. / 3.); if (l < d) { d2 = d; d = l; cell = id; } else d2 = min(d2, l); }
  m = d2 - d;
}
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float m, m2; vec2 a, b; stones(uv, vec2(8., 17.), 3.1, m, a); stones(uv, vec2(15., 31.), 8.7, m2, b); float small = step(.62, h21(a + 31.)); m = mix(m, min(m, m2), small); vec2 id = mix(a, b + 40., small);
  float t = h21(id + 2.), u = h21(id + 12.), v = h21(id + 22.), rough = fbm(uv + t, vec2(16., 26.), 5), bed = pn(vec2(uv.x * 20., uv.y * 120.) , vec2(20., 120.)), grit = fbm(uv, vec2(170.), 2);
  vec3 s = mix(srgb(108., 111., 114.), srgb(172., 169., 161.), t); s = mix(s, srgb(166., 150., 124.), step(.7, u) * .7); s = mix(s, srgb(112., 108., 113.), step(u, .2) * .7); s = mix(s, srgb(206., 202., 192.), step(.88, v) * .7);
  s *= 1. + rough * .5 + bed * .14 + grit * .2; float gap = 1. - smoothstep(.001, .008, m), round = 1. - smoothstep(.006, .032, m);
  s = mix(vec3(dot(s, vec3(.3, .6, .1))), s, .55); s = mix(s, vec3(.27, .268, .255), .3); s *= 1. - round * .3; float damp = smoothstep(.1, .5, fbm(uv + .6, vec2(4., 5.), 4)); s = mix(s, s * vec3(.78, .86, .62), damp * .4);
  c = mix(s, srgb(104., 97., 86.), gap * .75); h = -round * .012 - gap * .014 + rough * .006; r = .85; cav = 1. - gap * .45; // earth and shadow in the gaps, not black ink
}`,
  },
  // a whole rug, knotted: rows of stepped diamonds inside three borders. What is red only (no green in it) takes the colour you choose; the rest is wool in cream and night blue.
  kilim: {
    size: [1, 1],
    res: 1024,
    glsl: /* glsl */ `
float dia(vec2 p, vec2 r){ return abs(p.x) / r.x + abs(p.y) / r.y; }
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 S = vec2(2.8, 2.1), K = vec2(.0068), q = uv * S, p = (floor(q / K) + .5) * K, e = min(p, S - p); float in_ = min(e.x, e.y);
  vec3 cream = vec3(.62, .62, .46), night = vec3(.028, .028, .06), F = vec3(.8, 0., 0.), D = vec3(.42, 0., 0.); c = F;
  if (in_ > .29) { vec2 A = S - .58, n = vec2(8., 4.), k = A / n, g = (p - .29) / k, id = floor(g), f = (g - id - .5) * k; float d = dia(f, k * .5);
    c = D; if (d < .97) c = cream; if (d < .9) c = F; if (d < .74) c = night; if (d < .5) c = cream; if (d < .42) c = F; if (d < .2) c = cream; if (d < .1) c = night;
    if (d < .9 && d > .74) { if (abs(f.x) < .011 || abs(f.y) < .011) c = cream; }
    if (d < .74 && d > .5) { vec2 a = abs(f) / k; if (abs(a.x - a.y * 1.) < .028) c = cream; }
    vec2 o = (.5 - abs(f / k)) * k; float w = dia(o, k * .16); if (w < 1.) c = night; if (w < .62) c = cream; if (w < .3) c = F; }
  else if (in_ > .275 || (in_ > .205 && in_ < .216) || (in_ > .062 && in_ < .073)) c = cream;
  else if (in_ > .216) { bool side = e.x < e.y; float t = side ? p.y : p.x, z = abs(fract(t / .07) - .5) * .059 * 2. + .216; c = in_ < z ? night : F; }
  else if (in_ > .073) { bool side = e.x < e.y; float L = side ? S.y : S.x, m = floor(L / .15 + .5), t = fract((side ? p.y : p.x) / L * m) - .5; vec2 f = vec2(t * L / m, in_ - .139); float d = dia(f, vec2(.07, .06)); c = night; if (d < 1.) c = cream; if (d < .74) c = F; if (d < .34) c = night; if (dia(vec2(.075 - abs(f.x), f.y), vec2(.018, .02)) < 1.) c = F; }
  else if (in_ < .03) c = D;
  float yarn = h21(floor(q / K) + 3.), abrash = pn(vec2(uv.x * 3., uv.y * 17.), vec2(3., 17.)); c *= .84 + yarn * .26 + abrash * .16;
  vec2 w = abs(fract(q / K) - .5); c *= 1. - .26 * smoothstep(.3, .5, max(w.x, w.y)); h = -.001 * smoothstep(.3, .5, max(w.x, w.y)); r = .95; cav = 1.;
}`,
  },
  // what lies under pines: last year's needles, one over the other
  needles: {
    size: [1.1, 1.1],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float soil = fbm(uv, vec2(7.), 4), top = 0.; c = srgb(92., 66., 44.) * (1. + soil * .7);
  for (int L = 0; L < 9; L++) { float n = 20. + float(L % 3) * 3.; vec2 p = uv * n + float(L) * .37, i = floor(p), f = fract(p);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), id = mod(i + g, n) + float(L) * 31.; vec2 a = h22(id), b = h22(id + 77.); float t = a.x * 6.283; vec2 D = vec2(cos(t), sin(t)), q = f - g - vec2(b.x, a.y); float u = dot(q, D), v = dot(q, vec2(-D.y, D.x)) + u * u * (b.y - .5) * .4, w = 1. - smoothstep(.022, .05, abs(v)); w *= step(abs(u), .5 + .35 * b.y);
      if (w > .01) { vec3 s = mix(srgb(150., 96., 54.), srgb(214., 168., 108.), b.y); s = mix(s, srgb(112., 74., 50.), step(.75, b.x)); c = mix(c, s * (.6 + .05 * float(L)), w); top = float(L); } } }
  h = top * .0006; r = .95; cav = 1.;
}`,
  },
  wood: {
    size: [1.2, 0.6],
    res: 1024,
    glsl: GRAIN.replace('* .06', '* .02') + // sawn and planed: the rings run nearly straight
      /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float t, p; oak(uv, vec2(0.), h, t, p);
  c = mix(srgb(166., 150., 134.), srgb(246., 236., 222.), clamp(.62 + (t - .5) * .55, 0., 1.));
  c *= 1. - p * .16;
  r = .52 + p * .25 - t * .08 + fbm(uv, vec2(5., 3.), 3) * .16;
  cav = 1. - p * .3;
}`,
  },
  floor: {
    size: [2.4, 1.2],
    res: 2048,
    glsl: GRAIN + /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float rows = 8.; float row = floor(uv.y * rows);
  float shift = h11(mod(row, rows) + 4.) ;
  float x = uv.x * 2. + shift; float id = mod(floor(x), 2.) + mod(row, rows) * 7.;
  vec2 f = vec2(fract(x), fract(uv.y * rows));
  float t, p; oak(uv, vec2(h11(id) , floor(h11(id + 3.) * 13.) / 13. ), h, t, p);
  float gy = min(f.y, 1. - f.y) * (1.2 / rows); float gx = min(f.x, 1. - f.x) * 1.2;
  float edge = min(gx, gy);
  float gap = 1. - smoothstep(.0006, .0022, edge);
  float bevel = 1. - smoothstep(.0015, .006, edge);
  float cup = (f.y - .5);
  h += -gap * .002 - bevel * .0006 + cup * cup * -.0008 + h11(id + 8.) * .0004;
  // years of feet: broad worn patches where the oil has gone dull
  float worn = smoothstep(-.1, .5, fbm(uv, vec2(3., 2.), 4));
  float scr = smoothstep(.55, .75, pn(uv * vec2(60., 9.) + fbm(uv, vec2(3.), 2), vec2(60., 9.)));
  vec3 a = mix(srgb(88., 65., 47.), srgb(152., 121., 88.), clamp(t, 0., 1.));
  a *= .78 + h11(id + 1.) * .42;
  a = mix(a, a * vec3(1.06, .98, .9), h11(id + 2.));
  c = mix(a, a * 1.12 + .012, worn * .4) * (1. - p * .3);
  c *= 1. - gap * .88; c *= 1. - bevel * .22;
  r = mix(.36, .58, worn) + p * .2 + scr * .1 + gap * .4;
  cav = 1. - gap * .8;
}`,
  },
  painted: {
    size: [0.8, 0.8],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  // brush marks run along x; the odd nib and thin spot
  float brush = fbm(uv, vec2(2., 90.), 3);
  float wave = fbm(uv, vec2(4., 5.), 3);
  float nib = smoothstep(.09, .0, worley(uv, vec2(22.)).x) * step(.8, worley(uv, vec2(22.)).y);
  h = brush * .00012 + wave * .0005 + nib * .0002;
  c = vec3(.92 + wave * .07 + brush * .03);
  r = .46 + brush * .1 + wave * .14; cav = 1.;
}`,
  },
  plaster: {
    size: [2.4, 2.4],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 w = uv + vec2(fbm(uv, vec2(4.), 3), fbm(uv + .37, vec2(4.), 3)) * .05;
  float broad = fbm(uv, vec2(3.), 3);
  float trowel = fbm(w, vec2(7., 16.), 4);
  float ridge = 1. - abs(fbm(w + .5, vec2(9., 6.), 3)) * 2.; ridge = smoothstep(.86, 1., ridge);
  float grit = fbm(uv, vec2(180.), 2);
  h = broad * .008 + trowel * .0011 + ridge * .00008 + grit * .00022;
  c = vec3(.86) * (1. + broad * .07 + trowel * .08 + grit * .05);
  c *= mix(vec3(1.), vec3(1.02, .985, .94), smoothstep(-.2, .4, trowel));
  r = .9 + grit * .06; cav = 1.;
}`,
  },
  linen: {
    size: [0.3, 0.3],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float N = 176.;
  vec2 q = uv + vec2(fbm(uv, vec2(5.), 2), fbm(uv + .4, vec2(5.), 2)) * .006;
  vec2 g = q * N; vec2 f = fract(g) - .5; vec2 id = mod(floor(g), N);
  float over = mod(id.x + id.y, 2.);
  float slubX = h11(id.y + 2.) ; float slubY = h11(id.x + 71.);
  float wx = .36 + slubX * .12 + pn(vec2(q.x * 9., id.y), vec2(9., N)) * .1;
  float wy = .36 + slubY * .12 + pn(vec2(id.x, q.y * 9.), vec2(N, 9.)) * .1;
  float a = sqrt(max(0., 1. - pow(f.y / wx, 2.))) * (over > .5 ? 1. : .55);
  float b = sqrt(max(0., 1. - pow(f.x / wy, 2.))) * (over > .5 ? .55 : 1.);
  float y = max(a, b);
  h = y * .00042;
  float yarn = a > b ? slubX : slubY;
  c = vec3(.78 + yarn * .05 + fbm(uv, vec2(6.), 3) * .05) * (.66 + y * .46);
  r = .88; cav = .55 + y * .45;
}`,
  },
  knit: {
    size: [0.24, 0.24],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  // stocking stitch: columns of leaning loops
  vec2 n = vec2(20., 26.); vec2 g = uv * n; float col = floor(g.x);
  float s = fract(g.x) - .5; float sg = sign(s);
  g.y += abs(s) * 1.25 + pn(uv * 6., vec2(6.)) * .15;
  float v = fract(g.y) - .5; vec2 id = mod(vec2(col, floor(g.y)), n);
  float e = length(vec2((abs(s) - .25) / .235, v / .56));
  float loop = sqrt(max(0., 1. - e * e));
  float ply = sin((v * 1.1 + abs(s) * 2.4) * 22.) * .5 + .5;
  float fuzz = fbm(uv, vec2(120.), 2);
  h = loop * .0042 + ply * loop * .0007 + fuzz * .0004;
  c = vec3(.8) * (.4 + loop * .62) * (.92 + ply * .1) * (.94 + h21(id) * .12) * (1. + fuzz * .2);
  r = .95; cav = .35 + loop * .65;
}`,
  },
  rug: {
    size: [0.3, 0.3],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 n = vec2(30., 60.); vec2 g = uv * n; float row = floor(g.y); g.x += mod(row, 2.) * .5;
  vec2 id = mod(vec2(floor(g.x), row), n); vec2 f = fract(g) - .5;
  f += (h22(id) - .5) * .2;
  float t = sqrt(max(0., 1. - dot(f * vec2(1.75, 2.1), f * vec2(1.75, 2.1))));
  float fz = fbm(uv, vec2(90.), 2);
  h = t * .0026 + fz * .0006;
  c = vec3(.8) * (.45 + t * .55) * (.86 + h21(id + 4.) * .24) * (1. + fz * .25);
  r = .97; cav = .4 + t * .6;
}`,
  },
  brick: {
    size: [0.92, 0.6],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 n = vec2(4., 8.); vec2 w = uv + vec2(fbm(uv, vec2(9.), 2), fbm(uv + .3, vec2(9.), 2)) * .005;
  vec2 g = w * n; float row = floor(g.y); g.x += mod(row, 2.) * .5;
  vec2 id = mod(vec2(floor(g.x), row), n); vec2 f = fract(g);
  vec2 d = min(f, 1. - f) * uSize / n;
  float e = min(d.x, d.y) + fbm(uv, vec2(40.), 2) * .0025;
  float b = smoothstep(.004, .0085, e);
  float pit = fbm(uv, vec2(60., 40.), 4); float sand = fbm(uv, vec2(240.), 2);
  float chip = smoothstep(.2, .45, fbm(uv + .2, vec2(14.), 3));
  h = b * (.0045 + h21(id + 2.) * .002) + pit * .0011 * b + sand * .0004 - chip * b * .0013;
  vec3 a = mix(srgb(116., 74., 58.), srgb(158., 112., 88.), h21(id));
  a = mix(a, srgb(96., 64., 54.), step(.8, h21(id + 6.)) * .8);
  vec3 m = srgb(168., 158., 142.);
  c = mix(m * (1. + sand * .2), a * (1. + pit * .5), b);
  // limewash that has mostly rubbed off
  float lime = smoothstep(.0, .5, fbm(uv + .6, vec2(5., 4.), 4) + pit * .3);
  c = mix(c, srgb(206., 198., 184.), lime * .5);
  r = .93; cav = .5 + b * .5;
}`,
  },
  glaze: {
    size: [0.6, 0.6],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  // hand-made 10 cm tiles: every one sits at a slightly different angle
  vec2 n = vec2(6.); vec2 g = uv * n; vec2 id = mod(floor(g), n); vec2 f = fract(g) - .5;
  vec2 d = (.5 - abs(f)) * .1; float e = min(d.x, d.y) + fbm(uv, vec2(40.), 2) * .0009;
  float t = smoothstep(.0012, .0035, e);
  vec2 tilt = (h22(id + 5.) - .5) * .0016;
  float pool = fbm(uv + h21(id), vec2(22.), 3);
  h = t * (.002 + dot(f, tilt) + pool * .00035);
  float v = h21(id + 1.);
  vec3 a = vec3(.62 + v * .3) * (1. + pool * .22);
  a = mix(a, a * vec3(1.06, 1., .9), h21(id + 3.));
  c = mix(vec3(.42, .4, .36), a, t);
  r = mix(.92, .14 + max(0., pool) * .12, t); cav = .6 + t * .4;
}`,
  },
  metal: {
    size: [0.5, 0.5],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float smear = fbm(uv, vec2(5., 7.), 4); float dust = fbm(uv, vec2(120.), 2);
  float scr = smoothstep(.6, .8, pn(uv * vec2(9., 130.), vec2(9., 130.)));
  h = smear * .0003 + dust * .00004 - scr * .00003;
  c = vec3(.92 + smear * .1); r = .42 + smear * .34 + dust * .08 + scr * .1; cav = 1.;
}`,
  },
  ceramic: {
    size: [0.3, 0.3],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float throwing = sin(uv.y * 6.2832 * 14. + fbm(uv, vec2(3.), 2) * 4.);
  float pool = fbm(uv, vec2(6.), 4);
  vec2 w = worley(uv, vec2(34.)); float speck = smoothstep(.13, .06, w.x) * step(.72, w.y);
  h = throwing * .00012 + pool * .0004;
  c = vec3(.9 + pool * .12) * (1. - speck * .62);
  r = .3 + pool * .22 + speck * .3; cav = 1.;
}`,
  },
  wicker: {
    size: [0.2, 0.2],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 n = vec2(8., 22.); vec2 g = uv * n; vec2 id = mod(floor(g), n);
  float y = fract(g.y) - .5; float ph = (mod(id.y, 2.) * 2. - 1.) * sin(g.x * 3.14159);
  float strand = sqrt(max(0., 1. - pow(y / .5, 2.)));
  float fib = fbm(uv, vec2(12., 150.), 2);
  h = strand * .0022 + ph * .0026 * strand + fib * .0003;
  c = mix(srgb(108., 74., 44.), srgb(196., 152., 100.), h11(id.y + 3.) * .6 + ph * .2 + .2) * (.4 + strand * .6) * (.75 + ph * .25) * (1. + fib * .3);
  r = .72; cav = .4 + strand * .4 + ph * .2;
}`,
  },
  bark: {
    size: [0.4, 0.3],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float w = fbm(uv, vec2(5.), 3) * .08;
  float f = 1. - abs(fbm(vec2(uv.x, uv.y + w), vec2(5., 22.), 4)) * 2.4; f = smoothstep(.2, .95, f);
  float g = fbm(uv, vec2(60.), 3);
  h = -f * .006 + g * .002;
  c = mix(srgb(134., 108., 84.), srgb(46., 34., 26.), f) * (1. + g * .5);
  r = .96; cav = 1. - f * .6;
}`,
  },
  cork: {
    size: [0.3, 0.3],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 a = worley(uv + fbm(uv, vec2(20.), 2) * .02, vec2(46.)); float g = fbm(uv, vec2(90.), 2);
  h = -a.x * .0009 + g * .0003;
  c = mix(srgb(172., 130., 88.), srgb(198., 156., 110.), a.y) * (1. - smoothstep(.5, .85, a.x) * .28) * (1. + g * .3);
  r = .95; cav = 1. - a.x * .4;
}`,
  },
  paper: {
    size: [0.3, 0.3],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float f = fbm(uv, vec2(70.), 3); float b = fbm(uv, vec2(3.), 3);
  h = f * .00006 + b * .0008; c = vec3(.93 + f * .05 + b * .03); r = .9; cav = 1.;
}`,
  },
  turf: {
    size: [1.6, 1.6],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float a = fbm(uv, vec2(5.), 4), b = fbm(uv, vec2(70., 40.), 3), d = fbm(uv + .3, vec2(40., 80.), 3);
  h = (b + d) * .006 + a * .01;
  c = mix(srgb(44., 58., 28.), srgb(98., 112., 56.), clamp(.5 + a * .5 + b * .7 + d * .5, 0., 1.));
  c = mix(c, srgb(92., 78., 54.), smoothstep(.25, .6, fbm(uv + .7, vec2(6.), 4)) * .4);
  r = .95; cav = 1.;
}`,
  },
  slab: {
    size: [1.8, 1.8],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 n = vec2(3., 4.); vec2 g = uv * n; float row = floor(g.y); g.x += mod(row, 2.) * .5; vec2 id = mod(vec2(floor(g.x), row), n); vec2 f = fract(g);
  vec2 d = min(f, 1. - f) * uSize / n; float e = min(d.x, d.y) + fbm(uv, vec2(22.), 3) * .012;
  float t = smoothstep(.006, .016, e); float p = fbm(uv + h21(id), vec2(14.), 5), q = fbm(uv, vec2(120.), 2);
  h = t * (.012 + h21(id + 2.) * .004 + p * .006) + q * .0008;
  vec3 a = mix(srgb(112., 108., 98.), srgb(164., 156., 140.), clamp(.5 + p * .6 + (h21(id) - .5) * .5, 0., 1.));
  c = mix(mix(srgb(52., 62., 34.), srgb(70., 62., 48.), h21(id + 5.)), a * (1. + q * .2), t);
  r = .78 + p * .12; cav = .5 + t * .5;
}`,
  },
  // weathered stone, close to: crystals packed together, pits where some fell out, hairline cracks, freckles of lichen
  stone: {
    size: [0.5, 0.5],
    res: 1024,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float big = fbm(uv, vec2(5.), 5), mid = fbm(uv, vec2(26.), 4), fine = fbm(uv, vec2(150.), 3);
  vec2 g = worley(uv + big * .01, vec2(130.)), s = worley(uv, vec2(58.)), l = worley(uv + vec2(mid, fine) * .012, vec2(11.));
  float pit = smoothstep(.34, .1, s.x) * step(.62, s.y);
  float crack = smoothstep(.016, .0, abs(fbm(uv + mid * .012, vec2(4.), 4))) * smoothstep(.02, .2, fbm(uv + .3, vec2(3.), 2));
  float crust = smoothstep(.3, .22, l.x + fine * .16) * step(.7, l.y);
  h = big * .0032 + mid * .0016 + fine * .0005 + (g.y - .5) * .00035 - pit * .0014 - crack * .0018 + crust * .0005;
  c = vec3(.74 + big * .2 + mid * .16) + (g.y - .5) * .15; c = mix(c, vec3(.36, .35, .34), step(.9, g.y) * .55); c = mix(c, vec3(.97, .95, .9), step(g.y, .08) * .6);
  c = mix(c, vec3(.83, .85, .74), crust * .7); c *= 1. - pit * .4; c *= 1. - crack * .6;
  r = .86 + mid * .1 - step(g.y, .08) * .25; cav = 1. - pit * .5 - crack * .6;
}`,
  },
  fur: {
    size: [0.12, 0.12],
    res: 512,
    glsl: /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  vec2 w = uv + vec2(fbm(uv, vec2(7.), 2), fbm(uv + .5, vec2(7.), 2)) * .09;
  float s = 1. - abs(fbm(w, vec2(22., 30.), 4)) * 2.;
  h = s * .0016; c = vec3(.72 + s * .22); r = .98; cav = .5 + s * .5;
}`,
  },
}

/** Bake every recipe. Returns { name: { map, normalMap, ormMap, size } }. */
export async function bakeAll(renderer, quality = 1) {
  const scene = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const plane = new THREE.PlaneGeometry(2, 2)
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const out = {}
  const jobs = []
  for (const [name, spec] of Object.entries(RECIPES)) {
    const res = Math.max(256, spec.res * quality)
    const rt = new THREE.WebGLRenderTarget(res, res, { count: 3, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })
    rt.textures.forEach((t, i) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.anisotropy = aniso
      if (i === 0) t.colorSpace = THREE.SRGBColorSpace
    })
    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      depthTest: false,
      uniforms: { uSize: { value: new THREE.Vector2(...spec.size) }, uTexel: { value: 1 / res } },
      vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: NOISE + spec.glsl + MAIN,
    })
    const quad = new THREE.Mesh(plane, mat)
    quad.frustumCulled = false
    scene.add(quad)
    jobs.push({ quad, rt })
    const [map, normalMap, ormMap] = rt.textures
    out[name] = { map, normalMap, ormMap, size: spec.size, rt }
  }
  // the graphics driver gets every program at once and works on them in the background; then one is painted
  // at a time, with a gap after each, so the page can draw its words and answer clicks meanwhile
  renderer.setRenderTarget(jobs[0].rt)
  const ready = renderer.compileAsync(scene, cam).catch(() => {})
  renderer.setRenderTarget(null)
  await ready
  for (const { quad, rt } of jobs) {
    for (const q of jobs) q.quad.visible = q.quad === quad
    renderer.setRenderTarget(rt)
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    quad.material.dispose()
    await new Promise((ok) => setTimeout(ok))
  }
  plane.dispose()
  return out
}
