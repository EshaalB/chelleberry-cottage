# Chelleberry Cottage technical guide

Written for a full-stack web developer who is new to 3D. It explains how Chelleberry Cottage works, why it was
built this way, what it costs, and what to do next. Numbers marked *measured* were taken on
24 December 2026 on one Windows laptop. Nothing here is a promise about a device it was not run on.

Each technique has one of four labels:

- **Essential**: the hut needs it, and it is there.
- **Optional**: useful, not required.
- **Costly**: expensive in a browser for what it gives here.
- **Later**: worth a look in a future version.

## 1. The plan

| Question | Answer |
|---|---|
| Genre | A quiet first-person home. No score, no enemies, no way to fail |
| Core loop | Arrive → choose something small to do → the house changes and remembers → leave → come back |
| Audience | Anyone who wants a quiet place, one player at a time |
| View | First person, eye height, walking pace |
| Look | Handcrafted cosy realism: believable size, wood and light, not photorealism |
| World | One house and garden: 5 rooms and a treehouse porch |
| Players | One. Multiplayer would need a server, which breaks "nothing leaves this device" |
| Input | Keyboard and mouse, touch, and buttons for everything important |
| Limits set by you | No music or instruments, no other people, three pets, a bird cage and your own hands by request, halal food only, no outside requests |

Your brief asks for a small playable slice before building everything. Chelleberry Cottage is past that point: the
slice was the hall and living room. The useful version of the rule from here is **finish and measure
one thing before starting the next**.

**Essential features:** walking, doors, light and weather, the diary, privacy, offline use.
**Optional:** the handheld games, decorating, garden care. If time is short, polish the first list.

## 2. Technology

Four different kinds of tool get mixed up a lot:

- A **graphics API** (WebGL 2, WebGPU) is how a page talks to the graphics chip. Very low level.
- A **rendering library** (three.js) draws scenes using that API. It has no idea what a "game" is.
- A **game engine** (Babylon.js, PlayCanvas, Godot, Unity) adds physics, input, audio and often an editor.
- A **physics engine** (Rapier, Ammo.js) only works out how solid things move and collide.

| Option | Kind | Good at | Why it is or isn't used here |
|---|---|---|---|
| **three.js** | Library | Full control, small, huge community | **Used.** Fits a custom house with unusual rendering |
| React Three Fiber | three.js through React | Fast to write if you know React | Not used. Our per-frame code deliberately stays outside React |
| Babylon.js | Web engine | Batteries included, good tools | A fair choice for a new project; no reason to rewrite |
| PlayCanvas | Web engine + editor | Visual editor, good on phones | Same |
| Godot (web) | Full engine | Free, friendly editor | Its web export only supports its simpler "Compatibility" renderer and needs WebAssembly |
| Unity (web) | Full engine | Largest toolset | Needs WebAssembly, and suits games more than a page you just open |
| **WebGL 2** | API | Works in every current major browser | **Used** |
| WebGPU | API | Newer, faster for heavy scenes | **Later.** Major browsers now ship it, but Firefox on Linux and Android, and some Android phones, were still missing in the source I checked. three.js still recommends its WebGL renderer for WebGL 2 apps |
| Rapier / Ammo.js | Physics | Stacks, ragdolls, vehicles | Not used. Nothing here needs to topple or bounce |
| TypeScript | Language | Catches mistakes before running | **Optional, recommended** if you plan to grow this. It can be added file by file |

Installed: `three` 0.180, `postprocessing`, `n8ao`, React 18, Vite 8, Tailwind 4, bundled fonts, one icon
set. The model tools run only on your computer and are not shipped.

## 3. Architecture

```
React (menus, diary)               World (three.js, runs every frame)
  src/app, src/components   <-->     src/three/world.js
        |                                 |
  src/services  save, encrypt, sound      rooms, doors, weather, walking
```

React draws the **interface**. The `World` class runs the **simulation**. They meet in two places: React
calls methods such as `world.toggle('lamp-light')`, and the world announces "something changed" a few
times a second at most. **Why it matters:** React re-rendering 60 times a second would stutter. This is
the most important rule to keep.

| System | File |
|---|---|
| Rooms, sizes, doors, what is solid | `three/plan.js` |
| Everything you can use, in one list | `three/things.js` |
| Game loop, camera, interaction | `three/world.js` |
| Walking, collision, route finding | `three/nav.js` |
| Doors (they swing away from whichever side you stand on) | `three/doors.js` |
| Weather and light settings | `three/weather.js`, `three/modes.js` |
| Textures: painted once by `npm run textures`, then shipped as files | `tools/textures`, `three/textures.js` |
| Picking up, carrying, putting down | `three/hands.js` |
| Where there is room to put something | `three/space.js` |
| Eating: bites and slices | `three/eat.js` |
| Pans, pots, bowls: what is in them and how it cooks | `three/cook.js` |
| Recipes, one step at a time | `three/recipe.js` |
| The head seen in the bathroom mirror | `three/head.js` |
| Clothes, washing machine, line | `three/clothes.js` |
| Dust, spills, mud | `three/grub.js` |
| Knitting | `three/knit.js` |
| Television views, one small shader each, prepared when first watched | `three/tv.js` |
| Worry bowl: notes, matches, fire | `three/worry.js` |
| The line of light round what you look at | `three/outline.js` |
| Drawing still things together | `three/together.js` |
| Materials | `three/materials.js` |
| Downloaded models: loading, placing | `three/library.js`, `three/placed.js` |
| Sound | `services/audio.js` |
| Saving, encryption, backup | `services/storage.js`, `crypto.js`, `backup.js` |

