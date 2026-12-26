import { useState } from 'react'
import { useApp } from '../app/AppProvider'
import { Closeup } from './Shell'

/** Only for a house that was set up when there was still a PIN. Asked once, then never again. */
export function OldPin() {
  const { openOld, forgetOld, toast, reportError } = useApp()
  const [v, set] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [lost, setLost] = useState(false)
  const go = async (e) => {
    e.preventDefault(); if (v.length < 4) return
    setBusy(true)
    try {
      const r = await openOld(v)
      if (r.ok) return toast('Your diaries are open. You won’t be asked again.')
      set('')
      setMsg(r.wait ? `Too many tries. Wait ${Math.ceil(r.wait / 1000)} seconds.` : 'That wasn’t it')
    } catch (err) { reportError(err, 'That didn’t work. Try again.') }
    setBusy(false)
  }
  return (
    <form className="stack" onSubmit={go}>
      <label className="field"><span>Your diaries were locked with a PIN. Type it once and it’s gone for good.</span><input type="password" inputMode="numeric" autoComplete="off" value={v} onChange={(e) => set(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
      {msg && <p className="note" role="alert">{msg}</p>}
      <div className="row"><button className="btn primary" disabled={busy || v.length < 4}>Open them</button><button type="button" className="link" onClick={() => setLost(true)}>I’ve forgotten it</button></div>
      {lost && <><p>Without it, nobody can read those diaries and photos, not even you. You can delete them and start new ones. The house stays as it is.</p><button type="button" className="btn danger" onClick={() => forgetOld().catch(reportError)}>Delete them</button></>}
    </form>
  )
}

/** Stands in for the desk until the diaries can be opened. */
export function DeskShut({ onClose }) {
  const { vault } = useApp()
  return <Closeup shot="desk" dim={0.75} label="Desk" onClose={onClose} side={<><h2>Diaries</h2>{vault === 'old' ? <OldPin /> : <p>This browser won’t let Chelleberry Cottage save anything, so there’s nowhere to keep a diary. Private windows often do this, and so do pages that aren’t opened over https.</p>}</>} />
}
