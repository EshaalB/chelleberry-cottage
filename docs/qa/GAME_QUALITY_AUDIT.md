# Chelleberry Cottage — release quality audit

> **Follow-up after fixes**  
> The original report below records the pre-fix baseline. QA-001 through QA-006 have implementation or documentation changes. The previous reproduction script is now a regression suite. Run `node tools/qa-backup-audit.mjs` to verify merge behavior, validation, simulated abort and progress recovery. The original JSON remains historical evidence.
>
> A local production build passed. Browser testing covered Low and Lightest, start-screen weather/time/goals search, a full backup across two local origins, the original version-one audit file and a second export containing a diary entry, focus task, bird appearance and moved decoration. A version-10 plant at x = 6.10 returned at x = 5.35, version 11. The compact goals and menu bounds were checked at all eight requested viewport sizes. A mat session, budgie color selection and keyboard ball throw were exercised.
>
> The glow adjustment is a creative change with no controlled multi-lighting comparison. Physical phones, additional browser engines, interrupted storage processes, image-heavy recovery, sustained performance and all activity combinations remain outside these checks. Other changes to themes and the lounge occurred during this work. The verification covers the tested workflows and does not certify every release feature.

## Original audit

Audit date: 27 December 2026. Verdict: **hold release for backup/restore fixes and completion of regression coverage**. The cottage has a coherent, inhabited visual setting, but its data recovery behavior does not yet meet a release quality gate. Six consolidated findings follow; three concern backup integrity. No gameplay implementation was changed during this audit.

## Executive summary

The most serious confirmed behavior is that importing a diary can delete an unrelated empty diary. A second isolated test demonstrates a malformed backup being accepted and partially applied before an exception. Full backups also omit goals, focus tasks and local preferences/progress. These findings matter particularly for a game that invites players to entrust personal writing and routines to local storage.

Navigation through the porch, hall, kitchen, living room, garden and bathroom was exercised. Pond seating and getting out were completed, and a custom goal survived a page reload. Activity completion coverage is much narrower than room coverage. The audit does **not** certify every implemented feature, browser or target device.

## Build and evidence provenance

- Environment: Windows; one ChatGPT in-app browser, Chromium based. Development origin `127.0.0.1:5173`, then production preview `127.0.0.1:4173`.
- `npm run build` completed; it emitted a large-chunk warning for an approximately 1.70 MB minified shared chunk. The initial measured dist directory contained 96 files totaling 12,488,907 bytes. These describe build output, not runtime memory.
- The working tree already contained substantial changes. Additional external edits occurred during the audit, including fonts/logo and another production build. Therefore this is an audit of observed working versions, **not certification of one immutable release candidate**. The later dist/index.html SHA-256 was `A889A3F5EADA69FC57AC64492A6B29E0AF4635FB1BB0BEFCDDAF8C627C4E5224`.
- A development Fast Refresh failure produced a blank screen with `Start` reading undefined `progress.k`. It coincided with external edits and context invalidation; it is excluded from confirmed production defects. The production navigation sequence did not reproduce it. Logs returned no production-origin errors in the final filtered query; that is not exhaustive error coverage.
- Source checks and disposable automated probes support the data findings. The probes execute the real backup module with fake storage adapters; they do not test IndexedDB transactions, encryption, or actual user data. Run `node tools/qa-backup-audit.mjs`. Output: [backup-probes.json](backup-probes.json).

## Overall quality scorecard

Scores apply only to the observed scope and are provisional. No aggregate score is calculated because material categories are untested.

