// The television over the fire: quiet views, drawn as they are watched. Nobody in them, no animals, nothing to follow.
import * as THREE from 'three'
import { box, Kit } from './geo'
import { N2 } from './fx'

/** id, name, what it sounds like and how loud, the colour it throws into the room */
export const VIEWS = [
  { id: 'sea', name: 'By the sea', sound: 'waves', gain: 0.9, col: [1, 0.55, 0.36] },
  { id: 'forest', name: 'Forest in the mist', sound: 'wind', gain: 0.55, col: [0.55, 0.85, 0.6] },
  { id: 'snow', name: 'Falling snow', sound: 'wind', gain: 0.4, col: [0.5, 0.62, 1] },
  { id: 'lights', name: 'Northern lights', sound: 'wind', gain: 0.25, col: [0.28, 0.95, 0.68] },
  { id: 'city', name: 'City in the rain', sound: 'rain', gain: 0.7, col: [1, 0.66, 0.42] },
  { id: 'falls', name: 'A waterfall', sound: 'falls', gain: 0.6, col: [0.62, 0.9, 0.86] },
  { id: 'clouds', name: 'Above the clouds', sound: 'wind', gain: 0.45, col: [1, 0.72, 0.55] },
  { id: 'dunes', name: 'Desert at dusk', sound: 'wind', gain: 0.35, col: [1, 0.5, 0.32] },
  { id: 'kelp', name: 'Under the sea', sound: 'deep', gain: 0.7, col: [0.25, 0.85, 0.75] },
  { id: 'orbit', name: 'Earth from above', sound: 'deep', gain: 0.4, col: [0.4, 0.6, 1] },
  { id: 'train', name: 'From a train', sound: 'rails', gain: 0.7, col: [1, 0.78, 0.55] },
]
export const TV = { w: 1.44, h: 0.815, x: 1.7, y: 1.4, z: 0.31 } // over the fire

