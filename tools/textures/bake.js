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
  wood: {
    size: [1.2, 0.6],
    res: 1024,
    glsl: GRAIN + /* glsl */ `
void surf(vec2 uv, out float h, out vec3 c, out float r, out float cav){
  float t, p; oak(uv, vec2(0.), h, t, p);
  c = mix(srgb(166., 150., 134.), srgb(246., 236., 222.), clamp(t, 0., 1.));
  c *= 1. - p * .35;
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
