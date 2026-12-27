# Chelleberry Cottage: handoff plan (27 Dec 2026)

Give this whole file to the next AI chat. Suggested first message:
"Read HANDOFF.md, then docs/TECHNICAL_GUIDE.md. Do step 0, then the steps in order. Check each one in the browser."

## What this is
An offline, private, first-person 3D cosy home. React 18, Vite 8, Tailwind 4, three@0.180.0.
Repo: https://github.com/EshaalB/chelleberry-cottage. Live: https://eshaalb.github.io/chelleberry-cottage/.
Every push to `main` publishes the live site.

## Where things stand
- Everything up to 27 Dec 2026 is pushed; the live site follows `main`.
- Requests 1 to 6 and 8 below are built and were tried in the browser. Fonts and the title logo are done too.
- The production build and backup regressions passed. Browser checks covered mat breathing, a keyboard ball throw, budgie feather changes, version-one import and a version-ten decoration moving once into the new lounge. Phone widths were simulated. Physical phones and other browser engines remain unverified.
- First launch now offers Automatic, Low and Lightest before building the house. Full backups use version 2 and still read version 1. Run `node tools/qa-backup-audit.mjs` after recovery changes.

## The user's current request
1. Lounge desk window must also be visible from the garden.
2. Pond sitting breaks the body; pond reflections must match the time of day.
3. Yoga mat near the exercise area.
4. Pet customization: a more practical page where you see the pet live while you change it.
5. The ribbon should flick, not move up and down. Add balls pets can play with; they can also play with wool.
6. Clicking a pet's bed or food calls the pet instead of taking you there.
7. A proper font pairing for a game, not generic fonts.
8. Rooms: front door goes outside; kitchen on the left with its own door outside; lounge/bedroom on the right, with the bathroom door inside it.

## Left to do

**G. Fonts (7).** Done: Klee One (titles) and Zen Maru Gothic (text), in `src/assets/fonts`, licence in `public/fonts-licence.txt`. The title is `src/components/Logo.jsx`.

**H. Finish.** Laptop and phone viewport checks, production build and documentation updates completed.

**Later:** the user wants points and progress meters (mental health, physical health, focus), using `goals.did()` in `src/services/goals.js`. No gambling or interest, and no claim to measure real health.

## Must not change
- Saved-data names: `DB_NAME = 'm-hut'`, `LS_PREFIX = 'mhut.'`, `'mhut.auto'`, `FORMAT = 'm-hut-backup'`, and the service worker's recognition of old caches. Changing them loses players' saves.
- Do not bring back the doll house view, a big map, the PIN, roof beams or the lantern. Do not use Electron.
- Do not rewrite the app or rebuild things that work.

## The user's rules
- No music or instruments. No gambling, alcohol, drugs, pork, smoking, romance, nudity, magic, astrology, idols, statues or figurines, and no other people. Halal food only. Bathroom modesty. No invented Quran or hadith, no sacred text as decoration, no Qibla claim. When unsure, leave it out and ask.
- No backend, analytics, trackers, or remote fonts and images. Everything stays on the device and works offline.
- Ask before downloading anything into the game. No new packages unless needed.
- Look: soft anime in 3D (Behind the Frame, Garden of Words). Bright, thin warm outlines, shade never black, vivid greens, no shimmer. Low and Medium must also look good.
- Everything added must be usable, solid and able to be put back. Hands never bend painfully. Pets, birds and the body each keep an off switch.
- Menus: short lists, plain names, cream and plum with the chosen accent, no exclamation marks.
- Keep changes small. One test browser at a time, no extra background processes.
- The user is a web developer new to 3D: explain terms, and say honestly what was not tested.

## Working in this code
- Lines are very long. Never add `//` in the middle of one. Make exact, small replacements.
- Each room has its own coordinates. Use `toWorld`, `toLocal` and `point` from plan.js; rooms only turn by 0 or PI.
- Before deleting a function, search all of `src` for it, including `this.name(`.
- Run with `npm run dev` (port 5173), wait for the title screen and press its first button.
- Before each risky step, save a copy with a commit or a branch, so it can be undone.

**Interface colours (27 Dec 2026).** One set, at the top of `src/styles/app.css`: cream `--page`/`--text`, plum-brown `--bg`/`--raised`/`--ink`, and one pastel accent the player picks (`THEMES` in `src/services/options.js`, green by default; Customize > Theme colour). Only `--accent` and `--accent-shade` change; the logo follows. Words on the accent are always `--ink`. The app icon stays green.

**Lounge.** The sofa, its tables and the rug moved 0.75 m away from the fire (`ROOMY` and `seated` in `plan.js`; loose things saved as `plan: 9`, decor as `v: 11`). The throw on the sofa's back and the shawl on the desk chair are gone.
