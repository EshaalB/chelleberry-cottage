/** Colours, as round pots of paint. own: any other colour will do as well. first: [value, colour] it came with */
export const Dots = ({ label, value, of, onChange, own = true, hide = false, first = null }) => {
  const all = Array.isArray(of) ? of : Object.entries(of).map(([n, c]) => [c, n, c]), list = first && !all.some(([v]) => v === first[0]) ? [[first[0], 'Original', first[1]], ...all] : all, now = String(value).toLowerCase(), name = list.find(([v]) => String(v).toLowerCase() === now)?.[1]
  return <fieldset>{!hide && <legend>{label}<em>{name ?? 'Your own'}</em></legend>}<div className="dots" role="group" aria-label={label}>
    {list.map(([v, n, c]) => <button key={n} type="button" style={{ background: c }} aria-label={n} title={n} aria-pressed={String(v).toLowerCase() === now} onClick={() => onChange(v)} />)}
    {own && <label className="own" title="Any colour"><input type="color" value={value} aria-label={`${label}, any colour`} onChange={(e) => onChange(e.target.value)} /></label>}</div></fieldset>
}
