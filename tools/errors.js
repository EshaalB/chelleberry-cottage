// Development only. Sends every crash in the browser to .claude/errors.log (vite.config.js writes it), each one once, so nobody has to copy them by hand.
const seen = new Set()
const send = (what) => { const t = String(what?.stack ?? what?.message ?? what).slice(0, 900); if (seen.has(t)) return; seen.add(t); import.meta.hot?.send('game:error', `${location.search} ${t}`) }
addEventListener('error', (e) => send(e.error ?? e.message))
addEventListener('unhandledrejection', (e) => send(e.reason))
const was = console.error; console.error = (...a) => { send(a.map((x) => x?.stack ?? x).join(' ')); was(...a) }
