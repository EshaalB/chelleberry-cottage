// What each dish looks like, for its card in the recipe book. Drawn here as shapes, so nothing is downloaded.

/* [vessel, what fills it, ...[what is in it, colour]] */
const LOOK = {
  tea: ['mug', '#d9a94a', ['flower', '#fbf3da']],
  matcha: ['mug', '#93ad55', ['swirl', '#c8d99a']],
  lemon: ['glass', '#e9eeb8', ['slice', '#f0d24e'], ['leaf', '#6f9450']],
  cocoa: ['mug', '#6f432b', ['swirl', '#c69a78']],
  chai: ['mug', '#b98256', ['swirl', '#e2bd92']],
  lassi: ['glass', '#f3bd58', ['swirl', '#fbe3a8']],
  dateshake: ['glass', '#c29a72', ['swirl', '#e6cdae']],
  berryshake: ['glass', '#b0587a', ['dot', '#5e2442']],
  'soup:close': ['bowl', '#d98c46', ['chunk', '#e8702c'], ['leaf', '#6f9450']],
  ramen: ['bowl', '#d9a85a', ['noodle', '#f6dfa0'], ['egg', '#f2b13c']],
  tomato: ['bowl', '#c4503a', ['swirl', '#f3d5c0'], ['leaf', '#6f9450']],
  corn: ['bowl', '#e8c96a', ['dot', '#f6b92e'], ['chunk', '#f3e4c4']],
  soup: ['bowl', '#d97f3c', ['chunk', '#ee9a48'], ['leaf', '#6f9450']],
  qeema: ['bowl', '#7d4a30', ['chunk', '#e0b35c'], ['dot', '#9a5e3a']],
  karahi: ['bowl', '#b8482c', ['chunk', '#dc9a58'], ['leaf', '#5f8a42']],
  daal: ['bowl', '#d9a93c', ['swirl', '#a8641e'], ['leaf', '#5f8a42']],
  biryani: ['bowl', '#efd38a', ['grain', '#fbf0c8'], ['chunk', '#b86a34']],
  rice: ['bowl', '#f1e6c4', ['grain', '#fffaea'], ['dot', '#cf9c52']],
  fry: ['plate', null, ['chunk', '#d9603c'], ['leaf', '#6f9450'], ['slice', '#e8c9d8']],
  salad: ['bowl', '#8fae5c', ['leaf', '#aecb6e'], ['slice', '#d2503c']],
  yogurt: ['bowl', '#f6f0e2', ['dot', '#5d4f8c'], ['dot', '#b83c56']],
  eggs: ['plate', null, ['egg', '#f4b02c']],
}
const AT = [[44, 40], [74, 39], [59, 46], [52, 34], [69, 49], [42, 47], [80, 45]]

function bit(kind, fill, [x, y], i) {
  const key = `${kind}${fill}${i}`, turn = `rotate(${i * 53} ${x} ${y})`
  if (kind === 'dot') return <circle key={key} cx={x} cy={y} r="3.4" fill={fill} />
  if (kind === 'chunk') return <rect key={key} x={x - 5.5} y={y - 4} width="11" height="8" rx="3" fill={fill} transform={turn} />
  if (kind === 'leaf') return <path key={key} d={`M${x - 7} ${y}q7 -8 14 0q-7 8 -14 0`} fill={fill} transform={turn} />
  if (kind === 'grain') return <g key={key} fill={fill}>{[-6, 0, 6].map((d) => <ellipse key={d} cx={x + d} cy={y + (d ? 2 : -2)} rx="3.6" ry="1.4" />)}</g>
  if (kind === 'slice') return <g key={key}><ellipse cx={x} cy={y} rx="9" ry="6" fill={fill} /><ellipse cx={x} cy={y} rx="5" ry="3" fill="#fff" opacity=".45" /></g>
  if (kind === 'egg') return <g key={key}><ellipse cx={x} cy={y} rx="13" ry="8.5" fill="#fdf8ec" /><circle cx={x + 1} cy={y - 1} r="4.6" fill={fill} /></g>
  if (kind === 'flower') return <g key={key}><circle cx={x} cy={y} r="4.5" fill={fill} /><circle cx={x} cy={y} r="1.8" fill="#e7b93c" /></g>
  const line = kind === 'noodle' ? `M${x - 12} ${y}q4 -6 8 0t8 0t8 0` : `M${x - 8} ${y}q8 -6 14 -1q-4 5 -9 2`
  return <path key={key} d={line} fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" />
}

export function DishArt({ id }) {
  const [vessel, fill, ...bits] = LOOK[id], cup = vessel === 'mug' || vessel === 'glass'
  // a slice, leaf, dot or chunk repeats round the dish; one big thing does not
  const inside = bits.flatMap(([kind, colour], b) => {
    const n = cup ? (kind === 'dot' ? 3 : 1) : kind === 'egg' ? (vessel === 'plate' ? 2 : 1) : kind === 'swirl' ? 1 : 3
    return Array.from({ length: n }, (_, i) => bit(kind, colour, cup ? [60 + (i - (n - 1) / 2) * 10 + b * 6, 27 + b * 2] : n === 1 ? [60, 42] : AT[(i + b * 3) % AT.length], i + b * 3))
  })
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <ellipse cx="60" cy="78" rx="42" ry="6" fill="#000" opacity=".18" />
      {vessel === 'mug' && <><path d="M82 38q18 0 14 14t-16 14" fill="none" stroke="#d6c4a2" strokeWidth="6" /><path d="M34 27h52l-4 43q-2 9 -22 9t-22 -9z" fill="#fbf7ec" stroke="#d6c4a2" strokeWidth="1.5" /><ellipse cx="60" cy="27" rx="26" ry="8" fill={fill} stroke="#fbf6ea" strokeWidth="3" /></>}
      {vessel === 'glass' && <><path d="M36 22h48l-6 56q-18 6 -36 0z" fill="#dbe8ea" opacity=".35" /><path d="M38.5 30h43l-5 46q-16 5 -33 0z" fill={fill} /><ellipse cx="60" cy="29" rx="21.5" ry="6.5" fill={fill} /><ellipse cx="60" cy="22" rx="24" ry="7" fill="none" stroke="#eaf3f3" strokeWidth="2" /></>}
      {vessel === 'bowl' && <><path d="M18 42q4 36 42 36t42 -36z" fill="#b9664a" /><ellipse cx="60" cy="42" rx="42" ry="18" fill="#f3ecdc" /><ellipse cx="60" cy="42" rx="36" ry="14" fill={fill} /></>}
      {vessel === 'plate' && <><ellipse cx="60" cy="52" rx="50" ry="26" fill="#d6c4a2" /><ellipse cx="60" cy="49" rx="50" ry="25" fill="#f7f1e3" /><ellipse cx="60" cy="49" rx="36" ry="17" fill="#ece3cd" /></>}
      <g transform={vessel === 'plate' ? 'translate(0 7)' : undefined}>{inside}</g>
      {(vessel === 'mug' || (vessel === 'bowl' && !['salad', 'yogurt'].includes(id))) && <path d="M50 17q-5 -5 0 -9t0 -8M68 18q-5 -5 0 -9t0 -8" fill="none" stroke="#f3ecdc" strokeWidth="2" strokeLinecap="round" opacity=".5" />}
    </svg>
  )
}