| Category | Score / 10 | Evidence and limitation |
|---|---:|---|
| Art direction | 6 | Warm cream/sage interiors and painterly foliage form a recognizable home; outdoor highlights and texture detail compete for attention. Only sampled lighting conditions. |
| Branding | 6 | Cottage language, handwritten headings and quiet menus support the setting; identity changed during testing, so the latest logo has not had a complete review. |
| Theme consistency | 7 | Domestic activities, garden, pond and restrained menus fit the intended refuge. The art-direction document conflicts with the current creative brief. |
| UI design | 6 | Readable desktop controls; a large goals block dominates narrow room views, and start-menu search misses available pages. |
| User experience | 5 | Room travel and the pond exit are understandable; settings are unavailable during expensive initial preparation, and search gives a false negative. |
| Gameplay | Unverified | Exploration and one seating loop sampled. Cooking, sustained pet play, progression balance and retention require full sessions. |
| Feature reliability | 4 | Backup/restore has reproduced destructive and partial-application behavior; room access alone does not establish activity reliability. |
| Animation and game feel | 6 | Walking arrivals and pond camera transition were observed; weight, held-object handling and simultaneous-input behavior remain unverified. |
| Audio | Unverified | Volume controls/source exist; no listening or mixing assessment was completed. Music is intentionally outside this game's direction. |
| Graphics and rendering | 6 | Rooms and garden render with consistent warm materials; sampled images show low edge/material separation in bright areas. No night/rain or GPU-tier comparison. |
| Performance | Unverified | Counter readings and loading observations are insufficient for a representative benchmark. |
| Accessibility | 5 | Remapping UI, motion options, semantic buttons and sliders were inspected; no complete keyboard-only, screen-reader, contrast or touch audit. |
| Commercial polish | 4 | Broad activity surface, but backup defects, incomplete test coverage and unresolved first-load friction prevent release approval. |

## First-time player experience

The game prepares the house before showing the start menu. Start then requests a body choice and offers skin choices. Entry presents movement instructions and three starter goals. The route from porch to hall is discoverable through named object buttons, and the Gameplay page offers travel to rooms.

Object activation can require a walk before the activity opens. Initial recipe/pond attempts were inconclusive during travel. A later pond attempt completed normally; the apparent delay is **not** recorded as a broken pond interaction. The recipe and handheld workflows were not completed and remain unverified.

## Visual and creative direction assessment

The observed intent is a soft, illustrated 3D home with domestic props, vivid foliage and warm light. Preserve that direction. Do not use the older realism document to justify replacing the painterly world or removing the pets.

Two creative suggestions require visual comparison before implementation:

1. **Improve value separation in bright scenes.** In the garden, yellow foliage, grass highlights and bright water compete with the path and activity objects. In the bathroom, cream fixtures and pale tiles lose some silhouette separation. Compare small reductions in direct-light exposure/bloom and strengthen local contact shading around fixtures. Acceptance: the path, pond edge and bath silhouette remain readable in sunset, morning and night at Low and Medium. This is a visual recommendation, not a measured lighting defect.
2. **Reduce narrow-screen HUD occupation.** The three-goal block occupies a large portion of the upper room view at the default narrow viewport. Consider showing only the current goal and expanding the others on demand. Preserve player control of HUD visibility. Validate on actual touch hardware before changing the mobile layout.

![Narrow living-room view](evidence/living-narrow.jpg)

![Bathroom at desktop size](evidence/bathroom-desktop.jpg)

## Branding and theme consistency

The short menu labels, neutral settings surface and domestic vocabulary support the game's atmosphere. Typography and the title treatment changed outside this audit while it was running; the later screenshots show the newer fonts, while initial kitchen/garden inspection used the earlier treatment. A final branding sign-off must use a fixed build. The art-direction conflict is QA-006.

## Feature functionality matrix

Only problem, partial and unverified groups are listed; routine successful checks are consolidated in the coverage description.

| Feature group | Status | Remaining gap or finding |
|---|---|---|
| Backup/export/import | FAIL | QA-001–003; export clicked and resulting JSON inspected; restore tested with isolated adapters only. |
| Settings search | PARTIALLY_WORKING | QA-004; weather found during gameplay but omitted on the start screen. |
| First-load controls | PARTIALLY_WORKING | QA-005; quality/settings cannot be reached while the full world is being prepared. |
| Navigation, menus, goals, persistence | PARTIALLY_WORKING | Room routes, pond completion and custom-goal reload exercised; broad edge-case coverage remains incomplete. |
| Cooking, garden growth, washing, cleaning, clothing, decorating, photos, diary editor, focus, books, window, worry bowl | UNVERIFIED | Entry points/source sampled; complete workflows, persistence and cross-feature behavior not validated. |
| Pets and birds | UNVERIFIED | Kitten and named interaction controls observed; care, customization, fetching and multi-pet behavior not exercised. |
| Handheld games, TV, exercise, lookout/clearing | UNVERIFIED | Discovered controls; no complete activity loops. |
| Sound, fullscreen, pointer lock, no-WebGL recovery | UNVERIFIED | Settings or handling code inspected; native behavior not fully validated. |
| Offline launch/update and context recovery | UNVERIFIED | Service worker/build source inspected; disconnected cold launch, old-cache upgrade and context loss not tested. |
| Multiplayer/account/cloud sync | NOT_APPLICABLE | Outside the stated local, private single-player product. |

