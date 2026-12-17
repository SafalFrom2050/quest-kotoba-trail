# Validation notes

## Guardian magic · 2026-12-17

- `npm run check` and all 119 Node tests passed. The 11 spell tests cover
  existing saves, reward selection, pausing and recharge, each ability on a
  different trail, classic movement past a shrine, and the practice course.
- `npm run smoke` cleared all six campaign guardians by keyboard in Chrome.
  It checked the reward displayed on each victory screen, the power carried
  into each subsequent world, and a saved combination of Shiro’s charm and
  Akane’s power after a reload.
- `npm run check:powers` cast all six spells in [Spirit Grove](screenshots/spirit-grove.jpg)
  using Chrome touch emulation at 390 × 844. The test switched powers from
  the field guide, returned to the title and verified that the QA save had
  not changed. A separate browser profile loaded a save with prior wins and
  no power preference. The test checked the locked cards, cooldown and
  keyboard shortcuts. A classic run crossed all six islands on ice with
  reduced motion enabled and returned to [the power selector](screenshots/powers.jpg).
- `npm run build` created the single-file game. `npm run check:offline`
  exercised Crane Wings and Ice Bridge in addition to the campaign, duel
  and classic checks, with the Chrome context offline.
- Mobile input was emulated in Chrome. No physical phone was used.

## Guardian battles · 2026-12-17

- The syntax check and all 108 Node tests passed. Each guardian uses its
  trail’s three lessons in order. Tests cover shuffled answers, multi-step
  routes, clue scoring, counters, revival, missed beats, retreat, one-time
  victory points, save migration and custom packs.
- The Chrome campaign went through 18 shrines, all six battles and the
  six charm unlocks. It left and re-entered Sumi’s arena, retried an
  incorrect answer, enabled timing assist against Nami and Raika and
  checked the selected charm after reloading.
- The separate touch run completed all six practice fights in 3D at
  390 × 844 and in classic mode at 320 × 568. It timed the waves and
  drum hits manually and checked that practice left the campaign save
  unchanged. Both viewports used Chrome touch emulation.
- Measured the battle text and controls in 14 viewport sizes from
  320 × 568 to 1920 × 1080. No overlaps or text overflow were detected
  in the tested prompts, targets, controls or results. Physical devices
  were outside this check.
- The standalone Chrome check opened the game with networking disabled
  and collected a phrase in Akane’s arena. Portraits are bundled with
  the game. See [the six guardians](screenshots/guardians.jpg) and
  [Sumi’s grove](screenshots/guardian-duel.jpg).

## Six trails · 2026-12-17

- `npm run check` and all 97 Node tests passed. The movement tests take
  Quest from spawn to the finish with all four new challenges completed
  in both 3D and classic mode. Additional cases cover missed markers,
  one-time scoring, taiko timing, save upgrades, scarf unlocks and
  custom practice on all six maps.
- The headless Chrome campaign cleared 18 lesson shrines across six worlds
  using keyboard controls. A second run earned Harvest, Snowbell, Golden Koi
  and Taiko, checked the stamp filter, equipped Ember and Jade, and verified
  the saved outfit and discoveries after a reload. The mill and Sentence
  Bridge stamps have separate movement tests.
- Checked 66 sets of answer labels at five viewport sizes and 51 lantern
  puzzles at eight sizes, including 320 × 568 and 568 × 320. No measured
  text overflow or overlap. The mobile controls were tested in Chrome’s
  emulated 390 × 844 touch viewport. Physical phones were not tested.
- `npm run build` produced the standalone file. Chrome with networking
  disabled opened the file, completed the first shrine and its three
  questions, solved Lantern Leap, switched outfits, filtered the guide,
  entered the sea lesson, reached the first shrine of each new trail, and
  loaded classic mode. No external requests were observed.
- Screenshots from the local game show [Trail Select](screenshots/trails.jpg)
  and [Starfall Festival](screenshots/starfall-festival.jpg).