**ECS or objects?** An Entity Component System stores thousands of similar things as plain data so they
can be processed quickly: good for swarms. A house has about 80 *different* things, so Chelleberry Cottage uses plain
objects and one registry. ECS would be over-engineering here.

**Known weakness:** `world.js` is over 1,100 lines and does too much. Splitting the camera, the
interaction and the picture into their own files is the first tidy-up I would do before adding systems.

### Add a new thing yourself

1. Build or load it in the room's file, and give the moving piece a `set(k)` where `k` goes 0 → 1.
2. Add one line to `things.js`: the room, where your feet go, the label.
3. If it should be remembered, add its id to `KEEP` in `world.js`.

The prompt, the keyboard button, walking up to it and the sound position all follow from that line.

## 4. How the picture is made

| Idea | In plain words | Here |
|---|---|---|
| **PBR** | Materials described by real properties, so they look right in any light | Essential |
| Blinn-Phong | The older, cheaper shine formula; looks like plastic | Not used |
| Base colour / albedo | The colour with no light on it | Essential |
| Roughness, metalness | How blurry reflections are; metal or not | Essential |
| Normal / bump map | An image that fakes small dents, with no extra shape | Essential |
| Displacement map | Really moves the surface; needs many triangles | Costly, not used |
| Ambient occlusion | The soft darkness in corners. A **screen-space** version (SSAO) guesses it from the picture | "Best" quality only (N8AO) |
| HDR, tone mapping, exposure | Light is calculated brighter than a screen can show, then squeezed down like a camera would | Essential |
| Colour space, gamma | Images are stored in one form and light is added in another. Mixing them up makes everything washed out | Essential, handled by three.js |
| Image-based lighting, environment map | Lighting a room from a 360° picture of its surroundings | Essential: each room photographs **itself** twice, so lamplight bounces off the walls |
| Global illumination | All bounced light, properly. Too heavy live in a browser | Approximated by the row above |
| Shadow map | The scene drawn from the lamp's position to find what it can't see | Essential. Redrawn only when something moves |
| Cascaded shadows | Several shadow maps for huge landscapes | Not needed: the garden is 11 m |
| Anti-aliasing | Smooths jagged edges | Essential |
| Bloom | A soft glow around lights | Balanced and Best, kept low |
| Halation | A breath of red round the brightest light, as on film | Balanced and Best |
| Film grade, vignette | Warm highlights that roll off softly, slightly darker corners | All levels |
| Film grain | A pattern under 1% strong, so smooth walls don't show bands | All levels. It holds still on purpose: moving grain would bring back the shimmer |
| Translucent leaves | Leaves glow when the sun is behind them | Essential outdoors |
| Edge softness | The edges of the picture go soft in a close look at one thing | Bowl, clock and focus views only |
| Fog | Fades the distance | Essential outdoors |
| Sunbeams and dust | One slanted box from the window. Each pixel works out how far it looks through the box (`air.js`) | Medium and up, on clear mornings |
| Low mist | Three wide sheets lying in the woods that fade as you look along them | Medium and up |
| Caustics | Moving light on the bottom of the pond and bath, from a formula instead of traced light | All levels |
| Planar reflection | The scene drawn again from behind the glass | The bathroom mirror only: it costs a whole extra room |
| Subsurface scattering | Light travelling inside a material | Leaves and grass only, by the cheap backlight trick |
| True depth of field, screen-space reflections, ray-marched fog | Lens blur by distance, extra reflections, fog traced step by step | Costly, left out |
| Lens flare, blur while walking | Light bouncing in a lens; soft edges all the time | Left out: you are a person in a room, not a camera, and blur while turning makes people feel sick |

**Shimmer and overlaps.** Two surfaces in exactly the same place fight over who is in front and flicker as you
move (*z-fighting*). The doorways had this: walls of two rooms met in one plane. Each room now owns its half of
the opening. A second kind looks similar: a groove thinner than a pixel breaks into dashes. The wall boards had
1.5 mm gaps; they are now 7 mm wide and shallow, and every quality level looks at each edge four times (*MSAA*).

| View, 1280 × 800 | Fighting pixels before | After |
|---|---|---|
| Living room door, from the hall | 13,407 | 2 |
| Bedroom door, from the hall | 14,037 | 2 |
| Bathroom door, from the hall | 10,947 | 1 |
| Kitchen door, from the living room | 11,779 | 5 |

**One unusual choice.** Every room is its own scene with its own lights, and a doorway draws the next
room through itself. Many lights normally make *every* object slower; this way you only pay for the room
you are in and what you can see from it.

### The rendering checklist

Checked on 25 December 2026 against the twelve techniques you sent. Already here: layered noise, normal and roughness
maps, corner shading, soft shadows, a planar mirror, caustics, Fresnel on water, bloom, film tone mapping. Added:
sunbeams and mist. Three choices differ from that guide on purpose:

- **AgX instead of ACES** for tone mapping: ACES pushes strong orange towards yellow, and firelight is most of this house.
- **No baked lighting:** the lamps really switch, so light painted into pictures would be wrong half the time.
- **No planar reflection on the pond:** it would draw the garden twice, and the garden is already the slowest view.

### Drawing with no graphics chip

If the browser says it has none, or you choose **Lightest**, `simple.js` changes how everything is drawn. The processor
does the work then, and measuring showed that corners cost far more than pixels. So nearby corners are folded
together, light is worked out at corners instead of at each pixel, and rooms are kept in blocks so what is behind you is skipped.

