// node tools/qa-names.mjs: every name used in src must exist where it is used. The build does not check this.
import fs from 'node:fs'; import path from 'node:path'; import { parseSync } from 'rolldown/experimental'
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(d, e.name)] : [])
const bad = (...a) => { process.exitCode = 1; console.log(...a) }
const G = new Set('window document location matchMedia localStorage sessionStorage requestAnimationFrame cancelAnimationFrame innerWidth innerHeight devicePixelRatio indexedDB Image IDBKeyRange FileReader HTMLElement HTMLInputElement KeyboardEvent arguments addEventListener removeEventListener createImageBitmap OffscreenCanvas AudioContext screen undefined requestIdleCallback history caches confirm ResizeObserver CSS getComputedStyle Path2D import meta'.split(' '))
for (const f of walk('src')) { const src = fs.readFileSync(f, 'utf8'), { program, errors } = parseSync(f, src); if (errors.length) bad(f, errors[0].message)
  const pat = (p, o) => { if (!p) return; const t = p.type; if (t === 'Identifier') o.add(p.name); else if (t === 'ObjectPattern') p.properties.forEach((q) => pat(q.type === 'RestElement' ? q.argument : q.value, o)); else if (t === 'ArrayPattern') p.elements.forEach((q) => pat(q, o)); else if (t === 'AssignmentPattern') pat(p.left, o); else if (t === 'RestElement') pat(p.argument, o) }
  const isScope = (n) => /Function|^BlockStatement$|^For|^Program$|^CatchClause$|^SwitchStatement$/.test(n.type)
  const go = (n, par, key, sc) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach((q) => go(q, par, key, sc)); if (!n.type) return
    if (isScope(n)) { const own = new Set(); sc = [...sc, own]; if (/Function/.test(n.type)) { (n.params?.items ?? n.params ?? []).forEach((p) => pat(p, own)); if (n.id && /Expr/.test(n.type)) own.add(n.id.name) } if (n.type === 'CatchClause') pat(n.param, own)
      const kids = n.type === 'Program' || n.type === 'BlockStatement' ? n.body : n.type === 'SwitchStatement' ? n.cases.flatMap((c) => c.consequent) : /^For/.test(n.type) ? [n.init ?? n.left] : []
      for (let k of kids) { if (!k) continue; if (/^Import/.test(k.type)) k.specifiers.forEach((q) => own.add(q.local.name)); if (/^Export/.test(k.type)) k = k.declaration ?? k; if (k.type === 'VariableDeclaration') k.declarations.forEach((d) => pat(d.id, own)); if (/^(Function|Class)Declaration/.test(k.type) && k.id) own.add(k.id.name) } }
    if (n.type === 'Identifier' || n.type === 'JSXIdentifier') { const skip = (par.type === 'MemberExpression' && key === 'property' && !par.computed) || (['Property', 'MethodDefinition', 'PropertyDefinition'].includes(par.type) && key === 'key' && !par.computed) || /Label|Break|Continue|^Export|^Import|MetaProp/.test(par.type) || (n.type === 'JSXIdentifier' && (!['name'].includes(key) || par.type === 'JSXAttribute' || /^[a-z]/.test(n.name)))
      if (!skip && !G.has(n.name) && !(n.name in globalThis) && !sc.some((q) => q.has(n.name))) bad(`${f}:${src.slice(0, n.start).split('\n').length} UNDEFINED ${n.name}`); return }
    for (const k in n) if (!['type', 'start', 'end'].includes(k)) go(n[k], n, k, sc) }
  go(program, {}, '', []) }
if (!process.exitCode) console.log('Names passed')
