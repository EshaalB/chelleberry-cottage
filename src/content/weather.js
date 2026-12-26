import { settings } from '../services/storage'
import { clock } from '../services/clock'

// What the time and the weather can be. Out of the box it is the time it really is where you are, and dry.
export const TIMES = [['now', 'Real time'], ['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']]
export const SKIES = [['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']]
/** The light at this hour by this device's clock. ponytail: the same hours all year; real sunsets need to know where you are, and the house never asks. */
export const lightAt = (d = clock.now()) => { const h = d.getHours() + d.getMinutes() / 60; return h >= 6.5 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'sunset' : 'night' }
/** What you will find when you arrive: [time, weather]. */
export const arrive = () => { const t = settings.get('time', 'now'); return [t === 'now' ? lightAt() : t, settings.get('sky', 'clear')] }