### Settings

`services/options.js` holds the presets, the picture settings and the keys. The 3D side listens to it, so nearly everything changes
as you move the slider. Only Detail needs the house to be built again.

## 5. Models

A model is a **mesh**: points (vertices) joined into triangles. **UV mapping** says which part of an image
goes on which triangle. **Topology** is how neatly the triangles are laid out.

- **Built in code:** walls, doors, cupboards, cloth, plants. They must match the floor plan exactly.
- **Downloaded:** food, kettle, microwave, clocks, baskets, tools. 37 models from Poly Haven, all CC0
  (public domain). Originals and licences are in `assets-src/polyhaven/`. 36 are shipped; the gamepad is not, now that there is one handheld.

`npm run models` turns the originals into small `.glb` files: it simplifies triangles, shrinks images and
stores numbers compactly.

| Term | Here |
|---|---|
| GLB / glTF | The standard web model format. Essential |
| Draco, Meshopt, KTX2 | Stronger compression, but the decoders need WebAssembly, which our security policy blocks. **Later**, if memory on phones proves too high |
| LOD (level of detail) | Simpler versions far away. Optional: nothing is ever far away |
| Instancing | One object drawn many times in one go. Essential for leaves and grass |
| Rigs, skinning, retargeting, blend trees, root motion | Ways to animate bodies. Skinning only, for your hands and the pets, moved by code |

Blender is not needed yet. It becomes worth learning when you want a shape nobody has published.

## 6. Light and weather

One `Weather` object drives everything: rain on the glass, wetness on the step, wind in every leaf and
curtain, how far sound carries, and whether the beds need watering. Time and weather are two
separate choices. Time is day, sunset or night, and by default follows the computer's clock (`lightAt` in `content/weather.js`: day from
6:30, sunset 17:00 to 19:00, then night, the same all year because the game never asks where you are). Weather is clear, rain or snow,
clear by default, and always chosen by hand: real weather would need the internet. `light(time, sky)` in `modes.js` puts the two together
and `mix` blends from one to the next. Snow settles in about 16 seconds and melts slowly (`uSnow` in `three/weather.js`).

Baked lightmaps (light painted into textures in advance) would be
faster, but then lamps couldn't really switch on and off, so they don't suit this house.

**Cosy things** (`three/cosy.js`): rugs, cushions, prints, herbs and garden lanterns. The glow round a lamp (`halo`) is a flat
picture that always faces you, added to what is behind it. It costs almost nothing, where a real extra light costs every pixel.
Anything named `bulb` goes dark with its switch.

**Shade on Low and Medium.** High works out the soft dark line where things meet (ambient occlusion) for every pixel, every frame. Low and
Medium can't afford that, so `footOf` in `world.js` draws each room's furniture from above into a 128 × 128 picture once, blurs it, and
`base` in `materials.js` darkens the floor and the foot of things with it: one texture look per pixel. It only knows the floor plan, so
things you carry about cast none. Low also has real sun shadows now; Lightest still has no shadows at all.

**The window by the desk.** The kitchen stands between that wall and the garden, so an honest view would be of the kitchen's side. The opening
draws the live garden with the camera moved by `slide` (see `portals` in `world.js`): same weather, light and growth, seen from closer.

## 7. Movement and physics

There is no physics engine, on purpose. You are a circle 22 cm in radius on a floor plan. Furniture is
rectangles and circles, separate from what you see (**collision shapes**). `nav.js` lays an 11 cm grid
over the house and finds a route with a grid search, which is why "Go to" walks around the table.

- **Acceleration and deceleration** are smoothed, so you don't start like a robot.
- **Yaw and pitch** (turn, nod) are two plain numbers. **Quaternions** are a way of storing rotation that
  avoids "gimbal lock" when things tumble freely. A walking head doesn't tumble.
- **Pointer lock** hides the mouse so you can look around freely; Escape always releases it.
- **Head bob** is about 1 cm and turns off with "Keep movement to a minimum" or your system's
  reduced-motion setting.
- **Running, jumping, crouching:** Shift, Space and C. A jump is one speed upward and gravity, nothing more.
- **Sensitivity** is in Settings, or `[` and `]` while walking.
- **Not needed:** slopes, joints, rigid bodies, continuous collision detection.

**Carrying things.** `space.js` reads each room once into a fine map of heights (every 2.5 cm). Looking at a
surface while holding something asks that map: is it flat, is it clear, does this fit? If so a ring shows the spot.
Things are placed exactly there, so nothing can fall or sink in, and no physics engine is needed. Where you leave
things, and what you have eaten today, is saved. Food is fresh again the next day.

Physics earns its place only if you add an activity about falling or stacking.

## 8. The game loop

The browser calls the loop before each screen refresh (`requestAnimationFrame`). **Delta time** is how long
the last frame took; every movement is multiplied by it, so a 144 Hz screen doesn't make you walk faster.
It is capped at 50 ms, so returning to a sleeping tab doesn't fling you across the room.

A **fixed timestep** (simulating in equal slices) matters for physics and networked games. Chelleberry Cottage uses a
**variable timestep**, which is simpler and right for this.

To save battery, when you are still, the loop drops to about 30 frames a second. In a hidden tab it stops.

## 9. Performance

