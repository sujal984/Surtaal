# Virtual Instrument Studio • Story & Music Play-Along

Use this prompt after the Virtual Instrument Studio master prompt. Implement this feature in the same repository. Keep the existing free-play, practice and Duo experiences intact. Reuse their instrument definitions, sound engine, input handling, geometry, accessibility settings and visual feedback. Inspect the actual implementation first. If the studio is still being built, integrate these requirements into its plan.

## 1. What the player should experience

Add **Play Along** beside Play and Practice. Let a player choose a story or a piece of music, pick tabla or another available instrument, follow on-screen cues or improvise, and save a performance. Make the instrument itself the main controller. A player should be able to perform an entire story on tabla alone, change instruments between chapters or add a second part over a previous take.

Build both of these journeys end to end.

- **Story.** Choose The Monsoon Train → Tabla → Guided. An illustrated station appears above the drums. A caption reads “A raindrop lands on the carriage roof.” A small outline appears on the dayan rim with the label “Na · J”. Tapping the rim or pressing J plays the stroke, creates a ripple at the strike position and reveals a droplet on the window. The story advances. A subsequent chapter offers a different instrument or the option to keep playing tabla.
- **Music.** Choose an imported track → Play with tabla → Free Jam. Start the backing track, play live, mark a difficult passage, loop it and record a take. Replay that take while playing harmonium or piano. Save both parts in one project. When an authored guide exists, also offer Follow Along with upcoming targets and timing feedback.

Treat these as implementation examples. Do not hard-code the story titles, cue positions or instrument names in shared UI components.

## 2. Library and navigation

Create a Play Along library with Stories, Music, My Projects and a persistent Continue action when a saved session exists. Show title, original artwork, duration or chapter count, difficulty, compatible instruments and available modes. Filter by instrument, duration, difficulty and guided availability. Include search, favorites, a queue with reorder and remove, and optional auto-advance. Never overlap two unrelated items. A separate Layer action deliberately combines takes within a project.

Use shareable routes for bundled content. Private projects and imported files stay on the device by default. Never put private filenames or audio in a public URL. If the library is empty, show a functional Import Audio action and the available text stories. Never show fake playable music cards.

## 3. Story mode

Ship three original interactive text stories with at least three distinct chapters each. Write complete short captions, meaningful choices, visual reactions and endings. Provide original layered SVG illustrations that work without narration. Use these briefs as starting points.

| Story | Chapter progression | Player interaction |
|---|---|---|
| The Monsoon Train | A dry station → rain on the carriage → arrival at a hillside village | Respond to a raindrop, a tunnel and the station signal. Let the player choose the window view. |
| The Lantern Festival | A paper workshop → a riverbank → lights on the water | Wake a lantern, send it downstream and illuminate the far bank. Let the player choose a lantern color. |
| The Lost Jungle Bell | A forest trail → a hidden bridge → a clearing | Reveal footprints, test the bridge and locate the missing bell. Offer two paths that rejoin at the ending. |

Design each chapter around a visual event, a short text cue, an optional player response and an outcome. Give every story a complete tabla-only path plus at least one alternate instrument path. Use a role such as light impact, deep impact or sustained glow to connect each story event to a compatible gesture. For a sustained visual on tabla, let a single hit start a fading glow. Never require a drum stroke to sustain like a violin.

- **Guided story** waits for the requested gesture. A different strike still plays and ripples. Give a gentle hint and allow retry or Skip. One event advances at most one chapter. Ignore held-key repeat.
- **Open story** lets the player improvise and use Next. Optional narration can run independently. Pause narration at authored interaction markers when waiting for a response.
- **Replay story** shows the saved choices and player performance together. Keep original interactions separate from automatic scene transitions.
- Show the chapter title, progress, current caption, next gesture and instrument switcher. Provide previous chapter, restart, pause, resume, captions and reduced motion. Save choices and the last completed checkpoint. Never require a microphone.
- Keep narration, illustration, optional ambient sound and instrument parts on independent controls. Use only supplied authorized audio. Text and illustration must remain fully playable without it.

## 4. Music mode

Support local file selection and drag-and-drop for user-provided audio. Validate type, decoding, duration and memory use. Explain unsupported files and offer another selection. Load a real waveform or an accurate duration timeline. Keep private audio local. Use only user-supplied or explicitly authorized library files for protected recordings. Do not scrape streaming services, recreate missing tracks or include commercial song examples.

Provide four clearly distinguished capabilities.

1. **Listen** plays the selected source. If supplied performance events exist, animate the correct instrument surfaces from those events. Audio alone can drive a level meter or waveform. Never invent exact bols or finger placements from volume peaks.
2. **Free Jam** accepts live playing over any supported imported track, with independent backing and instrument volumes. No score, guide or tempo analysis required.
3. **Follow Along** requires a verified cue map for the selected instrument. Show upcoming cues, the current target, its shortcut and the real playing area. Include beginner mode that pauses at targets and continuous mode that evaluates timing. Offer a guide editor for users to mark their own cues. Keep Free Jam available without a guide.
4. **Play the Part** lets the user mute an available isolated part and perform it live while the other supplied stems continue. For a single mixed file offer backing volume only. Never imply a clean instrument mute is available without separate stems.

Include play, pause, stop, scrub, restart, A–B loop, clear loop, previous/next item and a visual count-in. Offer adjustable playback speed where supported. State whether pitch is preserved. Derive guide positions from source time at the current playback rate. Keep speed changes independent of live instrument tuning. Do not display a BPM or beat grid as verified unless supplied or confirmed by the player.

