import { createRoot } from 'react-dom/client'
import './styles/app.css'
import './styles/craft.css'
import App from './app/App'
import { audio } from './services/audio'

if (import.meta.env.DEV) await import('../tools/errors.js')
if (import.meta.env.DEV && /[?&]cold/.test(location.search)) window.cold = (await import(/* @vite-ignore */ '/tools/cold.js')).cold
createRoot(document.getElementById('root')).render(
  <App />,
)

// Offline support: the service worker caches the whole app after the first visit.
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'tauri.localhost') { // the desktop app has its files on the disk already
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Offline mode unavailable', err))
    })
  } else {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()))
  }
}

// Every button answers a press. Ones that make their own sound are left alone.
document.addEventListener('click', (e) => { if (e.target.closest?.('button') && performance.now() - (audio.heard ?? 0) > 80) audio.play('switch', { gain: 0.4 }) })