## Kotoba Trail 3D · 2026-12-17

The release checks covered the Three.js edition and classic mode.
Earlier sections describe historical builds.

- `npm run check` passed. All 80 Node tests passed, including every 3D route
  from spawn, Foxfire, steering and respawning, the mill lift and loft stamp,
  and the four paper tiles, bridge and stamp. Six tests cover the new fox rig,
  the 33 example puzzles, custom text, star migration, retries and scarf unlocks.
  Five gate tests cover each lane in all six answer orders, late steering,
  cancelling the approach, missing the ring and scoring once in midair.
  Five lantern tests cover all 33 examples with three shuffles each, empty
  jumps, wrong guesses, repeated phrases, buffered jumps and the bridge.
- `npm run smoke` used a disposable Chrome profile with QA storage. The run
  cleared all nine shrines by jumping through answer gates, tested a wrong
  answer and retry, switched hint language, paused, restarted, opened the
  field guide, played an imported example pack and reloaded the nine saved
  campaign discoveries. It also tested music initialization, the master
  toggle, reduced motion, classic mode and emulated touch input. It exercised
  petting the fox, jumping into a wrong word, asking for a hint, completing
  the lantern puzzle, collecting three stars without duplicating points, unlocking Jade
  and reloading with the new scarf. Custom pack stars stayed separate.
- `npm run check:offline` opened the standalone HTML with networking disabled.
  The test reached the first lesson, petted Quest, completed the puzzle and
  all three gate runs, changed the scarf and entered classic mode. No external
  requests were made.
- In a separate Chrome run with reduced motion, a scripted route collected
  four Sunset Shrine tiles, left and reopened the lantern course, jumped
  through all four phrases, built the bridge and collected the stamp.
  This check used the engine to resolve the first shrine.
- Checked prompts, lantern labels and partially filled sentences for all
  33 examples at 1366 × 768, 1280 × 720, 1024 × 768, 844 × 390, 667 × 375,
  568 × 320, 390 × 844 and 320 × 568. See [Lantern leap](screenshots/lantern-leap.jpg)
  and [mobile play](screenshots/lantern-phone.jpg).
- [Title](screenshots/fox-title.jpg), [Ricefield Trail](screenshots/fox-ricefield.jpg)
  and [mobile layout](screenshots/fox-mobile.jpg) are browser captures.
  See also the [new scroll](screenshots/shrine-scroll.jpg),
  [gate run](screenshots/answer-gates.jpg),
  [three-star reward](screenshots/gate-reward.jpg) and
  [phone course](screenshots/phone-course.jpg).
- Checked all 39 built-in questions for overlapping or clipped gate labels
  at 1366 × 768, 1024 × 768, 390 × 844, 320 × 568 and 844 × 390.
- Mobile checks used a 390 × 844 emulated touch viewport. Physical mobile
  devices and non-Chromium browsers remain untested.

## Sentence Bridge — 2026-11-17

- All 55 Node tests and source syntax checks passed. Added checks cover
  collection from the spawn, refusing incomplete or incorrectly ordered tiles,
  walking across the built deck, the original jump across the gap, respawning,
  and keeping both stamps when reloading.
- In browser QA, Quest collected all four tiles using normal controls. The
  bridge sign correctly reported a missing tile. A wrong ordering showed the
  optional English and Nepalish hints, and the tile could be removed and
  reordered. Keyboard build and walk controls reached the stamp; it persisted
  after reload without changing campaign shrine or lesson progress.
- The builder was checked at a 390px viewport with all four tiles visible
  and no horizontal overflow. No physical phone was tested.
- Collision code and the existing route geometry were kept. The optional
  deck uses the existing static bridge collision path; custom packs don't
  include the campaign-only puzzle.

## The Broken Waterwheel — 2026-11-17

- All 47 Node tests and source syntax checks passed. The added checks cover
  first-contact landing, spring boosts, one-way moving-platform landings,
  stepping and jumping off the lift, its ascent/descent and pause behavior, and
  dashing across all nine unlocked campaign bridges.