## 5. Make the guidance visible on the instrument

Reuse the studio's existing keyboard map. For tabla preserve A for Ge, S for Ke, J for Na, K for Tin, L for Tun, D for Dha and F for Dhin. Resolve all displayed labels through the active bindings, including remaps and Duo presets.

| State | Feedback |
|---|---|
| Upcoming | Thin dashed outline at the intended zone and a readable shortcut. Silent. |
| Play now | Solid high-contrast ring with an action label. Both drum zones for a compound bol. |
| Player input | Immediate sound, actual contact ripple, highlighted physical part and pressed shortcut. |
| Correct | Brief check mark and scene response. Keep the instrument visible. |
| Early or late | Short timing message in continuous mode. Never delay live audio to match a cue. |
| Missed | Gentle retry in guided mode or continue in continuous mode. Do not count skipped cues as successes. |
| Recorded layer | Distinct subdued marker. Never trigger live scoring or another recording event. |

For Dha and Dhin accept a dedicated shortcut or the correct pair of independent hand inputs within the studio's compound window. Play both real strikes immediately. Consume each input once. Do not double-score a compound action. Show which hand is missing when useful. Keep prompt outlines, live ripples and replay markers visually distinct without relying solely on color.

Use the appropriate physical interaction on other instruments, including plucking guitar strings, depressing piano keys and striking drum kit pieces. Changing instruments should preserve the playhead. If the new instrument lacks a matching guide, offer Free Jam or return to the supported instrument. Never relabel tabla strokes as pitches.

## 6. Record, layer and replay

Implement a timeline containing the backing source, optional narration and independent user-performed instrument tracks. Let the player arm a track, record, stop, replay, mute, solo, rename, change volume, undo the last take and add another layer. Keep live Duo playing available. Make overdubbing possible on a phone with one visible instrument at a time.

Record the player's own event data with source time, instrument, articulation, contact ID, normalized surface coordinates, strength, expression, note release, tuning and preset version. Save timing and choices for untimed story interactions on a separate performance clock. Keep recorded events immutable during playback. Capture only live inputs on the armed track. Never record replay or guidance events into a new take.

Save projects locally in IndexedDB. Make local persistence of imported audio explicit and optional. If audio is not retained, ask for the matching file when reopening and preserve all saved takes. Provide project JSON export and import with schema validation, versioning and source references. Exclude backing audio from JSON. Provide an export of the player's own isolated performance when the sample rights and browser allow it. Report any unsupported export honestly.

## 7. Guide and story editor

Add a local editor so new content can be created without changing code.

- Story editor supports titles, chapters, captions, visual layers, optional narration, choices, target actions by instrument, success reactions and checkpoints. Include preview from the selected chapter.
- Music editor supports importing a source, seeking, dropping markers, assigning an action by clicking the instrument, editing timing tolerance, removing cues and previewing a section. Include an explicit Save Guide action.
- Store stable action IDs instead of literal keyboard characters. Validate unknown instrument actions, missing chapters, broken choices, unreachable endings, invalid times, out-of-range markers and incompatible assets. Reject malformed imports without overwriting an existing project.
- Store separate definitions for content, instrument arrangements and personal performances. One story can have several arrangements. One arrangement can have many user takes.

## 8. Playback reliability and layout

Use one shared transport with clear loading, ready, playing, waiting for input, paused, seeking, completed and error states. Keep recording as an independent armed or active state. Derive the position from the actual playback clock. Never advance it by counting rendered frames. On seek or loop, cancel stale scheduled events, release affected voices, reset cue matching and rebuild visible state. Handle speed changes, lost focus, device interruptions and route changes. Avoid stale audio after switching content.

On desktop place the scene or waveform above the large instrument, with a collapsible track mixer on the side. On mobile use a compact caption band, instrument stage, thumb-accessible transport and bottom sheet for editing. Do not let the timeline cover drumheads or steal multitouch. At 360 px keep both tabla heads and the active target visible together. Support keyboard navigation, readable captions, adjustable text, reduced motion and accessible play/pause controls. Preserve the original studio's Space and Escape behavior while the stage is focused. Do not hijack shortcuts while typing.

## 9. Completion tests

- Complete all three stories on tabla using keyboard alone and touch alone. Complete one through an alternate instrument path. Verify each ending and saved choice.
- Confirm the first raindrop responds to both J and a rim tap. A wrong strike still makes sound, keeps the chapter open and does not increment progress.
- Verify a recorded layer can animate both drums without advancing a waiting story.
- Import two authorized audio files, queue them, switch between them and confirm playback never overlaps unintentionally.
- Scratch-test an import without guide data. Free Jam must work and guided scoring must remain unavailable until a guide is saved.
- Seek across cues, loop the same section ten times and change speed. Confirm no duplicate triggers, stuck highlights or accumulated timing drift.
- Record tabla, overdub piano and replay both. Muting either track must leave the other intact. Reopen the project and verify alignment.
- Check remapped keys, simultaneous contacts, compound inputs, mobile rotation and a browser interruption. Confirm the original free-play and practice modes still pass.
- Run build, lint, type checks and available automated tests. Distinguish simulated playback tests from real device and listening tests. Document any missing assets or unverified behavior.

Deliver working code, the three playable stories, editor, local project storage, a control guide and an honest readiness checklist. If no authorized audio is available, complete the text stories, importer, editor and all independent features. Report the untested audio workflows. Do not ship fabricated playable examples.