## Detailed bug reports

### QA-001 — Import deletes unrelated empty diaries

- **Category / severity / verification:** data integrity / **critical** / verified by isolated execution of actual restore code.
- **Location:** any diary or full-backup import. **Files:** `src/services/backup.js:100`.
- **Description and actual behavior:** restore identifies any existing empty diary with equal creation/update timestamps as disposable, even when it is a deliberately created and named diary. Importing an unrelated diary schedules its deletion.
- **Expected:** a merge preserves unrelated local diaries unless deletion was explicitly requested.
- **Reproduce:** create an intentional empty diary; import a valid backup containing a different diary. Automated fixture uses `my-intentional-empty-diary`; the deletion adapter receives that ID.
- **Evidence:** `backup-probes.json`, QA-001; no visual evidence needed for the storage operation.
- **Root cause:** timestamp equality and empty contents are used as a substitute for a reliable seeded-diary identity.
- **Player impact:** loss of diary organization/title and unexpected changes during a supposedly additive import.
- **Fix / effort:** remove implicit deletion, or use an explicit seed marker and restrict cleanup to that exact seed. Small change, with regression coverage.
- **Acceptance:** importing a diary or full backup preserves unrelated user-created empty diaries, renamed seed diaries and their metadata. Seed cleanup, if retained, affects only a known untouched seed.

### QA-002 — Full backups omit saved progress and preferences

- **Category / severity / verification:** persistence / **high** / source verified and exported JSON inspected; complete cross-device round trip unverified.
- **Location:** Save a backup. **Files:** `src/services/backup.js:38`, `src/services/goals.js`, `src/components/Focus.jsx:24`, `src/services/options.js`, `src/app/App.jsx`.
- **Description and actual:** the full export contains diaries, images and selected room records. It does not export private `goals` or `focus-tasks` records, or local settings/progress such as garden state, options, keybindings and pet preferences.
- **Expected:** recovery preserves durable player-created progress, or the UI explicitly describes and obtains agreement to a narrower export. The present recovery guidance does not disclose these omissions.
- **Reproduce:** create a custom goal/focus task and change garden/settings; export a full backup; inspect its fields. On a clean profile these omitted records have no import path.
- **Evidence:** downloaded `chelleberry-cottage-backup-2026-12-27.json` inspected locally; exporter field enumeration. Personal content is not copied into this report.
- **Root cause:** exporter enumerates only selected stores/keys rather than an explicit durable-state manifest.
- **Player impact:** migration or recovery silently loses routines and configuration even though the export reports success.
- **Fix / effort:** define a versioned list of durable state, export personal records through existing authorized storage APIs, validate/import them, and document any intentional exclusions. Medium.
- **Acceptance:** a clean-profile export/import fixture recovers goals, focus tasks, garden and supported preferences as well as diaries/photos; older backups remain supported; ephemeral worries/window text stay excluded.

### QA-003 — Invalid backups can be partially applied

- **Category / severity / verification:** reliability/data integrity / **high** / verified by isolated execution.
- **Location:** Restore. **Files:** `src/services/backup.js:64`, `src/services/backup.js:82`.
- **Description and actual:** the reader accepts a backup whose `diaries` is an array but whose nested `entries` is an object. Restore writes diary records and then fails with `list is not iterable`. The probe records both diary writes before the exception.
- **Expected:** reject malformed input before altering stored state; a failed restore leaves the existing house intact.
- **Reproduce:** use a valid format/version, a valid first diary and a second diary with `entries: {}`; call reader then restore. This was tested only with disposable adapters.
- **Evidence:** `backup-probes.json`, QA-003; no screenshot applicable.
- **Root cause:** shallow validation plus incremental commits without all-or-nothing application.
- **Player impact:** an error notification can hide partial import and make repeated recovery unpredictable.
- **Fix / effort:** validate every nested record/type and size first; prepare all writes before committing them as an atomic storage operation where possible, with a defined recovery strategy across stores. Medium.
- **Acceptance:** malformed nested entries, dates, image data and room records fail before any mutation; an injected write failure leaves original data recoverable; valid older backups still import.

