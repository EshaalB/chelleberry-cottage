# Chelleberry Cottage on the desktop: the plan

Written 26 December 2026. The choice is **Tauri 2**, built in Rust. Electron was turned down: too heavy.

The setup is in `src-tauri/`. It has **not been compiled yet**, because Rust isn't installed on this computer.

## How it works

Tauri doesn't bring its own browser. A small Rust program opens a window and draws the game with the web view Windows already has (WebView2, the engine inside Edge). The finished web build is packed inside that program. So there is one codebase, and the web version stays the main one.

| File | What it is |
|---|---|
| `src-tauri/tauri.conf.json` | The window, the icon and the installer |
| `src-tauri/src/main.rs` | The whole Rust side, about 5 lines |
| `src-tauri/Cargo.toml` | Rust's `package.json`, set for the smallest program |

The game page is given no commands, so it can't reach files or anything else on the computer.

## Why not the others

- **Pake** (`tw93/Pake` on GitHub) turns any web page into a small app with one command. It is Tauri underneath and needs the same Rust tools, so it saves nothing here and adds a layer between us and the window settings.
- **Rewriting the game in Rust** (with Bevy, or with the agent tool `erkamyaman/rust-anything`) would throw away the paint, grass, water, pets and menus. The drawing happens on the graphics card, so Rust would not make that part faster. rust-anything is meant for calculations, command line tools and servers. In its own test on three.js curve maths, Rust was slower than JavaScript when called one curve at a time, and faster only in batches of 50.
- **Moving to Godot** would mean rebuilding everything: about 18,000 lines, with custom shaders in 18 files. It would run on every system and could be faster as an installed phone app. On the web it uses the same WebGL 2 we use now, with its engine as an extra download. Worth it only for a new game, or if the phone app stores become the main goal.
- **Installing from the browser** (Chrome or Edge, **Install Chelleberry Cottage**) already works and needs nothing.

## What it won't do

It won't make the drawing faster: it is the same engine as Edge on the same graphics card. The gain is a small download, its own window and icon, and a request for the strong graphics card on laptops with two. That request is a Chromium switch, and whether WebView2 obeys it has to be tested. If it does, the game will use more battery.

## Tools to install once, only on the computer that builds it

| What | From | Download | On disk |
|---|---|---|---|
| Rust, with rustup | rust-lang.org | about 125 MB | about 0.6 GB (estimate) |
| C++ compiler and Windows 11 SDK, added to the Build Tools 2019 already here | Microsoft | up to 1.2 GB | up to 3.9 GB |
| Tauri command line, `@tauri-apps/cli` | npm | under 18 MB unpacked | 18 MB |
| The Rust packages Tauri uses | crates.io | about 100 MB (estimate) | 1 to 3 GB while building (estimate), can be deleted after |

People who play the game need none of this.

## Steps

1. Install the tools above.
2. `npm run desktop` builds the web version, then the installer, into `src-tauri/target/release/bundle/nsis/`.
3. Test: diaries survive a restart and an update; a backup from the browser restores in the app; saving a photo and a backup both work (they are downloads made inside the page, a known weak spot of web views); mouse look, Esc and Fill the screen; which graphics card it uses; start with the internet off.
4. Signing: without a certificate, Windows warns people the first time. For friends that is fine (**More info**, **Run anyway**).
5. Updates: none to begin with. People download the new installer. Automatic updates would contact a server, which breaks the promise that nothing leaves the device.

**Never change** `identifier` in `tauri.conf.json` or turn on `useHttpsScheme` once people have the app. Saved diaries belong to both.

## Other systems

Windows first. macOS draws with Safari's engine and must be built on a Mac. On Linux, Tauri's guide warns that WebGL can fall back to slow software drawing without saying so, so there the web version is the better choice for now.

## Where the facts come from

- [Tauri: prerequisites](https://v2.tauri.app/start/prerequisites), [web view versions](https://v2.tauri.app/reference/webview-versions/), [settings](https://schema.tauri.app/config/2), [Linux graphics problems](https://v2.tauri.app/develop/debug/linux-graphics/)
- [Pake](https://github.com/tw93/Pake)
- The Rust and Microsoft sizes were read from their own download lists on 26 December 2026. Microsoft's is the most it can be: parts already installed are skipped.