const FRAG = /* glsl */ `
vec3 sea(vec2 p, float t){
  float h = .54; vec3 c;
  if (p.y > h) {
    float y = (p.y - h) / (1. - h);
    c = mix(vec3(1.05, .46, .2), vec3(.1, .2, .5), pow(y, .55));
    c = mix(c, vec3(1.1, .5, .34), smoothstep(.42, .78, fb(vec2(p.x * 1.3 + t * .008, y * 4.2 + p.x * .6))) * .75 * (1. - y * .45));
    float s = length(p - vec2(1.2, h + .075)); c += vec3(2., 1.25, .55) * (1. - smoothstep(.05, .056, s)) + vec3(1., .42, .12) * exp(-s * 5.5);
  } else {
    float d = (h - p.y) / h, z = 1. / (d + .05);
    float w = fb(vec2(p.x * z * .55, z * 1.7 + t * .5)), g = no(vec2(p.x * z * 1.6, z * 4.6 + t * 1.1));
    c = mix(vec3(.85, .42, .22), vec3(.015, .16, .27), pow(d, .38)) * (.7 + .65 * w);
    c += vec3(1.5, .75, .28) * exp(-abs(p.x - 1.2) * (4. + 9. * (1. - d))) * (.25 + .75 * smoothstep(.42, .72, g * .6 + w * .42)) * (1. - d * .6);
    float b = p.y - (.13 + .05 * p.x + .028 * sin(t * .37) + .05 * (no(vec2(p.x * 2.4, t * .1)) - .5));
    vec3 sand = vec3(.5, .29, .17) * (.75 + .4 * (1. - smoothstep(-.12, -.02, b))) + .06 * (no(p * 26.) - .5);
    c = mix(sand, c, smoothstep(-.006, .006, b));
    c = mix(c, vec3(1.15, 1.02, .92), .85 * (1. - smoothstep(.004, .034, abs(b - .008))) * (.35 + .8 * no(p * vec2(16., 34.) + t * .15)));
    float b2 = b - .1 - .02 * sin(t * .29 + 1.); c = mix(c, vec3(1., .9, .82), .55 * (1. - smoothstep(.0, .014, abs(b2))) * smoothstep(.35, .7, no(vec2(p.x * 5., t * .13))));
  }
  return c;
}
vec3 forest(vec2 p, float t){
  vec3 mist = mix(vec3(.62, .74, .62), vec3(.95, .9, .62), smoothstep(.2, 1.1, p.y) * smoothstep(0., 1.6, p.x)), c = mist;
  for (int i = 0; i < 5; i++) {
    float k = float(i) / 4., s = mix(9., 2.2, k), x = p.x * s + float(i) * 7.3, ground = mix(.42, .06, k) + .05 * no(vec2(x * .4, 3.));
    vec3 col = mix(mist * .86, vec3(.02, .085, .05), pow(k, .75));
    float a = (1. - smoothstep(ground - .01, ground + .01, p.y));
    for (int j = -1; j <= 1; j++) {
      float id = floor(x) + float(j), r = hh(vec2(id, float(i))), cx = id + .5 + (r - .5) * .5, top = ground + mix(.34, 1.15, k) * (.65 + .5 * r), y = (top - p.y) / (top - ground);
      float tier = fract(y * (8. + 3. * r)), w = (.03 + .3 * y) * (.5 + .5 * tier) + .05 * y * no(vec2(p.y * 70., x * 9.));
      a = max(a, (1. - smoothstep(0., .03 * s * .22, abs(x - cx) - w * step(0., y))) * step(0., y) * step(ground - .02, p.y));
    }
    c = mix(c, col, a);
    c = mix(c, mist, (1. - k) * .5 * smoothstep(.35, .75, fb(vec2(p.x * 1.4 - t * .03 * (1. + k), p.y * 3. + float(i)))) * (1. - smoothstep(.2, .75, p.y)));
  }
  float ray = smoothstep(.45, .8, no(vec2((p.x + p.y * .55) * 5., t * .03))) * smoothstep(.1, 1., p.y); c += vec3(.55, .46, .2) * ray * .45;
  return c * 1.02;
}
vec3 snow(vec2 p, float t){
  vec3 c = mix(vec3(.62, .52, .74), vec3(.1, .17, .42), smoothstep(.35, 1., p.y));
  for (int i = 0; i < 3; i++) {
    float k = float(i), x = p.x * (1.4 + k * .5) + k * 5.1, h = .68 - k * .16 + (fb(vec2(x, k)) - .5) * (.62 - k * .16), e = (1. - smoothstep(-.006, .006, p.y - h));
    float ridge = fb(vec2(x * 5. + p.y * 3., p.y * 7. + k)); vec3 rock = mix(vec3(.3, .34, .56), vec3(.8, .84, 1.), smoothstep(.42, .55, ridge + (p.y - h) * .7 + .12)); c = mix(c, mix(rock, vec3(.42, .42, .68), .55 - k * .22), e);
  }
  float g = .24 + .05 * no(vec2(p.x * 2., 1.)); vec2 q = p - vec2(.52, g - .012);
  float tx = p.x * 11., tr = hh(vec2(floor(tx), 2.)), ty = (g + .07 + .12 * tr - p.y) / (.08 + .12 * tr);
  c = mix(c, vec3(.05, .1, .17), (1. - smoothstep(0., .06, abs(fract(tx) - .5) - .42 * ty * (.7 + .3 * fract(ty * 5.)))) * step(0., ty) * step(.18, abs(p.x - .52)));
  c = mix(c, vec3(.12, .06, .045), step(abs(q.x), .075) * step(abs(q.y - .04), .045)); c = mix(c, vec3(.86, .9, 1.), step(abs(q.x), .1 - max(0., q.y - .08) * 1.35) * step(.078, q.y) * step(q.y, .15));
  float win = step(abs(abs(q.x) - .036), .016) * step(abs(q.y - .046), .018); c = mix(c, vec3(2.4, 1.25, .35), win); c += vec3(.8, .34, .06) * exp(-length(q - vec2(0., .03)) * 9.) * .55;
  c = mix(c, vec3(.74, .8, 1.) * (.72 + .3 * p.y / g) + vec3(.7, .3, .06) * exp(-length(q * vec2(1., 2.4)) * 8.), (1. - smoothstep(-.008, .008, p.y - g)));
  for (int i = 0; i < 4; i++) {
    float s = 16. - float(i) * 3.4; vec2 f = p * s + vec2(sin(t * .3 + float(i)) * .7, t * (.55 + float(i) * .16)), id = floor(f); float r = hh(id + float(i) * 17.);
    c += vec3(.85, .9, 1.) * (1. - smoothstep(.03, .13, length(fract(f) - .5 - (vec2(r, fract(r * 7.)) - .5) * .6))) * step(.55, r) * .75;
  }
  return c;
}
vec3 sky(vec2 p, float t){
  vec3 c = mix(vec3(.03, .09, .13), vec3(.008, .012, .045), p.y);
  vec2 s = p * 26.; float r = hh(floor(s)); c += (1. - smoothstep(.02, .16, length(fract(s) - .5))) * step(.86, r) * (.5 + .4 * sin(t * (.4 + r) + r * 40.));
  for (int i = 0; i < 3; i++) {
    float k = float(i), y0 = .42 + k * .1 + .11 * sin(p.x * (1.7 + k * .6) + t * .06 * (1. + k) + k * 2.) + .1 * (no(vec2(p.x * 2. + t * .05, k * 9.)) - .5), y = p.y - y0;
    float folds = .35 + .9 * pow(no(vec2(p.x * 13. + sin(p.y * 3. + t * .2) * .6 + k * 31., t * .13)), 1.6);
    c += mix(vec3(.12, 1.15, .55), vec3(.5, .16, .85), smoothstep(.02, .42, y)) * smoothstep(-.03, .03, y) * exp(-max(0., y) * (5.2 + k)) * folds * (1. - k * .22);
  }
  return c;
}
vec3 lights(vec2 p, float t){
  float h = .27; vec3 c;
  if (p.y > h) c = sky(p, t);
  else { float d = h - p.y; vec2 q = vec2(p.x + (no(vec2(p.x * 9., d * 60. + t * .5)) - .5) * .05 * (.3 + d * 4.), h + d * 1.9); c = sky(q, t) * vec3(.5, .62, .7) * (1. - d * 1.2); }
  float hill = h + .035 + .11 * fb(vec2(p.x * 1.7, 4.)) + .03 * abs(fract(p.x * 17.) - .5) * hh(vec2(floor(p.x * 17.), 1.)), m = abs(p.y - h);
  c = mix(c, vec3(.006, .014, .02), (1. - smoothstep(-.004, .006, m - (hill - h) * (p.y < h ? .8 : 1.))));
  return c * 1.25;
}
vec3 city(vec2 p, float t){
  vec3 c = mix(vec3(.42, .2, .2), vec3(.03, .045, .12), smoothstep(.1, .85, p.y)); float h = .24;
  vec2 q = p; float wet = 1.; if (p.y < h) { q.y = h + (h - p.y) * 1.25; q.x += (no(vec2(p.x * 12., p.y * 44. - t * .3)) - .5) * .045; wet = .5; c = mix(vec3(.42, .2, .2), vec3(.03, .045, .12), smoothstep(.1, .85, q.y)); }
  for (int i = 0; i < 3; i++) {
    float k = float(i), s = 9. - k * 2.4, x = q.x * s + k * 3.7, id = floor(x), r = hh(vec2(id, k + 5.)), top = h + (.62 - k * .15) * (.35 + .65 * r);
    if (q.y > top || fract(x) < .035) continue;
    c = mix(vec3(.13, .085, .15), vec3(.018, .02, .042), k / 2.);
    vec2 w = vec2(fract(x) * (5. + floor(r * 3.)), (q.y - h) * (34. - k * 7.)), wi = floor(w); float on = hh(wi + id * 13. + k * 71.), f = fract(on * 9. + t * .012);
    vec2 e = abs(fract(w) - .5); float pane = (1. - smoothstep(.26, .36, e.x)) * (1. - smoothstep(.26, .36, e.y));
    c += mix(vec3(1.5, .85, .32), vec3(.55, .8, 1.25), step(.8, fract(on * 31.))) * pane * step(.58, on) * smoothstep(0., .04, f) * (1. - smoothstep(.96, 1., f)) * (.5 + .3 * k);
  }
  c *= wet;
  for (int i = 0; i < 9; i++) { float k = float(i), dir = mod(k, 2.) * 2. - 1., x = mod(k * .37 + t * dir * (.035 + .012 * mod(k, 3.)), 2.1) - .15, y = .1 + .05 * mod(k, 2.) + .01 * k * .5, d = length(p - vec2(x, y)); c += (dir > 0. ? vec3(1., .82, .5) : vec3(1.1, .12, .06)) * (1. - smoothstep(.03, .042, d)) * .55; }
  c += vec3(.5, .55, .7) * smoothstep(.9, 1., no(vec2(p.x * 70. + p.y * 6., p.y * 2.6 + t * 3.4))) * .16;
  return c;
}
vec3 falls(vec2 p, float t){
  float rock = fb(p * vec2(3.2, 4.6) + 2.), ledge = fb(vec2(p.x * 2.2, floor(p.y * 7.) * 3.1));
  vec3 c = mix(vec3(.05, .07, .055), vec3(.2, .22, .17), smoothstep(.3, .75, rock * .6 + ledge * .4)); c = mix(c, vec3(.05, .15, .04), smoothstep(.52, .66, fb(p * 5. + 9.)) * smoothstep(.2, .5, abs(p.x - .92)));
  float pool = .2; vec3 fog = vec3(.72, .84, .84);
  float w = .2 + .05 * (1. - p.y) + .05 * no(vec2(p.y * 6., 2.)), x = (p.x - .92 - .05 * sin(p.y * 4.)) / w, f = (1. - smoothstep(.8, 1.05, abs(x))) * step(pool, p.y) * (1. - smoothstep(.93, .98, p.y));
  float s = no(vec2(x * 9., p.y * 2.6 + t * 2.3)) * .55 + no(vec2(x * 24., p.y * 6. + t * 3.6)) * .45; c = mix(c, mix(vec3(.3, .45, .48), vec3(1.05, 1.12, 1.1), smoothstep(.25, .75, s)), f * (.6 + .4 * s));
  if (p.y < pool) { float d = (pool - p.y) / pool; vec2 q = vec2((p.x - .92) / (d + .25), t * .35 - 1. / (d + .3)); float r = no(q * vec2(4., 5.)) * .6 + no(q * vec2(11., 13.)) * .4; c = mix(vec3(.16, .36, .34), vec3(.02, .1, .1), d) * (.7 + .7 * r) + fog * smoothstep(.6, .85, r) * exp(-abs(p.x - .92) * 3.5) * .5; }
  c = mix(c, fog, (.75 * exp(-abs(p.y - pool) * 11.) * exp(-abs(p.x - .92) * 2.6)) * (.55 + .5 * fb(vec2(p.x * 3. - t * .06, p.y * 4. - t * .16))));
  c += vec3(.5, .46, .26) * smoothstep(.5, .85, no(vec2((p.x - p.y * .5) * 4., t * .025))) * smoothstep(.2, 1., p.y) * .28; return c * (.35 + .65 * c);
}
vec3 clouds(vec2 p, float t){
  float h = .5; vec3 up = mix(vec3(1.15, .68, .42), vec3(.1, .24, .58), pow(clamp((p.y - h) / .5, 0., 1.), .6)), c = up; vec2 sun = vec2(.62, h + .07); float d = length(p - sun); c += vec3(2.2, 1.5, .8) * (1. - smoothstep(.028, .034, d)) + vec3(1., .5, .2) * exp(-d * 5.);
  c = mix(c, vec3(1.2, .75, .56), smoothstep(.55, .8, fb(vec2(p.x * 1.1 + t * .006, p.y * 9.))) * .5 * step(h, p.y));
  for (int i = 0; i < 5; i++) { float k = float(i) / 4., z = mix(9., 1.5, k), y = h - .015 - .5 * k * k * .95, n = fb(vec2(p.x * z * .55 + t * (.02 + .07 * k) + k * 13., k * 7.)), top = y + (n - .42) * mix(.05, .34, k), a = smoothstep(-.004, .02 + .05 * k, top - p.y);
    float lit = smoothstep(.0, .16 * (.2 + k), top - p.y), puff = fb(vec2(p.x * z * 1.5 + t * (.02 + .07 * k) * 2.7, p.y * z * 2.2 + k * 5.)); c = mix(c, mix(vec3(1.25, .84, .62), mix(vec3(.62, .5, .62), vec3(.34, .36, .56), k), lit) * (.72 + .5 * puff), a * mix(.7, 1., k)); }
  return c;
}
vec3 dunes(vec2 p, float t){
  vec3 c = mix(vec3(.95, .42, .22), vec3(.05, .07, .22), pow(clamp((p.y - .36) / .64, 0., 1.), .5)); vec2 s = p * 30.; float r = hh(floor(s)); c += (1. - smoothstep(.02, .13, length(fract(s) - .5))) * step(.9, r) * smoothstep(.62, .95, p.y) * (.6 + .3 * sin(t * (.4 + r) + r * 40.));
  float m = length(p - vec2(1.36, .8)); c = mix(c, vec3(1.15, 1.08, .95), (1. - smoothstep(.032, .036, m)) * smoothstep(.03, .034, length(p - vec2(1.35, .808))));
  for (int i = 0; i < 5; i++) { float k = float(i) / 4., f = mix(3.4, .9, k), x = p.x * f + float(i) * 4.7, y = mix(.43, .1, k) + (abs(fract(x * .5 + .12 * sin(x * 1.7)) - .5) * -.42 + .1) * mix(.32, .62, k), e = y - p.y;
    float slope = fract(x * .5 + .12 * sin(x * 1.7)) - .5, rip = no(vec2(p.x * f * 5. + e * 30., e * mix(170., 70., k) + sin(p.x * f * 6.) * 1.4)); vec3 col = mix(vec3(.88, .42, .2), vec3(.22, .1, .13), smoothstep(-.03, .05, slope + e * .5) * (1. - smoothstep(.18, .46, slope))) * (.88 + .22 * rip * k); col = mix(col, vec3(.95, .44, .26), (1. - k) * .55); c = mix(c, col, smoothstep(-.002, .003, e));
    c += vec3(.9, .5, .3) * exp(-abs(e + .006) * 110.) * smoothstep(.45, .8, no(vec2(x * 5. - t * .9, float(i)))) * .35 * k; }
  return c;
}
vec3 kelp(vec2 p, float t){
  vec3 c = mix(vec3(.005, .05, .08), vec3(.1, .52, .5), pow(p.y, 1.5)); float ray = 0.; for (int i = 0; i < 3; i++) { float k = float(i); ray += smoothstep(.5, .95, no(vec2((p.x - .9) / (1.6 - p.y) * (3. + k * 2.) + t * .06 * (k - 1.), k * 7. + t * .05))); } c += vec3(.4, .75, .6) * ray * p.y * p.y * .4;
  for (int i = 0; i < 4; i++) { float k = float(i) / 3., s = mix(9., 2.6, k), sway = sin(p.y * 3.2 + t * .45 + k * 4.) * .16 * p.y + sin(p.y * 7. - t * .3) * .03, x = p.x * s + float(i) * 3.3 + sway * s * .35, id = floor(x), r = hh(vec2(id, k * 9.)), cx = .5 + (r - .5) * .4, tall = .55 + .6 * r, u = x - id - cx; if (r < .25) continue;
    float a = (1. - smoothstep(.02, .03, abs(u))); float L = p.y * (16. - k * 7.) + r * 5., q = fract(L), sd = mod(floor(L), 2.) * 2. - 1., b = u * sd; a = max(a, (1. - smoothstep(-.01, .02, abs(q - .35 - b * .9 - .1 * sin(t * .6 + L)) - .2 * sin(clamp(b / .36, 0., 1.) * 3.14))) * step(0., b)); a *= (1. - smoothstep(tall - .04, tall, p.y));
    c = mix(c, mix(vec3(.06, .3, .3), vec3(.06, .13, .03) + vec3(.2, .26, .04) * p.y, k), a * mix(.55, .97, k)); }
  float g = .07 + .03 * no(vec2(p.x * 3., 1.)); c = mix(c, vec3(.12, .2, .16) * (.7 + .6 * no(p * vec2(20., 60.))) + vec3(.2, .4, .3) * pow(no(p * vec2(7., 26.) + vec2(t * .25, -t * .2)), 4.) * 2., (1. - smoothstep(-.006, .006, p.y - g)));
  for (int i = 0; i < 3; i++) { float s = 7. + float(i) * 5.; vec2 f = p * s + vec2(sin(t * .7 + float(i)) * .2, -t * (.35 + .1 * float(i))), id = floor(f); float r = hh(id + float(i) * 9.); float d = length(fract(f) - .5 - (vec2(r, fract(r * 9.)) - .5) * .5); c += vec3(.5, .8, .75) * (1. - smoothstep(0., .02, abs(d - .05 * r - .02))) * step(.87, r) * .6; } return c;
}
vec3 orbit(vec2 p, float t){
  vec2 s = p * 34.; float r = hh(floor(s)); vec3 c = vec3(.004, .005, .012) + (1. - smoothstep(.02, .12, length(fract(s) - .5))) * step(.9, r) * (.3 + r * .7); vec2 o = p - vec2(.88, -1.32); float R = 1.72, d = length(o);
  c += vec3(.12, .42, 1.1) * exp(-max(0., d - R) * 24.) * .9; if (d < R) { vec3 n = vec3(o, sqrt(R * R - d * d)) / R; float a = t * .012; vec2 q = vec2(atan(n.x, n.z) * 2.6 + a * 4., asin(clamp(n.y, -1., 1.)) * 3.4);
    float land = smoothstep(.5, .56, fb(q * 1.5 + 4.)), cl = smoothstep(.5, .78, fb(q * vec2(2.3, 3.4) + vec2(a * 2., 0.) + fb(q * 5.) * .6)), day = smoothstep(-.32, .3, dot(n, normalize(vec3(-.75, .55, .2)))); vec3 sea = vec3(.012, .07, .2), gr = mix(vec3(.05, .13, .05), vec3(.3, .23, .12), no(q * 4.)); vec3 e = mix(sea, gr, land); e += vec3(.5, .6, .7) * pow(max(0., 1. - length(n.xy - vec2(-.3, .72)) * 2.2), 3.) * (1. - land) * .5; e = mix(e, vec3(.92), cl * .9) * (day * 1.25 + .012);
    vec2 g = q * 34.; float on = step(.72, hh(floor(g))) * (1. - smoothstep(.1, .45, length(fract(g) - .5))) * smoothstep(.52, .7, no(q * 5. + 3.)); e += vec3(1.5, .85, .3) * on * land * (1. - day) * (1. - cl) * .8; float rim = pow(1. - n.z, 3.2); e += vec3(.16, .45, 1.) * rim * (day * 1.3 + .06); c = e; }
  return c;
}
vec3 train(vec2 p, float t){
  float h = .4; vec3 c = mix(vec3(1.05, .72, .46), vec3(.24, .36, .6), smoothstep(h, 1., p.y)); c = mix(c, vec3(1.1, .84, .68), smoothstep(.5, .8, fb(vec2(p.x * 1.2 + t * .01, p.y * 6.))) * .6); c += vec3(1., .55, .22) * exp(-length(p - vec2(1.3, .5)) * 4.) * .7;
  for (int i = 0; i < 3; i++) { float k = float(i), y = h + .13 - k * .055 + (fb(vec2(p.x * (1.3 + k * .8) + t * (.02 + k * .035), k * 5.)) - .45) * (.3 - k * .06); c = mix(c, mix(vec3(.52, .47, .56), vec3(.2, .27, .2), k / 2.), (1. - smoothstep(-.004, .004, p.y - y))); }
  if (p.y < h) { float z = 1. / (h - p.y + .04); vec2 q = vec2((p.x - .9) * z * .7 + t * 1.1, z); float f = hh(vec2(floor(q.x * .22 + .3 * floor(z * .5)), floor(z * .5))), row = .5 + .5 * sin(q.x * 3. * step(.5, f) + z * 9. * step(f, .5)); vec3 fld = mix(vec3(.2, .27, .08), mix(vec3(.55, .42, .13), vec3(.33, .2, .13), step(.66, f)), step(.33, f)) * (.72 + .34 * row * (1. - smoothstep(4., 20., z))); c = mix(c, mix(fld, vec3(.62, .55, .42), smoothstep(5., 24., z) * .8), (1. - smoothstep(h - .008, h, p.y))); }
  for (int i = 0; i < 3; i++) { float k = float(i), s = 3.2 - k * 1.05, x = p.x * s + t * (.5 + k * .85), id = floor(x), r = hh(vec2(id, k + 2.)); if (r < .4) continue; vec2 q = vec2(fract(x) - .5, (p.y - (h - .03 - k * .1)) * s); float n = no(vec2(x * 13., p.y * s * 13.)) * .1, a = max((1. - smoothstep(-.02, .02, length((q - vec2(0., .32)) * vec2(1., .8)) - .19 - .06 * r - n)), step(abs(q.x), .018) * step(0., q.y) * step(q.y, .3)); c = mix(c, vec3(.07, .11, .06) * (1. + q.y * 2.4) + vec3(.2, .1, .03) * smoothstep(.0, .2, q.x), a); }
  float pole = p.x * .55 + t * 1.25, u = fract(pole) - .5; c = mix(c, vec3(.05, .05, .055), (1. - smoothstep(.004, .007, abs(u))) * .9); float sag = .86 - .13 * (.25 - u * u) * 4. * .5; c = mix(c, vec3(.05, .05, .055), (1. - smoothstep(.002, .0045, min(abs(p.y - sag), abs(p.y - sag - .045)))) * .8);
  float e = min(min(p.x - .05, 1.72 - p.x), min(p.y - .07, .95 - p.y)); c = mix(vec3(.09, .075, .065) * (.8 + .5 * (1. - smoothstep(-.05, 0., e))), c + vec3(.04, .03, .025) * smoothstep(.55, .8, no(vec2((p.x + p.y) * 3., 3.))), smoothstep(-.003, .003, e)); return c;
}
`
/** Each view is a program of its own, made when it is first watched: one with all of them in it takes seconds to prepare. */
const scene = (id) => { const a = FRAG.indexOf(`vec3 ${id}(`), b = FRAG.indexOf('\nvec3 ', a + 1); return FRAG.slice(a, b < 0 ? undefined : b) }
const program = (id) => `${N2}varying vec2 vUv; uniform float uT;\n${id === 'lights' ? scene('sky') : ''}\n${scene(id)}\nvoid main(){ gl_FragColor = vec4(max(${id}(vec2(vUv.x * 1.77, vUv.y), uT), 0.), 1.); }`