### QA-004 — Start-screen search omits available settings pages

- **Category / severity / verification:** UX/functionality / **medium** / browser and source verified.
- **Location:** start screen → Settings → Find a setting. **File:** `src/components/Settings.jsx:94`.
- **Actual:** typing `weather` reports “Nothing by that name” while Time and weather remains in the navigation.
- **Expected:** search includes the available weather controls regardless of where Settings was opened.
- **Reproduce:** exit to start; open Settings; search `weather`. Gameplay-menu search does find the nested weather page.
- **Evidence:** [weather-search.jpg](evidence/weather-search.jpg).
- **Root cause:** search flattens only `more` items with `kids`, dropping standalone `more` nodes such as the start screen's day/goals pages.
- **Player impact:** a player is told an available control does not exist.
- **Fix / effort:** search `more.flatMap(t => t.kids ?? [t])`, with appropriate filtering and unique identities. Small.
- **Acceptance:** `weather` and `time` find Time and weather from start and gameplay; standalone extra pages participate in search; no duplicate results.

### QA-005 — Initial preparation blocks access to quality and recovery controls

- **Category / severity / verification:** onboarding/performance UX / **medium** / browser and source verified; hardware-general performance impact unverified.
- **Location:** fresh load. **Files:** `src/components/Start.jsx:32`, `src/components/Start.jsx:40`, `src/app/WorldProvider.jsx`.
- **Actual:** only a progress display is available until the entire house has been prepared. The first local production preparation occupied multiple observation intervals; no quality selection was reachable during it.
- **Expected:** a slow device can choose a lighter preset or receive a meaningful recovery action without first completing the expensive build.
- **Reproduce:** load a fresh origin and inspect the interface before readiness; try to reach graphics settings. Do not interpret this audit's loading duration as a hardware benchmark.
- **Evidence:** loading tree/progress captures in the audit session; early return in Start. No additional screenshot needed.
- **Root cause:** the full settings/start UI is gated behind `world.whole`.
- **Player impact:** players whose device needs a lighter preset cannot select it at the time it is most useful.
- **Fix / effort:** offer a small pre-build quality selector and clear retry/failure state, reusing existing presets; avoid creating a second settings system. Medium.
- **Acceptance:** a fresh low-tier-device session can select Low/Lightest before world construction; progress and failures remain visible; selection persists; initialization is not duplicated.

### QA-006 — Creative direction documents contradict the current game

- **Category / severity / verification:** production/creative consistency / **low** / source verified.
- **Location:** art and handoff guidance. **Files:** `docs/ART_DIRECTION.md`, `HANDOFF.md`.
- **Actual:** ART_DIRECTION requests realism rather than cartoon rendering and forbids animals; the current brief requests soft anime-like 3D and deliberately includes pets with off switches.
- **Expected:** one current creative specification that preserves the user's accepted direction.
- **Reproduce:** compare those two documents and the implemented pet controls.
- **Evidence:** document text; no screenshot needed.
- **Root cause:** earlier direction was retained without a clear superseded label.
- **Player impact:** future contributors can introduce conflicting assets or remove intended content, undermining consistency.
- **Fix / effort:** reconcile the art document with the accepted brief and mark superseded guidance. Small; no game redesign needed.
- **Acceptance:** current palette, illustration style, lighting and permitted pets/body match across contributor guidance; remaining decisions are explicitly identified.

## Performance and rendering assessment

The built-in counter showed approximately 55 in sampled kitchen/garden views, 28 while resting in the pond, 46 in a later narrow living-room view and 27 in a later bathroom view. These are **individual displayed samples**, not averages, frame-time distributions or proof of a bottleneck. Source deliberately reduces cadence during inactivity and focus loss; the in-app test host and automatic quality adjustment further confound comparison.

