// ?cold makes every shader a new one, as on a first visit (the browser and the graphics driver both keep old ones), and writes down in window.slow every call that held the page up.
// why(r): which programs those were, and what sets each apart from the most alike of the others.
export function why(r) {
  const P = r.info.programs, key = (p) => p.cacheKey.split(',')
  return window.slow.filter((s) => typeof s[0] === 'object').map(([p, t, d]) => { const me = P.find((q) => q.program === p); if (!me) return ['gone', t, d]; const a = key(me); let best = null, n = 1e9
    for (const q of P) if (q !== me && q.name === me.name) { const b = key(q), x = a.map((v, i) => [i, v, b[i]]).filter(([, v, w]) => v !== w); if (b.length === a.length && x.length < n) { n = x.length; best = x } }
    return [me.name, t, d, a[a.length - 1].slice(0, 60), best?.slice(0, 5).map((x) => x.map((v) => String(v).slice(0, 50)).join('|'))] })
}
export function cold(g) {
  const src = g.shaderSource.bind(g), n = () => (Math.random() * 1e-7).toExponential(6)
  g.shaderSource = (s, t) => { const at = t.lastIndexOf('}'), add = t.includes('gl_Position') ? `gl_Position.x += ${n()};` : t.includes('gl_FragColor') ? `gl_FragColor.r += ${n()};` : ''; src(s, t.slice(0, at) + add + t.slice(at)) }
  const slow = (window.slow = [])
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'getProgramParameter', 'getActiveUniform', 'getUniformLocation', 'getActiveAttrib', 'linkProgram', 'compileShader', 'texImage2D', 'texSubImage2D', 'bufferData', 'readPixels', 'generateMipmap', 'getProgramInfoLog', 'useProgram', 'clientWaitSync', 'getSyncParameter', 'finish']) {
    const f = g[k].bind(g); g[k] = (...a) => { const t = performance.now(), r = f(...a), d = performance.now() - t; if (d > 25) slow.push([k === 'getProgramParameter' ? a[0] : k, Math.round(t), Math.round(d), new Error().stack.split('\n').slice(2, 14).map((l) => l.trim().split(' ')[1]).filter((l) => !/^http/.test(l)).join(' < ')]); return r }
  }
}