**Latest, 26 December 2026**, with the painted look, soft lines and food paint. Automatic quality, window 1700 × 1000 at 1.5, on battery,
integrated graphics, frame rate capped at 60. The first walk ran at 50 to 60 with freezes up to 0.66 s while rooms were still being
prepared. The second held 59 to 60 in every room, worst frame 41 ms. To hold that, Automatic lowered the drawing size to about 1137 to 1263
pixels wide. Not measured in snow, or on a phone.

**25 December 2026.** This laptop, Medium, rain, 1280 × 720. A video call was running, so these are on the low side.

| View | Frames per second | Script per frame |
|---|---|---|
| Kitchen | 125 | 3.8 ms |
| Living room | 95 | 4.0 ms |
| Porch and woods | 85 | 4.0 ms |
| Garden | 51 to 69 | 5.5 ms |
| Kitchen, no graphics chip | about 10 (was 4) | playable, not smooth |

Two faults were found on the way. Drifting leaves counted as you moving, so on the porch the rest of the house was built several
times too slowly. And edge smoothing, switched off by the rush of loading, was never switched back on, which made the garden flicker.

*Everything below is from earlier versions, when Medium was called Balanced, Low Fastest and High Best.*

At 60 frames a second there are **16.7 ms** to do everything. At 30 there are 33 ms.

*These are the median time per frame, with the slowest 5% in brackets. They were taken before the work described
under "What made it slow" below, on the laptop's integrated graphics (AMD Radeon 780M), window 1280 × 800, rain.*

| Room | Best | Balanced | Fastest |
|---|---|---|---|
| Living room | 14.5 ms (17.1) | 11.8 (18.3) | 8.2 (12.4) |
| Kitchen | 15.9 ms (18.9) | 12.0 (16.5) | 12.4 (17.1) |
| Bedroom | 13.7 ms (19.0) | 9.5 (13.3) | 7.7 (11.9) |
| Bathroom | 14.3 ms (19.9) | 8.6 (11.1) | 5.7 (9.7) |
| Garden | 13.3 ms (19.6) | 9.4 (13.6) | 6.6 (11.2) |

Best and Balanced had already lowered their resolution to 87% by themselves during loading, so at full
sharpness they would be slower. **Best is at its limit on integrated graphics. Balanced is comfortable.**

| Budget | Target | Now |
|---|---|---|
| Frame time, Balanced, integrated graphics | under 16.7 ms median | 7–12 ms: met |
| Draw calls (separate orders to the graphics chip) | under 200 | up to 110: met |
| Triangles in view | under 1 million | 938k in the kitchen: near the limit |
| JavaScript download, compressed | under 500 KB | about 420 KB: met |
| Whole download | under 15 MB | 14.4 MB, 9 MB of it models and 4.7 MB textures |
| First words on screen | under 1.5 s | 0.8 s: met (it was 10 s until today) |
| Walkable on a very first visit | under 6 s | about 11 s: **missed** |
| Walkable on a return visit | under 3 s | 2.2 s: met |
| Memory growth after 25 room changes | none | none: met |

- **The triangle peak** is the garden's leaves, seen through the kitchen window and door.
- **The slow first visit** is mostly the graphics driver translating our material programs (*shader
  compilation*). Browsers keep the result, so a return visit takes about 2 seconds. Through the temporary share
  link the first visit took 17 s, now 11 s, because the files also travel from your PC. Reducing the number of different
  materials is the next improvement worth making.
- **Adaptive quality:** if frames stay slow, corner shading goes first, then edge smoothing, then sharpness, then
  the glow. If lower sharpness doesn't make it faster, the processor is the slow part, and the sharpness comes
  back. When there is time to spare again, it is taken back a step at a time. Nobody starts on Best by a guess.

**What made it slow, and what changed** (*measured on the same laptop*):

| Cause | Fix | Before | After |
|---|---|---|---|
| Textures were painted in the browser on every visit | Painted once here, shipped as small files | | |
| 79 material programs to translate | Shared where they looked the same | 79 | 56 |
| First room, Fastest | both of the above | 28–30 s | 3–6 s |
| Whole house, Fastest | both of the above | 43–46 s | 20–22 s |
| Time the page was frozen while loading, in total | both of the above | 35.5 s | 5–10 s |
| Separate objects drawn in the kitchen | Still things of one material drawn as one | 158 | 110 |

| Test, Balanced, 1280 × 720 | Frames per second |
|---|---|
| This laptop, kitchen | 79 at full sharpness (was 56 at reduced) |
| This laptop, living room | 73 at full sharpness |
| Processor slowed 4 times, kitchen | 31 |
| Processor slowed 4 times, living room | 43 |
| Phone-sized window, processor slowed 4 times, kitchen | 50 |
| No graphics chip at all | 4: **not really usable** |

A slowed laptop is only a stand-in for a phone. A real phone has a different graphics chip and gets warm.

Words you will meet: **fill rate** (pixels per second, usually the limit on integrated graphics),
**overdraw** (painting the same pixel repeatedly, as with leaves and glass), **frustum culling** (skipping
what is behind you, automatic), **garbage collection** (JavaScript tidying memory, which can cause a hitch;
so avoid creating objects inside the loop).

## 10. Browser limits

| Limit | What Chelleberry Cottage does |
|---|---|
| One main thread | Rooms are built in small pieces with gaps, so the page still responds |
| No sound before a click | Sound starts with your first press |
| The graphics context can be lost | The app falls back to plain lists, so the diary is still reachable |
| Storage can be cleared by the browser | Settings shows usage and offers a backup file |
| Encryption needs https | The page says so plainly if it is missing |
| Phones have less memory | They start on Balanced, or Fastest if very small |

