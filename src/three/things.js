import { OUT } from './plan'
// Everything in the house that answers to you, in one list.
//   room, stand   where it is, and where your feet go (the room's own coordinates)
//   box           [low corner, high corner], or `at` for a named object in the world
//   part          a moving part; `say` is [when at rest, when moved]
//   run           something with several steps, carried out by the engine
//   scene         an activity with its own screen
// Loose things that can be picked up are not here: they are tagged where they stand (placed.js) and kept by hands.js.
//   when(w)       only there some of the time
//   go            worth a line in the "Go to" menu
import { ROOMS, DOORS, COLD, TOWEL_HOOK, HOB, HOTPOT, LOFT } from './plan'

const it = (room, id, stand, rest) => ({ id, room, stand, ...rest })
export const THINGS = [
  // the hall
  it('hall', 'hall-light', [0.6, 4.7], { part: 'hall-light', say: ['Turn on the light', 'Turn off the light'], box: [[0.26, 1.1, 5.35], [0.42, 1.3, 5.4]] }),
  it('hall', 'cleaning', [1.25, 1.15], { part: 'cleaning', say: ['Open the cleaning cupboard', 'Close the cleaning cupboard'], box: [[0.81, 0.08, 0.4], [1.69, 1.98, 0.45]], go: 1 }),
  it('hall', 'clock', [0.75, 1.42], { run: 'clock', label: 'Clock', at: 'clock3' }),

  // the living room
  it('living', 'sofa', [5.6, 2.75], { scene: 'sofa', label: 'Sit by the fire', box: [[4.55, 0.2, 2.62], [5.35, 0.85, 4.38]], go: 1 }),
  it('living', 'fire', [1.7, 1.2], { part: 'fire', say: ['Light the fire', 'Let the fire die down'], box: [[1.36, 0.1, 0.2], [2.04, 0.7, 0.35]] }),
  it('living', 'log', [0.9, 1.1], { run: 'log', label: 'Put a log on', box: [[0.57, 0, 0.15], [0.97, 0.45, 0.55]], when: (w) => w.isOn('fire') }),
  it('living', 'window', [3.75, 1.2], { scene: 'window', label: 'Write on the window', box: [[3.0, 0.96, 0.05], [4.5, 2.26, 0.05]], go: 1 }),
  it('living', 'curtains', [4.0, 1.7], { part: 'curtains', say: ['Close the curtains', 'Open the curtains'], box: [[3.0, 1.6, 0.05], [4.5, 2.4, 0.05]], go: 1 }),
  it('living', 'curtains-desk', [6.1, 4.3], { part: 'curtains-desk', say: ['Close the curtains', 'Open the curtains'], box: [[7.0, 1.25, 3.55], [7.2, 1.98, 5.05]], go: 1 }),
  it('living', 'pen-gate', [5.2, 2.0], { part: 'pen-gate', say: ['Shut the gate', 'Open the gate'], box: [[5.51, 0.05, 1.68], [5.59, 0.45, 2.32]] }),
  it('living', 'windowseat', [3.75, 0.9], { scene: 'windowseat', label: 'Sit and look out', box: [[2.98, 0.38, 0.08], [4.52, 0.56, 0.54]] }),
  it('living', 'knit', [4.75, 1.3], { scene: 'knit', label: 'Knit', box: [[4.56, 0.02, OUT + 0.14], [4.9, 0.42, OUT + 0.48]], go: 1 }),
  it('living', 'books', [5.35, 4.6], { scene: 'books', label: 'Books', box: [[4.85, 0.1, 5.08], [5.85, 1.95, 5.12]], go: 1 }),
  it('living', 'stand-light', [0.05, 1.0], { part: 'stand-light', say: ['Turn on the lamp', 'Turn off the lamp'], at: 'standLamp' }),
  it('living', 'string-light', [5.9, 2.35], { part: 'string-light', tone: true, say: ['Turn on the string of lights', 'Turn off the string of lights'], box: [[5.32, 1.9, 2.96], [7.15, 2.12, 3.04]] }),
  it('living', 'handheld', [6.5, 4.15], { scene: 'handheld', label: 'Play the handheld', at: 'handheld', go: 1 }),
  it('living', 'tv', [1.7, 1.45], { part: 'tv', say: ['Turn on the television', 'Turn off the television'], box: [[0.98, 1.0, 0.3], [2.42, 1.8, 0.36]], go: 1 }),
  it('living', 'tv-next', [6.15, 2.8], { run: 'tv', label: 'Next view on the television', at: 'remote', when: (w) => w.isOn('tv') }),
  ...[['side-left', [[1.575, 0.17, 4.94], [2.07, 0.62, 4.98]], 1.77, 'cupboard'], ['side-right', [[0.57, 0.17, 4.94], [1.065, 0.62, 4.98]], 0.87, 'cupboard'], ['side-drawer', [[1.07, 0.42, 4.93], [1.57, 0.62, 4.98]], 1.32, 'drawer']].map(([id, box, x, n]) => it('living', id, [x, 4.3], { part: id, say: [`Open the ${n}`, `Close the ${n}`], box })),
  ...[3.25, 3.75, 4.25].map((x, i) => it('living', `nook-${i + 1}`, [x, 1.1], { part: `nook-${i + 1}`, say: ['Open the drawer', 'Close the drawer'], box: [[x - 0.23, 0.08, 0.52], [x + 0.23, 0.39, 0.58]] })),
  it('living', 'bowl', [2.55, 1.25], { scene: 'bowl', label: 'Worry bowl', at: 'bowl', go: 1 }),

  // the bed end of it
  it('living', 'bed', [1.74, 3.25], { climb: 1, label: 'Climb up the ladder', box: [[1.5, 0.25, 2.36], [1.98, 2.4, 2.46]], go: 1 }),
  it('living', 'lie', [1.95, 1.72], { scene: 'bed', label: 'Lie down', box: [[-0.2, LOFT.top + 0.2, 0.1], [1.85, LOFT.top + 0.75, 1.4]], when: (w) => w.aloft && !w.seat }), // the bed, once you are up there
  it('living', 'ladder-down', [1.74, 2.15], { climb: -1, label: 'Climb down', box: [[1.5, LOFT.top - 0.05, 2.36], [1.98, LOFT.top + 0.5, 2.62]], when: (w) => w.aloft && !w.seat }),
  it('living', 'covers', [1.95, 1.72], { part: 'covers', say: ['Throw back the blanket', 'Spread the blanket'], box: [[0.85, 0.3, 0.1], [1.85, 0.7, 1.4]], when: () => false }), // a second key while you point at the bed (world.here)
  it('living', 'alarm', [0.65, 1.95], { scene: 'alarm', label: 'Set the alarm', at: 'alarm', go: 1, when: (w) => w.upstairs }),
  ...[['desk-left', 7.68], ['desk-right', 6.88]].map(([id, x]) => it('living', id, [x, 4.2], { part: id, say: ['Open the drawer', 'Close the drawer'], box: [[x - 0.2, 0.62, 4.6], [x + 0.2, 0.72, 4.73]] })),
  it('living', 'desk', [7.85, 4.25], { scene: 'desk', label: 'Desk', box: [[6.48, 0.6, 4.68], [8.08, 1.0, 5.2]], go: 1 }),
  it('living', 'deskchair', [6.72, 4.3], { scene: 'deskchair', label: 'Sit at the desk', look: 'deskchair', box: [[7.04, 0, 4.32], [7.52, 1.02, 4.8]] }),
  it('living', 'lamp-light', [7.85, 4.25], { part: 'lamp-light', say: ['Turn on the desk lamp', 'Turn off the desk lamp'], at: 'deskLamp' }),
  it('living', 'bedside', [0.75, 1.9], { part: 'bedside', say: ['Open the bedside drawer', 'Close the bedside drawer'], box: [[0.2, 0.45 + LOFT.top, 1.52], [0.26, 0.59 + LOFT.top, 1.92]], when: (w) => w.upstairs }),

  // the bathroom
  it('bath', 'bath-light', [1.64, 3.1], { part: 'bath-light', say: ['Turn on the light', 'Turn off the light'], box: [[1.54, 1.3, 3.8], [1.66, 1.42, 3.84]] }),
  it('bath', 'bath-candle', [0.8, 2.3], { part: 'bath-candle', say: ['Light the scented candle', 'Blow out the candle'], look: 'bath-candle', box: [[0.08, 0.81, 2.3], [0.18, 0.92, 2.4]] }),
  it('bath', 'fan', [2.4, 1.5], { part: 'fan', say: ['Turn on the fan', 'Turn off the fan'], box: [[2.32, 2.34, 0], [2.52, 2.54, 0.04]] }),
  it('bath', 'bath-tap', [0.9, 1.3], { part: 'bath-tap', mixer: 'bath-heat', say: ['Run a bath', 'Turn off the bath'], box: [[0.48, 0.84, 0.44], [0.64, 1.0, 0.68]], go: 1 }),
  it('bath', 'paper', [5.45, 1.75], { run: 'paper', look: 'paper', label: 'Use the paper', box: [[6.24, 0.64, 1.54], [6.4, 0.8, 1.72]], when: (w) => !w.hands.full }),
  it('bath', 'tub', [1.3, 1.3], { scene: 'tub', label: 'Get in the bath', box: [[0.7, 0.15, 0.2], [2.3, 0.62, 0.95]], when: (w) => w.bathful > 0.6 }),
  it('bath', 'tub-low', [1.3, 1.3], { run: 'more', label: 'Run some more water', box: [[0.7, 0.15, 0.2], [2.3, 0.62, 0.95]], when: (w) => w.bathful <= 0.6 && !w.hands.full }),
  it('bath', 'bath-plug', [0.95, 1.3], { part: 'bath-plug', say: ['Put the plug in', 'Pull the plug'], at: 'bath-plug', go: 1 }),
  it('bath', 'shower-door', [5.45, 1.45], { part: 'shower-door', say: ['Open the shower door', 'Close the shower door'], at: 'shower-door' }),
  it('bath', 'shower', [5.4, 1.4], { part: 'shower', mixer: 'shower-heat', say: ['Turn on the shower', 'Turn off the shower'], box: [[6.23, 1.0, 0.39], [6.38, 1.2, 0.55]], go: 1 }),
  it('bath', 'basin-tap', [0.76, 1.92], { part: 'basin-tap', mixer: 'basin-heat', say: ['Turn on the tap', 'Turn off the tap'], box: [[0.02, 0.96, 1.86], [0.15, 1.1, 1.98]], go: 1 }),
  it('bath', 'basin-plug', [0.78, 1.92], { part: 'basin-plug', say: ['Put the plug in', 'Pull the plug'], at: 'basin-plug' }),
  it('bath', 'wash', [0.78, 1.92], { run: 'wash', label: 'Wash your hands', box: [[0.07, 0.82, 1.74], [0.4, 0.95, 2.1]], go: 1 }),
  it('bath', 'face', [0.8, 1.92], { run: 'face', label: 'Wash your face', when: () => false }), // only offered beside washing your hands
  it('bath', 'pump', [0.78, 2.0], { run: 'wash', look: 'soap', label: 'Wash your hands', go: 1, box: [[0.05, 0.8, 2.12], [0.22, 0.98, 2.24]] }),
  it('bath', 'brush', [0.76, 1.8], { run: 'brush', label: 'Brush your teeth', go: 1, box: [[0.076, 0.86, 1.55], [0.154, 0.985, 1.63]] }),
  it('bath', 'sink-left', [1.0, 2.2], { part: 'sink-left', say: ['Open the cupboard under the basin', 'Close the cupboard'], at: 'sink-left' }),
  it('bath', 'sink-right', [1.0, 1.9], { part: 'sink-right', say: ['Open the cupboard under the basin', 'Close the cupboard'], at: 'sink-right' }),
  it('bath', 'dry', [3.97, 3.04], { run: 'dry', label: 'Dry your face and hands', when: (w) => w.laundry.rail, box: [[3.77, 0.9, 3.71], [4.17, 1.37, 3.81]], go: 1 }),
  it('bath', 'dry-hands', [4.31, 3.04], { run: 'dryhands', label: 'Dry your hands', go: 1, box: [[4.2, 1.0, 3.71], [4.42, 1.37, 3.81]] }),
  it('bath', 'cabinet', [0.8, 1.9], { part: 'cabinet', say: ['Open the cabinet', 'Close the cabinet'], box: [[0.18, 1.29, 1.48], [0.24, 1.95, 2.36]] }),
  it('bath', 'toilet', [5.45, 2.1], { scene: 'toilet', label: 'Use the toilet', look: 'lid', box: [[5.75, 0.1, 1.88], [6.32, 0.76, 2.32]] }),
  it('bath', 'flush', [5.45, 2.1], { run: 'flush', look: 'flush', label: 'Flush', box: [[6.22, 0.76, 2.0], [6.38, 0.86, 2.2]] }),
  it('bath', 'shattaf', [5.45, 2.24], { part: 'shattaf', say: ['Pick up the hand shower', 'Hang up the hand shower'], box: [[6.28, 0.64, 2.34], [6.4, 0.92, 2.52]] }),
  it('bath', 'wardrobe', [3.32, 1.05], { part: 'wardrobe', say: ['Open the wardrobe', 'Close the wardrobe'], box: [[2.84, 0.4, 0.54], [3.8, 2.18, 0.6]], go: 1 }),
  ...[['robe-socks', 'sock drawer', 4.12, [3.81, 0.71], [4.42, 1.0]], ['robe-under', 'drawer of underclothes', 4.12, [3.81, 0.39], [4.42, 0.68]], ['robe-drawer', 'bottom drawer', 3.7, [2.86, 0.1], [4.42, 0.36]]].map(([id, n, x, a, b]) => it('bath', id, [x, 1.25], { part: id, say: [`Open the ${n}`, `Close the ${n}`], box: [[...a, 0.54], [...b, 0.6]] })),
  it('bath', 'duck', [1.3, 1.3], { run: 'duck', label: 'Rubber duck', at: 'duck' }),
  it('bath', 'towel-hook', [4.55, 3.04], { label: 'Hang the towel', act: 'hang-towel',
    box: [[TOWEL_HOOK[0] - 0.1, 1.2, 3.72], [TOWEL_HOOK[0] + 0.1, 1.42, 3.81]],
    when: (w) => w.hands.canHangTowel() }),

  // the kitchen
  it('kitchen', 'kitchen-light', [4.98, 2.9], { part: 'kitchen-light', say: ['Turn on the light', 'Turn off the light'], box: [[5.57, 1.1, 2.98], [5.6, 1.22, 3.1]] }),
  it('kitchen', 'cook', [3.44, 1.0], { scene: 'kitchen', look: 'book', label: 'Open the recipe book', name: 'Make something', box: [[3.32, 0.89, 0.08], [3.68, 1.13, 0.27]], go: 1 }),
  it('kitchen', 'boil', [3.74, 0.98], { run: 'boil', look: 'kettle-switch', label: 'Switch the kettle on', box: [[3.79, 0.89, 0.38], [3.89, 0.94, 0.43]], when: (w) => w.hands.atHome('kettle') && !w.isOn('kettle-switch') && !w.busyWith('boil') }),
  it('kitchen', 'table', [3.25, 4.6], { scene: 'table', label: 'Sit down', look: 'chair', box: [[3.68, 0, 4.27], [4.12, 0.9, 4.9]], go: 1, name: 'The table' }),
  it('kitchen', 'table2', [3.25, 3.1], { scene: 'table2', label: 'Sit down', look: 'chair2', box: [[3.68, 0, 2.8], [4.12, 0.9, 3.43]] }),
  it('kitchen', 'kitchen-tap', [2.69, 0.98], { part: 'kitchen-tap', say: ['Turn on the tap', 'Turn off the tap'], box: [[2.6, 0.9, 0.02], [2.78, 1.24, 0.34]], wide: [[2.63, 0.96, 0.02], [2.75, 1.24, 0.24]] }),
  it('kitchen', 'blind', [2.69, 0.98], { part: 'blind', say: ['Lower the blind', 'Raise the blind'], box: [[2.12, 1.7, 0.03], [3.26, 2.2, 0.07]] }),
  it('kitchen', 'fridge', [1.5, 2.45], { part: 'fridge', say: ['Open the fridge', 'Close the fridge'], box: [[0.62, 0.08, 2.1], [0.67, 1.78, 2.69]], go: 1 }),
  it('kitchen', 'freezer', [1.45, 2.85], { part: 'freezer', say: ['Open the freezer', 'Close the freezer'], box: [[0.62, 0.08, 2.71], [0.67, 1.78, 3.13]] }),
  ...[[1, 'top', 0.315], [2, 'bottom', 0.105]].map(([i, n, y]) => it('kitchen', `crisper-${i}`, [1.5, 2.45], { part: `crisper-${i}`, say: [`Open the ${n} vegetable drawer`, `Close the ${n} vegetable drawer`], box: [[0.5, y, 2.17], [0.56, y + 0.19, 2.68]], when: (w) => w.isOn('fridge') })),
  ...HOB.map(([n, x, z], i) => it('kitchen', `hob-${i}`, [1.0, 1.4], { part: `hob-${i}`, hob: i, say: [`Light the ${n} ring`, `Turn off the ${n} ring`], box: [[z - 0.1, 0.9, -x - 0.1], [z + 0.1, 0.94, -x + 0.1]], when: (w) => { const o = w.hands.onRing(i); return !o || (w.hands.full && !w.hands.mixes(o)) } })),
  it('kitchen', 'oven-heat', [1.1, 1.2], { part: 'oven-heat', say: ['Turn the oven on', 'Turn the oven off'], box: [[0.59, 0.8, 1.13], [0.63, 0.85, 1.19]] }),
  it('kitchen', 'hood', [1.0, 1.35], { part: 'hood', say: ['Turn on the hood', 'Turn off the hood'], box: [[0.02, 1.6, 1.05], [0.47, 1.68, 1.65]] }),
  it('kitchen', 'cup-left', [1.2, 1.35], { part: 'cup-left', say: ['Open the pan cupboard', 'Close the pan cupboard'], box: [[0.64,0.1,0.56],[1.42,0.85,0.6]] }),
  it('kitchen', 'cup-sink', [2.69, 1.35], { part: 'cup-sink', say: ['Open the cupboard under the sink', 'Close the cupboard under the sink'], box: [[2.19,0.1,0.56],[3.19,0.67,0.6]] }),
  it('kitchen', 'cup-slim', [1.8, 1.35], { part: 'cup-slim', say: ['Open the food cupboard', 'Close the food cupboard'], box: [[1.42,0.1,0.56],[2.19,0.85,0.6]] }),
  it('kitchen', 'cup-corner', [1.35, 0.95], { part: 'cup-corner', say: ['Open the mixing bowl cupboard', 'Close the mixing bowl cupboard'], box: [[0.56,0.1,0.62],[0.6,0.85,1.05]] }),
  it('kitchen', 'cup-bread', [1.35, 1.86], { part: 'cup-bread', say: ['Open the tray cupboard', 'Close the tray cupboard'], box: [[0.56,0.1,1.65],[0.6,0.85,2.07]] }),
  it('kitchen', 'dispenser', [0.95, 3.5], { run: 'water', look: 'dispenser', label: 'Pour a glass of water', box: [[0, 0, 3.34], [0.35, 1.36, 3.66]], when: (w) => !w.hands.full, go: 1 }),
  it('kitchen', 'oven', [1.35, 1.35], { part: 'oven', say: ['Open the oven', 'Close the oven'], box: [[0.56, 0.12, 1.08], [0.62, 0.72, 1.62]], when: (w) => !w.hands.bakeable }),
  it('kitchen', 'toaster', [1.62, 1.0], { run: 'toast', label: 'Make some toast', box: [[1.48, 0.9, 0.16], [1.78, 1.1, 0.34]], when: (w) => !w.busyWith('toast') && !w.hands.full }),
  it('kitchen', 'microwave', [1.08, 1.0], { part: 'microwave', say: ['Open the microwave', 'Close the microwave'], box: [[0.84, 0.9, 0.04], [1.32, 1.16, 0.4]], when: (w) => !w.hands.full && !w.hands.busy }),
  it('kitchen', 'cupboard', [3.64, 0.98], { part: 'cupboard', say: ['Open the dish cupboard', 'Close the dish cupboard'], box: [[3.35, 1.54, 0.3], [3.99, 2.24, 0.34]] }),
  it('kitchen', 'cutlery', [3.59, 1.3], { part: 'cutlery', say: ['Open the cutlery drawer', 'Close the cutlery drawer'], box: [[3.2, 0.68, 0.56], [3.98, 0.85, 0.6]] }),
  it('kitchen', 'cupboard-low', [3.59, 1.35], { part: 'cupboard-low', say: ['Open the serving cupboard', 'Close the serving cupboard'], box: [[3.2, 0.1, 0.56], [3.98, 0.66, 0.6]] }),
  it('kitchen', 'pantry', [0.95, 4.2], { part: 'pantry', say: ['Open the pantry', 'Close the pantry'], box: [[0.52, 0.08, 4.96], [1.38, 0.84, 5.0]] }),
  it('kitchen', 'spices', [1.05, 0.95], { part: 'spices', say: ['Open the spice cabinet', 'Close the spice cabinet'], box: [[0.25, 1.52, 0.2], [0.3, 2.2, 0.94]] }),
  it('kitchen', 'hotpot', [0.9, 4.35], { part: 'hotpot', say: ['Lift the lid of the hot pot', 'Put the lid on the hot pot'], box: [[HOTPOT[0] - 0.14, 0.9, HOTPOT[2] - 0.14], [HOTPOT[0] + 0.14, 1.08, HOTPOT[2] + 0.14]] }),


  // the garden
  it('garden', 'swing', [0.6, 1.8], { scene: 'swing', label: 'Sit on the swing', box: [[-0.12, 0.36, 0.86], [1.32, 1.0, 1.38]], go: 1 }),
  it('garden', 'garden-light', [-1.6, 1.0], { part: 'garden-light', tone: true, say: ['Turn on the string lights', 'Turn off the string lights'], box: [[-1.72, 1.2, 0.0], [-1.6, 1.34, 0.05]] }),
  it('garden', 'sow', [-0.45, 3.0], { label: 'Choose seeds to plant', box: [[-1.17, 0.4, 3.43], [-0.73, 0.76, 3.77]] }),
  it('garden', 'bench', [10.7, 6.4], { scene: 'bench', label: 'Sit on the bench', box: [[10.05, 0.1, 6.7], [11.35, 0.95, 7.3]], go: 1 }),
  it('garden', 'mat', [11.2, 9.25], { scene: 'mat', label: 'Sit on the mat', box: [[10.12, 0, 8.6], [10.78, 0.08, 10.3]], go: 1 }),
  it('garden', 'pond', [8.1, 2.2], { scene: 'pond', label: 'Sit down in the pond', when: (w) => !w.iced, box: [[8.6, -0.3, 1.7], [12.8, 0.05, 5.3]], go: 1 }),
  it('garden', 'charpai', [-0.95, 13.6], { scene: 'charpai', label: 'Lie down on the charpai', box: [[-3.15, 0.3, 13.13], [-1.25, 0.68, 14.07]], go: 1 }),
  it('garden', 'pullup', [11.05, 9.55], { run: 'pullup', label: 'Do some pull-ups', box: [[10.4, 1.98, 10.27], [11.7, 2.14, 10.43]], go: 1 }),
  it('garden', 'skip', [11.78, 9.45], { run: 'skip', label: 'Skip, and time yourself', box: [[11.64, 0.86, 10.17], [11.9, 1.48, 10.31]], go: 1 }),
  it('garden', 'curl', [12.62, 9.95], { run: 'curl', label: 'Lift the dumbbells', box: [[12.28, 0.3, 10.51], [12.96, 0.64, 10.83]], go: 1 }),
  ...['seed', 'tomato', 'carrot', 'first new', 'second new', 'third new'].map((n, i) => it('garden', `water-${i}`, [i < 3 ? -0.6 : -3.1, 4.2 + (i % 3) * 1.9], { run: `water${i}`, bed: i, label: `Water the ${n} bed`, box: [[i < 3 ? -2.75 : -5.15, 0.1, 3.8 + (i % 3) * 1.9], [i < 3 ? -1.05 : -3.45, 0.5, 4.6 + (i % 3) * 1.9]], when: (w) => w.carry && !w.busyWith('water') })),
]
/** Where "Go to" takes you in each room, and which way you end up facing. */
export const PLACES = { hall: [[1.02, 2.8], [1.02, 1.3, 0]], living: [[0.2, 3.1], [5.2, 1.4, 3.6]], bath: [[1.9, 2.1], [1.4, 0.7, 0.3]], kitchen: [[3.4, 2.4], [2.6, 1.2, 0.2]], garden: [[0.2, 2.0], [-0.6, 1.0, 8]] }
export const DOOR_THINGS = Object.values(DOORS).map((d) => ({ id: `door-${d.id}`, door: d.id }))
const ids = THINGS.map((t) => t.id)
if (import.meta.env?.DEV && new Set(ids).size !== ids.length) throw new Error('Two things share an id')
if (import.meta.env?.DEV) for (const t of THINGS) if (!ROOMS[t.room]) throw new Error(`${t.id} is nowhere`)

