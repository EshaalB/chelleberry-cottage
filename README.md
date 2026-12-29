# Chelleberry Cottage

![The garden, the house with its porch, the living room, the bed, the kitchen and the bathroom](docs/look/rooms.jpg)

A small, private house you walk around in first person: a garden with a wooden porch, a hall, one big room to live and sleep
in, a kitchen, a bathroom and a garden. It runs in a web browser, works offline, and keeps everything on the device.

New to 3D? Read [docs/TECHNICAL_GUIDE.md](docs/TECHNICAL_GUIDE.md). It explains how all of this works.

The name and the note in the hall drawer are in [`src/content/personal.js`](src/content/personal.js).

**Play it:** https://eshaalb.github.io/chelleberry-cottage/

## Running it

```bash
npm install
npm run dev
```

To build and try the finished version:

```bash
npm run build
npm run preview
```

## Sharing it

**For a quick look,** a Cloudflare quick tunnel gives your computer a temporary public address. Run
`npm run preview` in one window and this in another, then share the `trycloudflare.com` address it prints:

```bash
cloudflared tunnel --url http://localhost:4173
```

Anyone with the address can open it, it works only while both windows are running, and it changes each time.

**For a link that lasts,** put `dist/` on any static host with https. Diaries belong to the exact web address
they were written at, so choose the final address before it is used. To move, save a backup in Settings and
restore it at the new address.

The title is there at once and the house is built behind it. On first launch, pick a level from the Graphics list or leave it on Automatic. While it loads you can restart on Low. Change quality later under Settings → Graphics.

Full backups merge diaries by ID and modification time and keep unrelated diaries. They replace included house, garden, goal, focus task and preference records. Older version-one backups still import. The device key and temporary writing on the window or in the worry bowl stay out of the file.

## Getting around

W A S D to walk, mouse to look, E to use or pick up what the dot is on, F, R and T for the other things you can do with it (they are written beside it), B to call the pets, Q to throw what you hold (hold it for a harder throw), R to turn it (hold R and move the mouse), T to tip it over, Shift to run,
Space to jump, C to crouch, V for the wind to show the way to your first goal, G for goals, P for a photo, `[` and `]`
for a slower or faster mouse, Escape for the menu. Every key except those three can be changed in Settings. On a phone, use the stick
and drag to look.

**Cooking**: look at the worktop by the kettle, press E, and choose a recipe. A card shows the next step and V points the way to it.

| Room | Some of what is there |
|---|---|
| Porch | A swing you can push off on, the bird cage, the washing machine, the only door in |
| Everywhere | A kitten, a rabbit or a puppy, one at a time or together: pick up, stroke, feed, name, play with a ribbon, balls or wool, call to bed or to the bowl, dress up, throw things for the puppy. Budgies or a parrot in the garden cage. All can be switched off |
| Hall | Keys, a drawer with a note, a clock |
| Living room | Fire, television with eleven quiet views, knitting in the window, clothes to wear and wash, books, a window to write on, worry bowl, one handheld with six games, a desk with diaries, and a bed to jump on, with a blanket and pillows you can move |
| Kitchen | Drinks and meals to make, four rings, oven, hood, microwave, toaster, water dispenser, dishes to wash |
| Bathroom | Bath, shower, toilet, laundry basket, basin with a plug, a cupboard over the basin |
| Garden | Beds to plant, water and pick one plant at a time, a hose, a pond to sit in, a bench, a washing machine and a line |

## Privacy & security — exactly what it does

- No server, account, analytics, trackers, remote fonts or remote images. The production build
  ships a Content-Security-Policy that blocks every outside origin.
- **There is no PIN.** Anyone who can open Chelleberry Cottage in this browser can read the diaries. On a shared device, use a
  separate login or browser profile.
- Diaries (titles and entries), uploaded photos, goals and focus-task notes are encrypted in IndexedDB with a random
  256-bit AES-GCM key. The browser makes it on the first visit and keeps it so that its bytes can't be read out.
  A house that was set up when there was a PIN asks for it once.
- Not encrypted: the house's layout, desk positions, the chosen atmosphere, settings, the garden, sound levels, and the
  care note ticks for today.
- Also not encrypted: where you left things and what you ate today.
- Worry-bowl text is cleared the moment you fold a note. What you write on the window stays in memory until you wipe
  it or leave the house. Neither is ever saved.
- This is local-device protection. It does not protect against malware, a compromised device, or someone with
  unrestricted access to this browser. If the browser's data is cleared, the diaries are gone, so make backups.
- Backup files are **plain JSON** on purpose, so they restore on a new device. Anyone who has the file can read it.

## Project layout

```
src/app/          App shell, the link between React and the 3D world
src/components/   Start screen, menu, settings, close-ups, diary
src/three/        The house: rooms, doors, walking, weather, light, models
src/services/     Saving, encryption, settings, goals, garden growth, sound, backup
src/content/      personal.js (name and drawer note), guides.js
src/assets/models Optimised models, made by `npm run models`
src/assets/textures Textures, made by `npm run textures`
assets-src/       Licences and the list of originals (the originals are too big to keep here; the game doesn't need them)
docs/             Technical guide, directions, and test and speed reports
```

## Credits

The body is made from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh (CC0). Models are from [Poly Haven](https://polyhaven.com) (CC0). Authors are listed in
[assets-src/polyhaven/LICENCE.md](assets-src/polyhaven/LICENCE.md). Recorded sounds are CC0, from Kenney and Freesound,
listed in [assets-src/sounds/SOURCES.md](assets-src/sounds/SOURCES.md). Built with three.js, postprocessing and N8AO.
The rocks follow ideas from [GLSL Studies](https://github.com/gokayfem/glsl-studies) by Gökay Aydoğan (MIT).