No GPU timing, CPU profile, draw-call/triangle measurement, memory-leak run or hardware-tier benchmark was completed. Do not lower scene quality based on these counter samples. First capture comparable moving/idle frame-time traces on a fixed build, disable automatic variation only for measurement, and compare automatic mode separately. The build's large-chunk warning is a profiling lead, not evidence that lucide icons alone caused the bundle size.

The material/detail observations above are limited to sampled bright scenes. No confirmed z-fighting, UV seam, shadow-acne or clipping finding is asserted from untested views.

## Accessibility assessment

Controls expose meaningful names, switches, sliders and keybinding buttons. Narrow settings at 360×640 used a scrolling layout. The narrow viewport was a desktop pointer environment, not a real touch-device test. A keyboard Tab probe reached the document body after the last dialog control and then returned to the dialog input; this alone does not establish a focus-escape bug.

Remaining release checks: complete keyboard-only movement/activities, remapping conflicts, screen-reader dialogue order, touch target and joystick behavior, reduced-motion effects across activities, quantified text contrast, and flashing/color-only information. No hearing-accessibility judgment is possible without audio review. Do not infer full accessibility from control existence.

## Missing features and incomplete implementations

No new gameplay system is justified by this audit. Multiplayer, accounts, cloud sync and music are not required. Points/progress meters mentioned as later work in the handoff are a future request, not a confirmed defect in the current scope.

The release gaps are incomplete recovery coverage and insufficient verified activity/device coverage. The advertised feature surface is much broader than the audited workflows. Maintain a compact workflow checklist for the existing systems before adding more activities.

## Unnecessary or over-engineered features

There is insufficient measured evidence to recommend removing a subsystem or rewriting the world. Search should reuse the existing page definitions, and backup should use an explicit state inventory. Avoid new dependencies or a framework rewrite for these fixes.

## Commercial readiness and prioritized roadmap

**Not ready for release approval.** The demonstrated restore semantics are incompatible with dependable local personal-data recovery. Visual work should follow data reliability and a repeatable release-candidate test run.

| Priority | Action | Gate |
|---|---|---|
| P0 | Fix QA-001 and add restore regression cases | Import never deletes an unrelated diary. |
| P1 | Fix QA-002–003 | Complete documented recovery; invalid/failed import does not partially alter data. |
| P1 | Freeze one build and complete core activity/storage/offline smoke coverage | Cooking, diary writing, garden, pet care, handheld, save/reload and offline recovery tested on that exact artifact. |
| P2 | Fix QA-004–005 and reconcile QA-006 | Search consistent; lighter startup path available; current creative guidance agreed. |
| P3 | Compare lighting/HUD suggestions against the fixed baseline | Preserve illustrated identity; demonstrate improved readability. |
| P4 | Reassess additional progression only after existing loops are reliable | No new system required to resolve this audit. |

## Testing coverage and limitations

- Automated: production build; two isolated restore probes; source/export-schema comparison. No dependencies installed. The probes intentionally demonstrate existing defects and exit successfully when the current defects reproduce; they are audit probes, not a passing regression suite for a corrected implementation.
- Browser interaction: first-session onboarding, room travel, settings navigation/search, mouse-look preference, FPS option, pond entry/exit, backup download, custom-goal creation and reload persistence. No destructive operation was performed on real browser data.
- Viewports: 1280×720, 360×640 and the host's approximately 468×533 default. Other requested sizes, high-DPI/ultrawide and actual orientation changes are unverified.
- Browser compatibility: Chrome, Edge, Firefox and Safari were not separately exercised. Chromium host results do not certify those browsers. No real phone, slow GPU or desktop wrapper test.
- Edge cases not completed: rapid inputs, held multi-key combinations, corrupted live saves, disk quota exhaustion, offline interruption, browser context loss, old-save migration and long-duration leakage.
- Audio and sustained gameplay enjoyment/retention were not evaluated. No claim of exhaustive feature completion or commercial benchmark parity is made.
- The game tree was changing outside this task, including a later production build. Repeat targeted regression against one frozen candidate after fixes. No fixes, creative changes, commits or publication were performed by this audit.

Audit artifacts added: this report, three evidence JPEGs, `backup-probes.json`, and `tools/qa-backup-audit.mjs`. A disposable custom goal named `QA persistence marker` and exported backup were created at the test origin. The preview server used for the audit was stopped afterward.
