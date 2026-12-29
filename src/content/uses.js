// What the small things about the house are for, once one is in your hand. how: what your hands do (hands.js, #lather). lines: what there is to read, one at a time.
const book = (label, ...lines) => ({ use: label, how: 'read', lines })
export const USES = {
  'book-1': book('Read a page', 'Stone walls hold the day’s heat well into the night. Sit against one.', 'A drystone wall has no mortar at all. It stands because each stone rests on two others.', 'Most of a wall is hidden. The small stones packed inside keep it up.'),
  'book-2': book('Read a page', 'Tea came to the harbour first, and to the hills a hundred years later.', 'Boil the water, wait a minute, then pour. Green tea scorches.', 'The first cup of the pot is always the lightest.'),
  'book-3': book('Read a page', 'An oak can feed hundreds of kinds of insect. Hardly anything else comes close.', 'Trees in a wood pass sugar to each other through the fungi on their roots.', 'Count the rings and you count the years. Wide ones were wet summers.'),
  'book-4': book('Read a page', 'A robin will follow anyone with a spade, waiting for worms.', 'Swifts eat, drink and even sleep on the wing.', 'A barn owl’s ears sit at different heights, so it can place a mouse by sound alone.', 'A wren weighs about as much as a coin, and is one of the loudest birds in the garden.'),
  'book-5': book('Read a page', 'The moon pulls the sea up twice a day, near enough.', 'Spring tides have nothing to do with spring. They come with the full moon and the new one.', 'In the Bay of Fundy the sea rises as high as a five-storey house.'),
  'book-6': book('Read a recipe', 'Onions want twenty minutes, not five.', 'Warm the spices in a dry pan before anything else goes in.', 'Lentil soup: onion, carrot, cumin, lentils, water. Lemon at the end.', 'Rest the dough overnight and it does the work for you.'),
  postcards: book('Look at the next one', 'A harbour with four red boats. On the back: weather fine, wish you were here.', 'A lighthouse in the snow. No writing, only a stamp.', 'Orange trees along a street. On the back: brought you some seeds.', 'A mountain with its head in the cloud. On the back: did not see the top.'),
  jigsaw: { use: 'Shake the box', how: 'shake', say: 'All five hundred pieces, by the sound of it' }, tin: { use: 'Rattle the buttons', how: 'shake' }, keys: { use: 'Jingle them', how: 'shake' },
  wool: { use: 'Squeeze it', how: 'hug' }, pillow: { use: 'Hug it', how: 'hug' }, cushion: { use: 'Hug it', how: 'hug' }, blanket: { use: 'Hold it close', how: 'hug' }, sheet: { use: 'Smell the clean linen', how: 'smell' },
  towel: { use: 'Dry your hands with it', how: 'dry' }, pillar: { use: 'Light it', how: 'light' }, handcream: { use: 'Rub some in', how: 'cream' }, specs: { use: 'Look through them', how: 'read', lines: ['Everything a little bigger, and a little softer'] },
  soapbox: { use: 'Smell the soap', how: 'smell' }, 'tea-tin': { use: 'Smell the tea', how: 'smell' }, basil: { use: 'Smell the leaves', how: 'smell' }, posy: { use: 'Smell the flowers', how: 'smell' }, vase: { use: 'Smell the flowers', how: 'smell' },
}

/** What comes out of each bottle. c: its colour. a: how much you see through it, 1 is not at all. w, h: how wide it runs and how high it stands on your palm. drops: it falls a drop at a time. */
export const GEL = {
  shampoo: { c: '#6fc4ab', a: 0.5, w: 1.35, h: 0.5 }, conditioner: { c: '#f7f1e6', a: 1, w: 1.05, h: 1.25, thick: true }, bodywash: { c: '#eda93a', a: 0.6, w: 1.3, h: 0.55 }, facewash: { c: '#bfe4ec', a: 0.38, w: 1.25, h: 0.55 },
  lotion: { c: '#fbf6ec', a: 0.95, w: 1.35, h: 0.62 }, cream: { c: '#fffaf0', a: 1, w: 0.9, h: 1.2, thick: true }, 'oil-1': { c: '#d79a2b', a: 0.55, w: 1.1, h: 0.3, drops: true }, soap: { c: '#8fcaa6', a: 0.55, w: 1.1, h: 0.6 }, bubblebath: { c: '#f08f9c', a: 0.6, w: 1.2, h: 0.5 },
}
