# Kotoba Trail · ことばの旅

The mountain wind scattered nine words. Guide Quest, a white fox courier,
through three mountain trails to return them. Run beneath the torii, leap
between islands, and jump through the answer to each Japanese question.

![Quest on the 3D Ricefield Trail](docs/screenshots/fox-ricefield.jpg)

## Play

Open **`release/Kotoba-Trail.html`** if you have the single-file edition.
Everything needed to play is inside that file. Open it in a browser with
WebGL 2 for the 3D world.

To play from the source checkout, run `npm start` with Node.js 18 or newer
and open [the local game](http://127.0.0.1:4280/). The runtime and fonts
are included. You can also serve this directory under a static site's subpath.

Choose **Start Journey** for the last trail you played, or **Trail Select**
to jump straight into any of the three worlds. **Field Guide** opens all 13
lessons. **My Lessons** lets you create your own adventure.

The original [public game](https://gamesp.xyz/quest-kotoba-trail/) is
deployed separately from this local edition.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Run forward or back | W / S or ↑ / ↓ | Drag the stick up or down |
| Steer | A / D or ← / → | Drag the stick left or right |
| Jump or double jump | Space once or twice | Arrow button |
| Dash | Shift or K | Lightning button |
| Interact | E | Tap the prompt |
| Aim at an answer gate | A / D, ← / → or 1–3 | Swipe sideways or tap a lane |
| Run and jump through a gate | Space or Enter | Swipe up or tap Run & jump |
| Reveal a clue | H | Tap Hint |
| Answer in Cards mode | 1 / 2 / 3 | Tap an answer |
| Continue | Enter | Tap Continue |
| Pet Quest in 3D | F | Tap the fox |
| Run to a lantern | A / D, ← / → or 1–5 | Tap a lantern or swipe sideways |
| Collect a phrase | Space or ↑ | Jump button or swipe up |
| Place a puzzle tile | 1–5 | Tap the tile |
| Pause | Escape | Pause button |
| Toggle music | M | Settings |
| Switch learning hints | Settings or the Hints button | Settings or the Hints button |

Chain **five sparks** to ignite Foxfire. For four seconds you attract nearby
sparks and can run through ink slimes. Outside Foxfire, dash through a slime,
stomp it, or steer around it. Pink springs lead to raised paths. Jump at the
gold chevrons to cross gaps. Falls return you to a checkpoint and preserve
restored shrines.

## Lantern leap

![Quest under the three paper lanterns](docs/screenshots/lantern-leap.jpg)

Open any lesson in the **Field Guide** or visit a shrine. Read an example
and choose **Sentence puzzle · Lantern leap**. The English meaning stays
above the bridge. Rebuild the Japanese example by jumping up to touch its
phrases in order. For “We discuss safety at the meeting,” collect **会議で**
first, then **安全について**, then **議論します。**

Tap a direction to run to the next lantern, or hold it to run freely.
You can press **Space** on the way to a chosen lantern and Quest will time
the leap. Walking beneath words is safe. A wrong jump leaves your earlier
phrases in place. Press **H** to light up the next word. On touchscreens,
[tap a lantern](docs/screenshots/lantern-phone.jpg) to run there and swipe
up on the bridge to jump. **Tiles** keeps the pieces you collected and lets
you finish with the original puzzle. Classic mode opens the tiles directly.

After the last jump, review the [whole sentence and reading](docs/screenshots/lantern-finish.jpg).
Choose **Replay** for a fresh shuffle or go straight to **Run the gates**.
At a shrine, solving the sentence and then answering a gate question correctly
gives you four seconds of Foxfire back on the trail.

## Run the gates

![Quest faces three answer gates](docs/screenshots/answer-gates.jpg)

At a shrine, read the scroll and choose **Run the gates**. Each of the three
arches carries an answer. Steer Quest into a lane, then press **Space** for
a running leap. You can also hold **W** to approach the jump line, stop
there to think, or use **S** to back up. Change lanes right up to takeoff.
The game records your answer when Quest flies through a ring.

A correct answer builds the bridge and doubles spark points for eight
seconds. Return to the trail or choose **Next star**. A wrong turn gives
you an explanation and a chance to try the same question with the signs
shuffled. Take as long as you like. You won't lose hearts here.

While aiming, **Esc** opens the scroll again and **Cards** switches to
the seated quiz. On a phone, [tap the sign or swipe to steer](docs/screenshots/phone-course.jpg)
and swipe up on the course to jump.

If WebGL 2 is unavailable, the classic side-scroller loads automatically.
To choose it explicitly, open [Classic mode](http://127.0.0.1:4280/?classic=1).
Move horizontally with A and D or the stick. Space jumps, Shift dashes and E
interacts.

## Scrolls and stars

![Quest helps with a shrine scroll](docs/screenshots/shrine-scroll.jpg)

- Use the arrows above an example to see the next sentence. **Listen** reads
  the selected example when the browser has a Japanese voice. Open **Field
  notes** for the full explanation.
- Each distinct correct question earns a star. Your collection has 39 stars
  across 13 scrolls. The game prioritizes questions whose stars are still dark.
  The practice log records these answers as supported practice.
- Open the **Field Guide** to change Quest’s scarf. The first three stars
  unlock Jade. Blossom, Twilight and Sunrise unlock at 9, 18 and 39 campaign
  stars. Personal packs save their own stars separately.
- Tap Quest on a scroll or the trail for a playful response. On the trail,
  try standing still for ten seconds and watch for a tiny paper butterfly.

## Three worlds

1. **Ricefield Trail** — 議, 論, and 関係 / 環境.
2. **Windmill Village** — 治す / 直す, 治る / 直る, and ～恐れがある.
3. **Sunset Shrine** — ～に基づいて, ～ために, and ～ように.

In **Windmill Village**, look for the **直す？** sign just past the first
shrine. Choose a tool to repair the waterwheel, jump onto the lift just behind you on the right, and hop to the
loft for the Mill Stamp. The stamp is saved in the field guide. You can skip
this side quest and still finish the trail.

In **Sunset Shrine**, collect four **paper tiles** before the first gap. Use
the spring or jump to reach the higher tiles, then check the **ように** sign.
Jump for the four phrases in order to build the bridge. Cross to the far
bank to earn the **Sentence Stamp**. Both stamps appear in the field guide
once collected.

The field guide adds 民, ～により, 実, and 米. Thirteen lessons include
Japanese, kana/romaji, meanings, English or Romanized Nepalish memory hooks, worked
sentences, and **39 contextual practice questions**. These are focused review lessons.

## Learning hint language

English is the default. Use **Settings** or the **Hints** button inside a lesson
to switch between English and Romanized Nepalish memory notes. This keeps your
current question and answers in place. Japanese text, readings and English
explanations stay available in both modes.

## Bring your own lessons

Open **My Lessons** on the title screen to create a personal lesson library.

1. Choose **Create a prompt**, set a JLPT level, focus, and topic, and copy the
   prompt into any AI chatbot. Nepalish memory notes are optional.
2. Paste the complete response under **Import & review**, or choose its JSON file.
   The importer checks the format and identifies fields that need fixing.
   **Copy repair prompt** gives your chatbot the specific corrections to make.
3. Review and edit the Japanese, readings, examples, memory notes, and answer
   keys, then choose **Save to My Lessons**.
4. Study individual lessons, or select some scenery and **Play pack**. The three
   imported lessons become the shrines and unlockable bridges of that trail.

Each pack contains **three lessons with three questions each**. Custom lessons
and practice are stored in this browser's IndexedDB, separately from the built-in
campaign. The game makes no AI API calls and requires no API key.

Use **Export lessons** to share a packet without personal progress. Use **Back up
my library** to export packs and practice history. Restore that file through
**Import & review**. Matching existing packs are kept unchanged. Browser data can
be cleared and does not automatically sync across devices, so keep a backup.

You can edit saved packs. Changed content starts a new practice revision while
earlier history remains in your backup. **Remove** is recoverable through **Show
removed packs**. English-only packs use English notes in either language mode,
with an explanation when a Nepalish note is unavailable.

Try the in-game example or download the [sample lesson packet](docs/examples/workplace-pack.json).
See the [packet format and library guide](docs/custom-lessons.md). Imported text
is displayed as text. Format validation does not verify Japanese accuracy.

## Art, music and effects

The trail and shrine screens share a rigged Three.js fox. Tapered strands
follow the curved surfaces of the coat and the tail bends in a vertex shader.
Jointed legs follow a contact and swing cycle. Each trail has its own foliage,
light and sky colours. GLSL animates the meadow, water, drifting petals, gate
seals, sunbeams and dash streaks. The camera follows the curved trail.
[See the title](docs/screenshots/fox-title.jpg) and
[phone layout](docs/screenshots/fox-mobile.jpg).

Web Audio synthesizes three original pentatonic scores with bells, plucked
tones, drum accents, wind and stereo echoes. Spark chimes follow the combo.
Music softens during lessons, and switching tabs pauses the run and mutes
sound. Music, effects and motion have separate controls. Reduced motion follows
the system preference. **Listen** uses an installed Japanese speech voice
when available.

## Progress

The browser stores campaign progress and preferences under
`quest-kotoba-trail.v1`. The field guide exports a JSON practice log.
Discoveries record supported practice after teaching. Storage belongs to
the browser profile and site. A downloaded file, a local server and a deployed
copy can each have separate saves. Use **Back up my library** before moving
your custom lessons.

## Development and checks

- `src/lessons.mjs` defines the tile puzzles and star rules. `src/lesson-ui.mjs` handles scrolls, challenge feedback and the live companion.
- `src/scene/` contains the Three.js camera, fox rig, scenery, shrines and shaders.
- `src/engine.mjs`, `src/physics.mjs` and `src/traverse.mjs` handle gameplay,
  collisions and the cross-trail dimension.
- `src/worlds.mjs` and `src/content.mjs` define the routes and practice material.
- `src/audio.mjs` synthesizes music and sound effects.
- `src/packs.mjs` and `src/library-*.mjs` handle custom lessons.
- `src/countryside.mjs`, `src/low-poly.mjs` and `src/sprites.mjs` support classic mode.

Run the syntax and simulation checks with `npm run check` and `npm test`.
For development tooling, run `npm ci`. Run `npm run vendor` to regenerate the
local runtime and fonts after dependency changes. Run `npm run build` to produce
the single-file game and `npm run check:offline` to verify it without a network.

For the campaign browser check, start the server with `npm start`, then run
`npm run smoke` in another terminal. The browser scripts use Chrome. Set
`CHROME_PATH` for a different Chromium executable and `TRAIL_URL` for another
local server. The `?qa=1` flag isolates test attempts from ordinary practice.
See [validation notes](docs/validation.md) for the test scope.

## Contribute

Japanese corrections, lesson ideas, accessibility improvements, and bug fixes
are welcome. See the [contribution guide](CONTRIBUTING.md) to get started or
[open an issue](https://github.com/SafalFrom2050/quest-kotoba-trail/issues/new).

## License

The game source code and tests are licensed under the [MIT License](LICENSE).
Quest artwork, including the [sprite atlas](assets/README.md) and
[screenshots](docs/screenshots/), is outside the MIT grant. The Japanese lesson
text and [example lesson pack](docs/examples/workplace-pack.json) are also
outside the grant.

The [art notes](docs/art-direction.md) include the original prompts and asset
paths. Three.js and the Nunito Sans and Averia Serif Libre fonts ship with
their respective license files in [assets/vendor](assets/vendor/).