- Browser QA used normal controls to walk to the mill keeper, try the wrong
  tool, switch between English and Nepalish hints, repair the wheel, ride
  the lift, and jump to the loft. The Mill Stamp survived a reload; campaign
  shrine and practice counts stayed unchanged. The puzzle also fit at a 390px
  viewport with both tool buttons visible. Physical phones were not tested.
- Player speed, jump strength, dash timing, and campaign platform geometry
  were kept. Tests confirmed that Windmill Village is completable without
  the repair and that custom packs do not get campaign-specific content.

## Custom lesson packs — 2026-10-23

- All source syntax checks and 36 Node tests passed. New checks cover bounded
  packet parsing, versions, required fields, answer indices, duplicate choices,
  unknown-field removal, unique IDs, revision history, map/bridge remapping,
  serialized saves, quota failures, recoverable removal, and backup restoration.
- Local browser QA generated and copied a prompt with N4, grammar, a custom
  topic, and Nepalish selected. Invalid packets showed field errors and produced
  a repair prompt. The sample opened a 153-field editable preview; edited text
  was saved to real IndexedDB and remained after a reload.
- A deliberate wrong answer, retry, and correct answer were recorded separately.
  A custom trail launched, its first shrine opened the imported lesson, and
  solving it updated the HUD to 1/3 and opened the lesson bridge. Node checks
  covered all three remapped gates and single victory emission on every map.
- A real browser download contained the custom pack and its three recorded
  attempts. The JSON file was imported through the file chooser into an empty
  library on another local origin; all three attempts and the discovery returned.
- Editing a saved pack created revision 2 with fresh practice. Recoverable
  removal and restoration worked. Optional Nepalish notes displayed when
  supplied; English-only lessons explained their fallback and used English
  language attributes.
- Mobile library, lesson, and editable-preview widths were inspected at 390px
  and 320px. No horizontal overflow was observed. Desktop flows were also
  inspected. Physical phones and a manual complete run of every map were not
  tested.
- The built-in field guide still contained all 13 original lessons with zero
  discoveries and zero attempts after custom study. No browser warnings or
  errors were observed. QA used separate localStorage and IndexedDB namespaces.

## Learning hint language — 2026-10-23

- JavaScript syntax checks and all 18 Node tests passed. New checks cover old-save
  migration, both saved language choices, invalid settings, blocked browser
  storage, and complete translations for every memory note and practice hint.
- Local browser QA confirmed English on first load, switching both directions,
  persistence after reload, and immediate updates to lesson notes, revealed hints,
  question support, and desktop field notes.
- Enter and Space on the language switch preserve the current lesson/question.
  Changing language after answering retains feedback, disabled answer choices,
  and the recorded attempt. The QA field guide still showed exactly one attempt
  and one discovery after switching and reloading.
- Layouts were inspected at 1280px desktop and 390px/320px mobile CSS widths.
  The mobile pages and lesson dialog had no horizontal overflow at those sizes.
- No browser warnings or errors were observed in the exercised flows. QA used
  `?qa=1` and its separate storage namespace. Physical phones were not tested.
## Standalone publication — 2026-10-23

Checked the standalone copy using Node.js 24.2.0:

- `npm run check` and the local server syntax check passed.
- All 14 focused Node tests passed.
- The local HTTP server returned 200 and nonempty responses for 14 routes:
  the entry page, both stylesheets, all ten source modules, and the sprite atlas.
- The public copy contains only the game, tests, documentation, and screenshots.
  Internal character-service IDs and personal learner history were removed.
- The bundled character atlas still matches the SHA256 in `assets/README.md`.

This pass checked source, logic, and local HTTP serving. Browser interactions,
physical audio output, and phone performance were not rechecked. Historical
browser and scene-render checks are documented below.

## Original implementation — 2026-10-13

Checked on 2026-10-13 using Node.js 24.19.0 and the Codex in-app browser.

