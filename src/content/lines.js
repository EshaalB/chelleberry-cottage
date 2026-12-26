// The few things the house says. One at a time, when you come into a room, and never in a hurry.
export const LINES = {
  hall: ['Come in. You don’t have to deal with the world right now.', 'It’s raining outside. You’re home.', 'Leave your keys wherever you like.'],
  living: ['It’s okay to just be here.', 'The fire looks after itself for a while.', 'You don’t have to make this moment productive.', 'You can leave everything for tomorrow.', 'Nothing needs your attention for a little while.'],
  bath: ['A little time to yourself.', 'Let the warm water do its thing.'],
  kitchen: ['Something warm sounds nice.', 'Take your time. The kettle isn’t going anywhere.'],
  garden: ['The little things are growing.', 'Stay a little longer. The air feels nice.'],
}
const WET = /raining/
/** What the house has noticed since you were last in this room, if anything; otherwise one of its lines. */
export function lineFor(room, { sky, turn, served, drink, ready, coming, wet, away }) {
  if (room === 'hall' && away > 6) return 'Everything is where you left it.'
  if (room === 'garden' && ready) return `The ${ready} you planted ${ready === 'lettuce' ? 'is' : 'are'} ready to pick.`
  if (room === 'garden' && coming && turn % 2) return `The ${coming} ${coming === 'lettuce' ? 'is' : 'are'} on the way.`
  if (room === 'garden' && sky === 'clear' && wet > 0.5) return 'Everything is still dripping.'
  if (room === 'garden' && sky === 'snow') return 'Everything is quiet under the snow.'
  if (served && room === (served.at === 'table' ? 'kitchen' : 'living') && served.left < 1) return `${drink} is still on the ${served.at === 'table' ? 'table' : 'desk'}, where you left it.`
  const l = (LINES[room] ?? []).filter((x) => sky === 'rain' || !WET.test(x))
  return l[turn % l.length]
}
