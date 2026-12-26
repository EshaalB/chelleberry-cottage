import { createRoot } from 'react-dom/client'
import './styles/app.css'
import App from './app/App'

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