## 11. Sound

Most sounds are CC0 recordings (steps, doors, china, books, food, thunder, and loops of rain, fire, birds and crickets). They ship with the
game, about 1.5 MB in all, so they work offline. `node tools/sounds.mjs` (needs ffmpeg) trims, levels and packs the originals from
`assets-src/sounds` into one file with an index. The table `REC` in `services/audio.js` says which recordings make up each sound. Until they have loaded,
sounds shaped from filtered noise play instead. There is no music and there are no instruments.
Sounds are placed in the house (left/right and distance), and a shut door muffles the next room
(**occlusion**). Full **reverb** per room is optional.

## 12. Left out on purpose

- **Multiplayer** (servers, prediction, lag compensation): conflicts with privacy, adds hosting cost and
  security work, and gives a solitary place nothing.
- **AI characters** (state machines, behaviour trees, crowds): no other people. The pets and birds use a small
  list of states and the same route finding that moves you.
- **World streaming and chunks**: the whole house is small. Rooms already load one by one.

## 13. Testing

- **Checked by script on 24 December 2026:** all switches, drawers, taps and lids; all six doors walked
  through both ways; saving, wrong PIN, locking; backup and restore into a second browser; loading and
  unlocking with the server switched off; keyboard focus; reduced motion; a phone-sized touch screen.
- **Also checked that day:** food made, carried, eaten seated and put down, then found in place after a reload; notes
  burnt in the bowl with nothing left in storage; writing on the window; the menu in all three places; locking up
  while holding the kettle; run, jump and crouch.
- **Checked by script on 25 December 2026:** every settings tab and preset, keys, photo mode, the guiding wind, the games;
  the blanket and pillows kept after a reload; tea made, drunk and washed up; picking, planting and digging; the pond;
  the shower door; phone-sized menus; leaving the house; the built files under the strict security policy. The offline copy was not re-tested in this version.
- **Also checked that day:** throwing, turning and tipping; clothes worn, dirtied, washed, hung and kept
  after a reload; the toilet; knitting; eleven television views; Furnish and Settings showing what they change.