## Source and logic checks

- All eight source modules and the local server passed JavaScript syntax checks.
- All 14 focused Node checks passed: landing, double jump limits, coyote time,
  dash cooldown, one-way platforms, spring pads, corrupt or unavailable storage,
  supported-practice records, isolated QA storage, lesson/question integrity,
  safe shrine geometry, locked portals and single victory emission, and fall
  respawn with solved bridges retained.
- The language pack was reviewed for kanji readings, long vowels, particles,
  the transitive/intransitive repair pairs, and grammar scope. Purpose use of
  `ために` is explicitly qualified; `により` questions use a displayed context.
- The character atlas matches the original Quest source SHA256 recorded in
  `assets/README.md`. Frame rectangles and alpha bounds were inspected before
  integrating it into Canvas.

## Browser checks

The local server returned HTTP 200. The browser loaded the sprite and ES modules
without console errors during the exercised flows.

- **1280 × 900:** title, world selection, forest movement and spring boost,
  spark collection, nearby shrine interaction, full Japanese lesson, wrong
  answer explanation, fresh retry question, correct reward, 1/3 shrine update,
  pause menu, grammar filtering, and a workplace grammar practice question.
- **390 × 844:** title and workshop start, held on-screen movement, jump and
  dash buttons, field guide, and a full grammar lesson. Document width equaled
  viewport width. Touch buttons measured 56px high; the lesson stayed inside
  the viewport and could scroll.
- Music shortcut, SFX and FX controls updated independently. Browser audio
  initialization produced no console errors; physical speaker output was not
  measured. An installed Japanese voice exposed the optional Listen control.
- Practice persisted across reload. Export produced valid JSON with the exact
  three exercised answer attempts, including the deliberate wrong answer.
  The export identified itself as `automated-qa` and used a storage namespace
  separate from normal player practice.

The portal and respawn logic were exercised in focused Node checks. The browser
checks covered representative gameplay and lesson flows, not a manual complete
run of all three routes. Mobile checks used a responsive browser viewport;
physical phone performance and multitouch were not measured.

## Screenshots

- [Desktop title](screenshots/title-desktop.png)
- [Desktop gameplay](screenshots/gameplay-desktop.png)
- [Desktop kanji lesson](screenshots/lesson-desktop.png)
- [Desktop grammar lesson](screenshots/grammar-desktop.png)
- [Mobile title](screenshots/title-mobile.png)
- [Mobile gameplay](screenshots/gameplay-mobile.png)
- [Mobile grammar lesson](screenshots/lesson-mobile.png)

These are captures of the running application, not concept mockups.

## Countryside revision — 2026-10-13

The revised direction combines Japanese rice terraces, timber village houses
and shrine frames with fantasy cottages, windmills and a working waterwheel.
The interface now uses warm paper and meadow colors. Stable world IDs, route
geometry, controls, practice storage and the lesson pack are retained.

Selective props use actual XYZ meshes, face culling, depth sorting and directional
lighting through Canvas. Raised-platform front faces use an oblique projection
so their horizontal top edges match the existing collision surfaces. Background
props use orthographic projection with a small change in angle as the camera moves.
Decorative rotations and drifting details freeze when effects/motion are reduced.

All source modules passed syntax checks. Three complete scenes were exported
from the production GameEngine using a native Canvas context and the original
Quest atlas; the exports were inspected for character placement, prop depth and
Japanese shrine labels. These exports are scene renders, not browser screenshots.

Browser preview control was blocked by a URL security rule while selecting the
existing tab. The revised interface and live browser interaction could not be
rechecked in this pass. The earlier browser checks above describe the first
version. The 14 logic checks were not rerun for this visual revision.

- [Ricefield Trail scene](screenshots/countryside-wordwood-v002.png)
- [Windmill Village scene](screenshots/countryside-workshop-v002.png)
- [Sunset Shrine scene](screenshots/countryside-sky-v002.png)