/** The set itself. `k` is how far on it is; draw() paints the next picture into its screen. */
export class Television {
  constructor(M, r, tier) {
    this.r = r; this.t = 40; this.k = 0; this.view = 0; this.fade = 1; this.wait = 0; this.every = tier ? 1 / 40 : 1 / 20
    const W = [384, 640, 896][tier], rt = (this.rt = new THREE.WebGLRenderTarget(W, Math.round(W / 1.77), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: tier ? 8 : 2 }))
    this.mats = {}; this.uT = { value: 0 }; this.scene = new THREE.Scene(); const q = (this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))); q.frustumCulled = false; this.scene.add(q); this.cam = new THREE.Camera()
    const K = new Kit(M), { w, h } = TV
    K.add(box(w, h, 0.034, { r: 0.006, seg: 2 }), 'enamel', '#1b1a1a', { p: [0, 0, 0.034] }).add(box(w * 0.6, h * 0.5, 0.03, { r: 0.006 }), 'enamel', '#141313', { p: [0, 0, 0.012] })
    this.g = K.build(); this.g.name = 'tv'
    this.glass = new THREE.MeshStandardMaterial({ color: '#050505', emissive: '#fff', emissiveMap: rt.texture, emissiveIntensity: 0, roughness: 0.16, metalness: 0 })
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.024), this.glass); s.position.set(0, 0.002, 0.0525); this.g.add(s)
  }
  #mat(id) { return (this.mats[id] ??= new THREE.ShaderMaterial({ uniforms: { uT: this.uT }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: program(id), depthTest: false, depthWrite: false })) }
  /** Makes a view ready to show, off to one side, so turning to it doesn't stop the house. */
  async warm(i) { const s = new THREE.Scene(); s.add(new THREE.Mesh(this.quad.geometry, this.#mat(VIEWS[i].id))); const was = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); const p = this.r.compileAsync(s, this.cam); this.r.setRenderTarget(was); await p.catch(() => {}) }
  get now() { return VIEWS[this.view] }
  get glow() { return this.k * this.fade }
  set(k) { this.k = k; this.glass.emissiveIntensity = 1.15 * this.glow; this.glass.roughness = 0.2 + 0.8 * k; this.glass.envMapIntensity = 1 - 0.8 * k }
  draw(dt, calm) {
    this.t += dt * (calm ? 0.25 : 1); this.wait -= dt; if (this.wait > 0) return
    this.wait = this.every; const { r } = this, was = r.getRenderTarget(), auto = r.autoClear
    this.uT.value = this.t; this.quad.material = this.#mat(this.now.id); r.autoClear = false; r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(was); r.autoClear = auto
  }
}
export function remote(M) {
  const K = new Kit(M)
  K.add(box(0.042, 0.016, 0.15, { r: 0.006, seg: 3 }), 'enamel', '#22201f', { p: [0, 0.008, 0] })
  for (let i = 0; i < 4; i++) for (const s of i ? [-1, 0, 1] : [0]) K.add(box(0.008, 0.003, 0.008, { r: 0.001, seg: 1 }), 'enamel', i ? '#8a857c' : '#a34a38', { p: [s * 0.012, 0.0165, -0.055 + i * 0.022] })
  return K.build()
}