- **Never checked:** looking round with a captured mouse by script (a hidden browser can't capture one); a real phone, Safari, Firefox, a screen reader, a very old computer.

## Publishing

Every push to `main` runs `.github/workflows/pages.yml`, which builds the game and puts it on GitHub Pages. All addresses in the build are relative
(`base: './'` in `vite.config.js`), so it works in a subfolder and will work unchanged on a domain of its own. Saved homes belong to the exact web
address: before moving to a new domain, players should save a backup and restore it there.

## 14. Roadmap

| Step | Work | Why | Done when |
|---|---|---|---|
| 1 | Try it on real phones and other browsers | The biggest unknown before sharing it with everyone | It opens and plays well there |
| 2 | Put it on permanent hosting | The current link dies when this PC sleeps | The address works with your PC off |
| 3 | Faster first visit: fewer material variations | The one missed budget | Under 6 s on this laptop |
| 4 | Split `world.js` | So you can change it with confidence | No file over about 400 lines, same checks pass |
| 5 | One new activity, finished fully | Depth over quantity | It works, saves and sounds right |
| 6 | Desktop version: see `DESKTOP_PLAN.md` | An installer, and the strong graphics card | A Windows installer keeps diaries across an update |
| Later | WebGPU, TypeScript | Worth it only once the above is solid | |

## 15. Where I would push back on the brief

- "AAA" methods assume a native engine and a team. The parts that carry over are discipline and
  measurement, not the techniques.
- More realism is no longer the best use of effort. Load time and a test on the real device will be felt more.
- Applying every technique on the list would make this slower and harder for you to maintain.

## Sources checked

- [WebGPU is now supported in major browsers](https://web.dev/blog/webgpu-supported-major-browsers) (late 2025; check for newer status)
- [three.js manual: WebGPURenderer](https://threejs.org/manual/en/webgpurenderer)
- [Godot: exporting for the web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- [Unity: web browser compatibility](https://docs.unity3d.com/Manual/webgl-browsercompatibility.html)

## Cleaning and the bin

`src/three/cleaning.js` builds the cleaning cupboard, its tools and the bin. A tool is an ordinary loose item with a
`tool` name. `src/three/grub.js` owns the marks: `use()` starts one stroke, `step()` fades the mark under it, and `pose()`
puts the tool on the surface while it works. Holding the button sets `world.using`, which keeps the strokes coming.
`Bin` removes what is thrown in; things that belong to the house are only hidden until the bin is emptied.

## Throwing and climbing

A throw is aimed at the exact point under the dot. The game works out the arc that lands there, and anything hollow under the
dot (sink, bowl, bin, basket) counts as a hole the thing can drop into. What lies in a bowl or on a tray travels with it and
scatters when thrown. You can jump on and over furniture: the walking code reads the height of what is under your feet.
Rooms were made bigger after people had saves, so `save.plan === 2` marks a new-size save and `grown()` moves old positions.

## Your own hands and legs (`three/body.js`)

The hands are one mesh with bones inside (a *skinned mesh*: moving a bone bends the skin near it). Each frame the body looks at
what you hold and picks a grip: a handle, a round thing in the fist, or an open palm underneath. The knees use *two-bone inverse
kinematics*: you say where the foot must be, and it solves the knee. Meshes here carry `userData.moves`, because `together.js`
otherwise melts everything that stands still into one mesh. Forget it on anything new that moves and it vanishes or freezes.
**Gripping** (`three/grip.js`). Each finger joint bends a little at a time until it touches points sampled on the thing's surface, then
stops. The answer is kept per item, so it is worked out once and not every frame.

**Washing.** Shampoo, wash, soap and sponge run `world.scrub('hair' | 'body')`: both hands move, foam builds up (`body.foam`) and the
running shower rinses it. Only hands and forearms are drawn while bathing.

**You.** The start screen asks once whether you are a man or a woman, and for a skin colour (`options.build`, `options.skin`). `BUILD` in `body.js` holds the size of hands, arms and feet for each.

**The mirror.** `head.js` makes a plain head without a face, with a choice of hair or a headscarf (`options.hair`). It is drawn only on
layer 3, which only the bathroom mirror's camera sees, so it never gets in the way of your own view.

Switches: Settings, Controls, "Your hands and legs", "You are", "Skin" and "Hair".

## The December review

**Grass (`three/grass.js`).** Roots and the ground under them are dark, tips are light. Each tuft mixes four greens: blue green, clover, olive and
yellow green. `gustAt` in `weather.js` sends long wind fronts across the garden, and the backs of the bent blades catch the light. Every blade is
drawn on the graphics chip, with fewer and wider ones far off. The far end thins out along a ragged edge.

**Fewer draws outdoors.** The lawn is cut into squares. `step()` in `grass.js` picks the squares in view and sends all of one detail level in one
call: the porch went from 168 draw calls to 46, the garden from 134 to 88. Gravel has 20 faces a stone below High. Far trees did not get impostors: their
leaves are already flat painted cards, about 3% of the triangles there.

**Memory.** The painted look has no dents, so there are no bump or roughness pictures for the house's own surfaces. That saves a calculated 53 MB of graphics
memory on Medium and 162 MB on High. The older photographic art style, the only thing that used them, was removed on 26 December 2026, which made the built game 4 MB smaller.

**Mist.** On High and Best, `MistPass` in `world.js` lays the mist over the finished picture. By then the depth of everything is known, so the mist fades out
before it touches a trunk. Medium has no such depth picture, so there it is still cut off where it meets things.

**Quiet places.** Far grass drifts towards one green, and far bricks lose their lines. Detail stays near you.

**Leaves (`three/crown.js`).** `crowns()` builds every tree, hedge and climber from painted sprigs on small curved cards, lit as one round shape.

**Clothes (`three/drape.js`).** `Drape` is a hanging layer, `Swing` moves it as you walk. Layers go on in order: top, second top, cardigan or coat.

**Hands on pets.** `balls()` in `petbody.js` describes a pet as twelve soft balls, and `lay()` in `grip.js` rests the hand on them.

**Pressing (`press()` in `world.js`).** Each press answers at once: the line flares, the button dips, there is a soft touch of sound, and a phone
buzzes briefly. A press made up to half a second too early is kept (`wish` in `Room.jsx`).

**Black shapes on weak graphics.** A corner with no direction (a zero-length normal) becomes "not a number" when it is normalised, and some chips
draw that as black. `simple.js` now checks for it. Also keep `smoothstep(low, high)` in that order: the other way round is undefined on some chips.

**Shader sources looked at (26 December 2026).** None added. Unicorn Studio, Craftwork, Shaders, React Bits, Paper Shaders, ShaderGradient, Grainient,
PatternCraft and Neat make backgrounds for web pages, not surfaces inside a 3D room.

## The painted look

The target is *Behind the Frame*: backgrounds are soft paint with no outline, and only what is near you, and the pets, has a thin
line. `PIGMENT` in `content/style.js` holds the colours. The brush marks are in `materials.js` (`uCraft`). The line is `ink()` in
`modes.js`: it looks for sudden steps in depth, and fades out by 1.6 metres.

Shade is never black: `RE_Flat` in `materials.js` turns from light to shade slowly, and shadows keep the colour of the thing. Lines are
warm brown. If something looks harsh, lighten its colour or `lift` before touching the light, which changes every room.

## Measured speed

Measured on 26 December 2026 in continuous play on a Radeon 780M laptop at 1280 by 720, medium quality: living room 46 to 49 frames a
second (52 without the painted look), garden 56. A phone-sized window on the same laptop: 60. Not measured on a real phone.

Measured again on 26 December 2026 after the play-test changes, same laptop, 1280 by 800, living room: 60 frames a second while looking
about with the graphics chip about half busy, 30 a second and about 30% busy with hands off, 12 a second and 13% behind another window.
The earlier build of that day filled the chip.

## Pets (`three/pets.js`, `three/petbody.js`)

`petbody.js` makes the body: round shapes are melted into one skin, bent by 23 bones, with poses worked out by code; there are no
animation files. The face is a small drawing projected on the head. The line round a pet is a second copy of it, a hair larger and
inside out. Looks and clothes come from `content/petlook.js`. A pet has one state at a time (`nap`, `sit`, `walk`, `eat`, `bat`, ...) and `#think` picks the next when its time
is up. They walk with the same route finder you do (`nav.js`), and do not open doors. Nothing bad happens if you ignore them.
Now and then `#think` picks something silly: a mad run, chasing a tail, rolling over, a stretch, a rabbit's leap, or a nap on the sofa.
`up()` puts one in your arms and `play()` brings out a ribbon that trails where you look. The ribbon is a *verlet* chain: each point
remembers where it just was, and the distance to its neighbour is corrected a few times a frame.
One pet is in the house at a time unless "More than one in the house" is ticked on the Pets page. Names, who is sent out and how full
the bowl is are saved with the house. To add a pet, add an entry to `KINDS`.

**Birds** (`three/birds.js`). The garden cage is empty until you choose two budgies or a parrot. Close up the bars are real wires; from
further off they are a picture of wires, because thin lines shimmer. Birds fly out when the cage is open and go home before it shuts.

Hiding a pet that sits right in front of you made no difference that could be measured on that laptop.

## What you can do, and what answers back

**Prompts.** `Actions` in `components/Room.jsx` lists what you can do, each with its own key, and `#label` in `world.js` keeps the list beside the thing.
To add a second action to something, return `{ id: 'sip', now: true, extra: true, label, do }` from `here()`. The first three take F, R and T.
What you hold has its own list in the corner. Phones show the same actions as buttons by the right thumb.

**Noise.** `world.heard(x, z, loudness)` tells the pets and birds. Thrown things, breaking china, knocking and thunder all call it.

**Breaking.** Indoors, china and glass that hit something at more than 3.2 m/s break (`#knock` in `hands.js`). The pieces are a mark for the
broom in `grub.js`, and sweeping them up puts the thing back where it belongs.

## Reading the room (`three/space.js`)

To let you put things down, throw and climb, the game cuts each room into small floor squares and notes the heights at which
something is solid. It does this in short slices after you arrive. The slices were too heavy: with the processor slowed four times
the game fell to 4.5 frames a second for a while. The new version makes no throwaway arrays, gives the same answer in every
square, and was nine times faster in a test; the lowest reading is now 28 frames a second.

**Putting back.** `#homeward` in `hands.js` decides when "put it back" is offered: within reach, and roughly facing the place. The hose and
the cleaning tools get a wider angle. A thing behind a shut door is not offered.

## Phones

Dragging moves the view with your finger. The buttons use symbols, and the big round one lights up only when there is something
to use. To keep a phone cool the game starts at a lower drawing size, caps the frame rate, uses simpler rocks and stops drawing
when nothing moves. That was checked in a phone-sized window on a computer, never on a phone.

The other rooms are built after you arrive. The new stones froze a slowed phone view for 5.9 seconds in one go, so `gardenSet` is now
a generator: it says `yield` after each stone, and `#room` in `world.js` lets a picture be drawn whenever 6 ms have passed. The
longest pause is now 1.8 seconds with the processor slowed four times, and 0.5 seconds at full speed. What remains is mostly
the light of each new room being worked out, which can't be cut into pieces.

## Cooking (`three/recipe.js`, `three/cook.js`)

`RECIPES` lists the steps of eggs, fried vegetables, soup and rice. A step is a test on the real pan or pot (is there an onion in it, is
its ring lit), not a script, so you can do things in another order. `Recipe` shows the next step on a card, points an arrow at the next
thing, and puts a clock over the pan while it heats. Serving gives a good or a bad ending, depending on whether it was raw, done or burnt.

Messages have a tone: `world.hooks.say(text, 'good' | 'bad')` sets the colour, the movement and the sound.

## The start screen (`components/Start.jsx`)

The view is the `home` shot in `layout.js`: the cottage from its own garden, drifting a few centimetres so near things slide past far
ones. The garden is therefore built first among the later rooms, and plain sky shows until it stands. Time and weather are the same
settings as in the menu. "Walk me to" calls `world.visit()` after you come in, so you walk through the real doors.

## The menu (`components/Menu.jsx`, `components/Settings.jsx`)

One short list, like a console game's: Goals, Customize, Gameplay, Controls, Sound, Graphics, Backup and privacy. Choosing a line opens its page
beside the list (on a phone, instead of it). A line with `kids` opens a list of its own: Customize holds You, Clothes, Pets, House, and Time and
weather. Esc goes one step back. `Menu.jsx` passes its own lines in through `more`.

**Loading.** `world.build(tell)` reports real steps: a tenth for the surfaces, the rest shared between the rooms. The start screen appears only
when `world.whole` is true, so every room is ready before you go in. The share per room is equal, so the bar's speed varies a little.

**Actions on a phone** use the same `Actions` as the computer: written on the thing itself. `#label` in `world.js` keeps them clear of the menu button,
the thumb's buttons and the list of what you hold. The thumb's buttons carry only pictures.

**Find a setting.** Each row hides itself when its name, its note or one of its other words (`ALSO` in `Settings.jsx`) doesn't fit what
was typed. A new row is found by its name with no extra work; add to `ALSO` only for words people use that aren't on the screen.

Related settings sit together in a `Card`, in one column. Rare ones are folded.

**Changing graphics never makes shaders again.** A lamp's `castShadow` is part of every shader near it, so flipping it froze the page for
about 4 seconds. Shadows are switched with `light.shadow.intensity` instead. If the browser loses the graphics chip anyway, `WorldProvider`
reloads by itself; a second loss within two minutes also picks a lighter level.

## Kitchen, window, clothes

`stores.js` fills the cupboards and fridge with real things; those behind a shut door are not drawn. `#mix` in `hands.js` decides
what the thing in your hand does to another. The window markers draw on a canvas that the window's glass shader reads, and are
only offered when it is not raining. The Clothes page reads `laundry.js` directly, so it is never out of step with the house.

The rocks follow ideas from GLSL Studies by Gökay Aydoğan (MIT licence); see the note in `three/rock.js`.

## Fixes of 26 December, and the rules behind them

**Names inside shaders are shared.** `materials.js`, `weather.js` and `eat.js` all add code to the same shader. Use one name twice and the
shader fails without an error on the page: the thing just isn't drawn. That hid every bitten food and some leaves. Give new uniforms their own name.

**Soft lamp shadows.** The lamp's shadow map is 256 pixels a side. Each pixel now blends nine looks at it (a B-spline), so the edge is a slope and not a staircase.

**Your arms.** `put()` in `body.js` solves shoulder, elbow and wrist together and never lets a hand go further than the arm is long.
The hand shower only runs while it is in your hand (`toggle` in `world.js`).

**Using things while seated.** `world.handy` says you are on a chair where that makes sense, and `world.inReach(p)` limits it to 1.12 m.

**Planting.** `soilAt` in `garden.js` is the height of the soil. Everything that stands in a bed asks it, so nothing floats over a dip.
The first bed is empty and has a sign. `free()` in `growth.js` finds the next open place. Saved gardens move from `v: 2` to `v: 3`: the plants the
house had put in the first bed go, and whatever the player sowed stays.

**The tail.** Its bones are turned by two angles (up and round), not by "shortest turn", which twisted the skin flat when it curled past half a circle.

## Light, sleep and dinner (27 December)

- **Dark means dark.** Each room's fill light is multiplied by `#soft(id)` in `three/world.js`: how much daylight the window gives
  (`amb` per time of day in `three/modes.js`) plus the lamps that are lit. At night with every lamp off, only the moonlight through the
  window is left. A new lamp has to be added to `#soft`, or the room stays dark with it on. Pets are lit by `lightAt` in `three/pets.js`,
  from the same lamps.
- **The house has its own clock** (`services/clock.js`): this device's clock plus however long you have slept. Everything that tells the
  time reads `clock.now()`. Reloading, or choosing a time of day in the menu, sets it right again. Dates on diary pages and backups
  still use the real clock.
- **The alarm** (`components/Alarm.jsx`) is checked once a second. It only rings while the game is open: a web page can't wake a phone.
- **Meals** (`three/meals.js`): food you bite is an `EAT` entry in `three/eat.js`; food in a bowl is made of `cold` entries in
  `three/cook.js`, listed in the bowl's `holds`. A bowl with `holds` is full again the next day; until then `food[id]` keeps what is left,
  or the date it was finished.
- **The mat** on the paving replaced the lantern. `components/Mat.jsx` sets `body.act = { kind: 'stretch', pose }`, and the arms and the
  camera follow it. It is breathing and stretching only.
- **What pets say** is one table, `SAYS` in `three/pets.js`; the sounds are made in `services/audio.js`, not recorded.

## Garden, water and the bathroom (27 December, evening)

- **Water goes into things.** Anything with `userData.level` (made by `holds()` in `three/dishes.js`) can be filled. `hands.cups(room)` lists
  what is standing about with its rim; the hose, the shower and the hand shower each call `hands.catch(item, amount)`. Buckets are marked
  `pail: true`, which also gives "Fill" at the taps and "Pour it out". How full a thing is isn't saved across a reload.
- **The hose helps you aim**: looking within about 40 cm of a bucket bends the stream into it.
- **Modesty.** No naked body is modelled. In the bath, the shower and on the toilet, `#cover` in `three/body.js` hides the thighs and trunk
  and draws flat mosaic squares there. There is nothing behind them.
- **Dishes** (`three/desi.js`) are painted in code after reference photographs. A pan turns into a dish (`becomes` in `three/cook.js`) at the
  same moment the tick appears, when the slowest ingredient is 75% done. Change both together, or taking it off at the tick gives loose vegetables.
- **Hot and cold**: each food has `temp`; it drifts to the room's, the fridge's or the freezer's temperature.
- **The yard** (`three/yard.js`): charpai, pull-up bar, skipping rope, dumbbells. The pond has a floor, and `#swim` in `three/world.js` floats you.
- **Before deleting an export**, search the whole of `src` for it, `KT.NAME` style uses included, then run `npx vite build`.

## The plan of the house (27 December 2026)

Coming in by the front door: the kitchen is on the left and has its own door to the garden; the lounge with the bed is on the right, and the bathroom opens off the lounge.
The lounge is drawn in its own frame and turned half round (`r: PI`), so saved furniture did not have to move.
Its desk faces away from the garden. The window over the desk is a portal: `#slid` in `world.js` moves the camera to `WINDOWS.back` in the garden wall and turns it half round. From the garden that window shows a painted picture of the lounge (`loungePane`), not the real room.

## Recovery and startup

First launch waits for a graphics choice in WorldProvider before creating the renderer. Returning players use their saved choice. An in-progress load can restart on Lightest. Menu search also covers standalone start pages. The compact goals button shows one goal up to 620 CSS pixels wide.

Version 2 of m-hut-backup adds an explicit preference list and the goals and focus-tasks records. These records are readable in the export and encrypted again with the destination device key. Version 1 stays readable. Restore merges diary pages by timestamp, leaves unrelated diaries alone and replaces included house and progress records. Image decoding and encryption finish before one IndexedDB write transaction. Preferences live in localStorage and are rolled back on reported write failures. A process crash between stores can still interrupt that step.

Run `node tools/qa-backup-audit.mjs` for isolated merge, round-trip, validation and abort checks. Layout migrations and new decorations share DECOR_VERSION so moved furniture affects existing objects once.