// closed fronts: nothing goes in, or comes out, until they are open. No part: never.
export const SHUT = {
  hall: [['cleaning', [0.8, 0.02, 0.02], [1.7, 2, 0.43]]],
  kitchen: [['crisper-1', [0.05, 0.3, 2.14], [0.6, 0.51, 2.7]], ['crisper-2', [0.05, 0.06, 2.14], [0.6, 0.3, 2.7]], [null, [0, 0, 0], [0.64, 0.862, 0.62]], ['cup-left', [0.64, 0.05, 0], [1.42, 0.862, 0.61]], ['cup-slim', [1.42, 0.05, 0], [2.19, 0.862, 0.61]], ['cup-sink', [2.19, 0.05, 0], [3.19, 0.68, 0.61]], ['cup-corner', [0, 0.05, 0.62], [0.61, 0.862, 1.05]], ['cup-bread', [0, 0.05, 1.65], [0.61, 0.862, 2.07]], [null, [0, 0, 3.32], [0.36, 1.5, 3.68]], ['fridge', ...COLD.fridge.box], ['freezer', ...COLD.freezer.box], ['spices', [0, 1.49, 0.18], [0.28, 2.23, 0.96]], ['cupboard', [3.33, 1.51, 0], [4.01, 2.27, 0.37]], ['cupboard-low', [3.18, 0.08, 0], [4.0, 0.67, 0.61]], ['cutlery', [3.18, 0.67, 0], [4.0, 0.862, 0.61]], ['pantry', [0.5, 0.05, 4.95], [1.4, 0.86, 5.4]], ['hotpot', [HOTPOT[0] - 0.13, 0.9, HOTPOT[2] - 0.13], [HOTPOT[0] + 0.13, 1.07, HOTPOT[2] + 0.13]], ['oven', [0, 0.09, 1.04], [0.61, 0.75, 1.66]], [null, [0.8, 0.88, 0], [1.34, 1.15, 0.42]], [null, [3.6, 0, 4.27], [4.2, 0.9, 5.0]], [null, [3.6, 0, 2.7], [4.2, 0.9, 3.43]]],
  living: [['side-left', [1.57, 0.16, 4.96], [2.07, 0.62, 5.4]], ['side-right', [0.57, 0.16, 4.96], [1.07, 0.62, 5.4]], ['side-drawer', [1.07, 0.42, 4.96], [1.57, 0.61, 5.4]], ...[['desk-left', 7.68], ['desk-right', 6.88]].map(([id, x]) => [id, [x - 0.19, 0.63, 4.73], [x + 0.19, 0.718, 5.07]]), ['bedside', [-0.2, 0.44 + LOFT.top, 1.5], [0.26, 0.6 + LOFT.top, 1.94]], ...[1.6, 2.1, 2.6].map((z, i) => [`nook-${i + 1}`, [6.66, 0.06, z - 0.24], [7.2, 0.4, z + 0.24]])],
  bath: [['sink-left', [0, 0.2, 1.92], [0.44, 0.78, 2.43]], ['sink-right', [0, 0.2, 1.41], [0.44, 0.78, 1.92]], ['shower-door', [5.46, 0.06, 0], [6.4, 2.1, 0.94]], ['cabinet', [0, 1.28, 1.46], [0.23, 1.96, 2.38]], ['wardrobe', [2.84, 0.38, 0], [3.8, 2.2, 0.58]], ['robe-drawer', [2.84, 0.08, 0], [4.44, 0.38, 0.6]], ['robe-under', [3.8, 0.38, 0], [4.44, 0.695, 0.6]], ['robe-socks', [3.8, 0.695, 0], [4.44, 1.012, 0.6]], [null, [5.65, 0, 1.79], [6.4, 0.9, 2.44]]],
}
