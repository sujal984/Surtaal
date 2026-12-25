# Virtual Instrument Studio • Development master prompt

Give this entire document to the coding agent in the project root. The first section defines the job. The remaining sections are the product specification, engineering requirements, verification plan and research notes.

## 01 / Assignment

Act as the lead product designer, front-end engineer, Web Audio engineer and QA engineer. Build a responsive browser studio for people who want to sit down and play instruments immediately. Start with tabla. Implement the full catalog below in stages, with an original instrument surface for each. Continue through implementation, testing and documentation. Do not finish at a plan, wireframe, marketing page or instrument picker.

Inspect the existing repository, project instructions, dependencies, design tokens, tests, sample files and rights metadata first. Preserve existing behavior. Use the existing stack where practical. For a fresh web project use Next.js App Router, React, strict TypeScript, SCSS modules, data-driven instrument definitions and Web Audio. Keep the engine client-side, separate from React rendering. No login, database, microphone, paid service or server round trip is required to play. Avoid additional libraries unless their benefit is demonstrable.

The interaction benchmark is [iPlayMusic virtual tabla](https://iplaymusic.com/percussion/online-virtual-tabla/). Study its published controls. Create original artwork, code, wording and layouts. Never extract its models or sounds. The twelve instruments and default mappings below are proposed product scope. The tabla shortcuts intentionally follow the reference for familiarity. The other controls are software conventions.

**Core promise.** Tap any playable part or press its mapped key. Hear that specific articulation, see exactly where it happened, see the matching key light up and learn what the sound is called. Two fingers must produce two independent responses. A visitor should understand this without opening instructions.

## 02 / First minute and screen design

1. Open directly on the tabla in Play mode. Show both drums in full, with the player-facing bass on the left. Display the short invitation “Tap a drum or press A or J”. Retire it after the first successful stroke. Keep one visible status line for loading, ready, muted or interrupted.
2. Use a compact top row with instrument switcher, favorites, Play / Practice, sound control and fullscreen. The central stage gets most of the viewport. Put the last stroke name between or just above the heads. Underneath, align the key legend with the corresponding hands. Keep a short live history with an option to hide it. Put advanced controls in a drawer.
3. Instrument library opens as a searchable sheet with original previews, family tabs, favorite state, recent instruments, keyboard support and load state. Selecting a card opens the instrument directly. Each instrument has a shareable route such as /play/tabla. Browser Back restores the previous selection. Preload only the chosen instrument.
4. Use warm paper, deep ink, brass accents and a restrained teal active state. Pair a readable humanist sans with tabular key labels. Use directional light, realistic textures, contact shadows and a consistent player viewpoint. Visualize tabla wood grain, tension straps, tuning blocks, metallic bayan, stitched rim, black patches and cloth rings. Make active areas legible on dark and light surfaces. Avoid emoji instruments, decorative dashboards and identical button grids.
5. Start with precisely layered SVG or original high-resolution instrument art plus matching vector masks. If adding a rotatable model, use named hit meshes and surface coordinates, a reset view and a static fallback. Reserve shell/background drags for camera control in Explore mode. Never steal head gestures. Keep a stable Play view.
6. At 360 px fit both heads side by side and arrange the pads in two rows. Offer a single-drum enlarged view with the other hand's pads retained. In landscape collapse nonessential chrome. Keep controls clear of safe areas and browser bars. For keyboards use an octave window with explicit range controls. For fretboards offer a zoomed fret window. Never shrink every key to fit a full concert instrument on a phone.
7. Include an optional Duo view after individual instruments work. Let users pin two instruments, play them together by touch and route keyboard input to the focused instrument. Offer a split preset with A/S/D/F for four tabla strokes and J/K/L/semicolon for four selectable notes on the other instrument. Display assignments on both. No accidental double triggering. Independent levels and a global stop are required.

## 03 / Every input must leave a visible trace

Treat this as a release requirement for all instruments, including keyboard-only play.

- On pointerdown convert client coordinates into the actual instrument's local space. For SVG use the inverse screen transform, accounting for letterboxing, scaling, perspective in the artwork and mirroring. Hit-test the visible shape. A click in the gap between drums must stay silent.
- Draw a small bright contact point at the true location and an expanding fading ring clipped to the struck surface. Start on the next paint. Suggested defaults are 70 ms of strong contact highlight and a 320 ms ripple. Adjust radius to the surface size. Use a contrasting outline on the black syahi. Let independent ripples overlap, even on repeated strikes in the same zone.
- For a keyboard or pad strike use a hand-placed anchor inside the corresponding playable shape. A rim anchor belongs on the rim. Never use a bounding box center for an annulus. Flash the pressed shortcut and matching pad, show the articulation label and animate the actual instrument at the same time.
- For sustained instruments keep a depressed key, vibrating string or lit air path while held. Release the active highlight on note-off or cancellation. Use a separate dim tail indicator when sustain is active. For compound strokes show both anchors at once. In Duo mode route all marks to their owning stage.
- Pointer overlays must ignore hit testing. Use pooled elements or a bounded canvas layer with device-pixel scaling. Stop drawing once the last effect finishes. Do not wait for animation before dispatching audio. Under reduced motion replace expansion and wobble with a brief static outline and label.
- Offer a “Show playable areas” toggle, key labels, left-handed mirroring, remapping and reset. Mirror artwork, hit masks and anchors together. Keep labels upright. Hover previews are silent and never required on touch.

## 04 / Tabla specification

The smaller wooden dayan carries the higher pitched sound. The larger bayan supplies bass. Distinguish the dark loading patch (syahi), the surrounding skin (maidan), and the outer playing band (kinar or chanti). The dayan patch is centered and the bayan patch is offset. Keep the decorative braid separate from the playable band. Real strokes depend on finger choice, damping, rebound and pressure. A screen zone is an accessible shortcut. Names and articulations vary by teaching tradition. Document the convention of the selected sample pack and have a tabla player review it.

| Input | Bol | Playable target and response |
|---|---|---|
| A | Ge | Open bayan skin. Resonant bass, drag horizontally to bend the active bass voice. |
| S | Ke | Bayan outer band shortcut for closed bass. Briefly damp ringing bass on this drum. |
| J | Na | Dayan outer playing band. Clear, ringing attack. |
| K | Tin | Dayan exposed skin between patch and outer band. Resonant treble. |
| L | Tun | Dayan center patch. Open ringing stroke. |
| Semicolon | Te | Closed dayan center stroke. Dedicated pad and center anchor, short dry decay. |
| H | Re | Light dayan articulation on its own pad, with a distinct center-area anchor. |
| G | Ta | Dry treble variant in this preset. Use the pack's documented name if Ta and Na are aliases. |
| D or Space | Dha | Ge and Na together. Mark both heads and show one compound label. |
| F | Dhin | Ge and Tin together. Mark both heads and show one compound label. |
| Escape | Stop | Release all voices, cancel pending cues, clear held input and effects. |

**Geometry.** Author masks over the final art. For a front-facing elliptical head, normalize distance using sqrt(((x−cx)/rx)² + ((y−cy)/ry)²). Start the dayan prototype with patch up to 0.34, exposed ring up to 0.79 and outer playable band up to 1.0. These are adjustable drawing ratios. Match the actual image before shipping. Use separate geometry for the offset bayan patch. Map the interior to Ge in beginner mode and show Ke as a closed-stroke shortcut. Check every boundary and avoid dead seams. Let players reach Te, Re and Ta using dedicated labeled pads without a delayed long press.

**Pitch gesture.** Real players vary bayan pressure using the heel of the hand. Translate that to a horizontal drag after Ge, Dha or Dhin. Use a small movement threshold, a smooth bounded bend, visible bend meter and spring return on release. Start with an adjustable ±2 semitone simulation and calibrate by ear. Keep the treble part unchanged. Do not retrigger when crossing rings. Map left/right arrows to bend while the relevant key is held and the stage has focus. Provide a touch slider alternative. A fixed recording of both drums cannot independently bend its bass, so prefer separate synchronized voices.

**Compound behavior.** Schedule both components at one audio timestamp for a dedicated compound trigger. For separate Ge and Na or Tin hits, play each immediately. Merge only their visual history and practice assessment when the two starts are within a configurable 45 ms window. Never introduce a delay to wait for the second hand or add a third sound. Match each input once. Keep true onset times. A partial practice attempt should show which hand remains.

**Practice.** Include free play, silent visual counting and single-stroke recognition. Provide Dadra (6 counts, 3+3), Keharwa (8, 4+4) and Teentaal (16, 4+4+4+4) as count grids. Label sam as the return to the first count and khali as the wave division. Default khali starts at counts 4, 5 and 9 respectively. Use symbols plus text. Allow 40–200 BPM, pause, reset and optional count-in. Separate the active count, upcoming target and actual player strike using distinct shapes. Allow untimed practice to wait for a correct stroke. For timed practice report early/late offsets and misses with configurable tolerance. Keep guided material in editable data. Use only supplied, authorized lesson content for demonstrations. Do not invent performances or download backing tracks. When no lessons exist, keep count grids and individual stroke exploration usable.

## 05 / Eleven additional instrument builds

Each row represents a separate playable scene. Implement the physical interaction described, with labeled fallback controls. The mappings simplify playing on a computer. Never advertise them as literal fingerings.

| Instrument | Pointer and touch | Keyboard defaults | Sound behavior and visible response |
|---|---|---|---|
| Dholak | Touch either head's center or outer playing area. Provide a mute pad. | A/S bass open/closed, J/K treble open/slap, L mute | Distinct attacks per head. Animate the struck membrane and damp only the selected head. |
| Acoustic drum kit | Strike snare head or rim, toms, cymbals, kick pedal or hi-hat. | A kick, S snare, D rim, F/G toms, H/J closed/open hat, K crash, L ride | Closing the hat stops its open tail. Show pedal travel, stick contact and cymbal wobble. |
| Cajón | Tap upper corners for slaps and lower central panel for bass. | A/J left/right slap, S bass, K muted tap | Match corner position, snare texture and short panel movement. |
| Piano | Press white and black keys, slide across adjacent keys, hold multiple notes. | Pitched layout below, Space sustain | Black keys take precedence. Show key travel and held pedal. Release only notes with no remaining owner or sustain. |
| Indian harmonium | Press keys with automatic bellows by default. Optional manual pumping area. | Pitched layout, Space pumps in manual mode | Use reed attacks and stable held tones. Animate air reserve, bellows folds and key movement. Fade when air runs out. |
| Acoustic guitar | Select frets, pluck a string or swipe across strings in either direction. Offer tap-to-play fret mode. | 1–6 pluck low to high, arrows select fret, Enter strums, M damps | Standard E2 A2 D3 G3 B3 E4. Vibrate only the sounding length. A new pluck replaces the previous voice on that string. |
| Bass guitar | Play a four-string fretboard. Slide a held contact between frets. | 1–4 low to high, arrows select fret, M mute | E1 A1 D2 G2. Show thicker string excursion, fret marker and a restrained slide cue. |
| Sitar | Pluck the melody string, drag across it to bend and tap separate chikari targets. | Pitched layout for melody, arrows bend, 1/2 chikari | Use a documented tuning preset. Highlight the active fret and lateral pull. Model sympathetic resonance only with suitable assets and label simplifications. |
| Violin | Hold a fingerboard position with assisted bowing or drag in a separate bow lane. | Pitched layout, Space bow in manual mode, V toggles pizzicato | Support held bow and short pluck as distinct articulations. Show contact point, string choice and bow direction. |
| Bansuri | Choose a pitch on an assisted strip. Offer an optional breath slider and verified hole diagrams for the selected flute. | Pitched layout constrained to pack range, arrows adjust breath | One lead voice with smooth transitions. Highlight covered holes only with validated fingering data. Show breath level and release. |
| Xylophone | Tap bars or sweep over them. Two fingers act as independent mallets. | Pitched layout limited to visible bars | Brief mallet contact and localized ripple per bar. Let earlier bars ring after release. |

**Pitched layout.** For a chromatic octave use A W S E D F T G Y H U J K for C, C♯, D, D♯, E, F, F♯, G, G♯, A, A♯, B and upper C. Start at C4 where playable. Z/X shift the window down/up an octave. Show the actual sounding octave, highlight corresponding visuals, disable pitches outside the pack and allow remapping. Map releases by stored voice identity even if the player changes octave while holding a key. Optional movable Sa labels must follow the chosen tonic and never silently retune the instrument.

**Family-specific details.** On guitar keep the currently selected fret per string in advanced mode. A swipe triggers strings in crossing order using interpolated movement so fast swipes skip none. For glissando, ignore movement within one bar or key. For monophonic winds use last-held priority and return to the previous held pitch on release. Distinguish assisted playing from manual technique in the UI. Implement only tunings and ranges supported by the chosen instrument and recordings.

## 06 / Input and sound engineering

**One input path.** Normalize each action into an event with instrument ID, action ID, input source, unique contact ID, phase (start, change, end, cancel), normalized local position, strength, timestamp and optional expression. Resolve the action once. Fan it out to the audio engine, visual renderer, history and practice evaluator. Keep one authoritative binding registry for labels, shortcuts and help. Keep high-frequency pointer updates outside component state.

**Touch.** Use Pointer Events and track each pointerId. Capture active contacts and resolve current coordinates even when captured. Handle pointerup, pointercancel, lost capture, window blur, hidden tabs, audio interruptions, route changes and unmount. Limit touch-action suppression to playing surfaces. Preserve page scrolling and zoom elsewhere. Avoid duplicate synthetic clicks. Provide a separate accessible activation path for assistive technology. Distinguish single-strike drum zones from continuous string and keyboard gestures.

**Keyboard.** Scope shortcuts to the focused stage, with a visible focus indicator. Use physical KeyboardEvent.code bindings with a fallback and editable labels for alternative layouts. Ignore repeat, composition, editable targets, dialogs and browser shortcuts. Space must still activate focused buttons normally. Handle keyup even when focus changes. Never trap Tab. Maintain per-contact ownership so a finger release cannot silence the same note held by a key. Provide one-key compound triggers for hardware with limited rollover.

**Engine.** Reuse one AudioContext with an interactive latency hint. Prepare the small core pack on instrument selection. Resume audio in the first trusted gesture and handle rejected starts. Preserve the first intended hit when ready. During loading give visible feedback and avoid replaying a backlog of old taps. Use decoded AudioBuffers and a fresh source per hit. Start live hits immediately. Schedule linked components against one audio clock. Use an audio-clock lookahead for authorized practice playback and align the UI to that clock. Never use a frame animation as the audio timer.

**Dynamics.** Support soft, normal and accented playing through selectable strength or meaningful pressure data. Provide a visible accent control and optional Shift modifier. Ordinary physical key presses do not convey reliable strike velocity. Never delay a hit to infer force from hold duration. Start with per-instrument gain, short anti-click ramps, master gain, headroom, optional room send and output protection. Bound polyphony and release quiet tails first. Keep open/closed groups instrument-specific. A held wind or reed requires clean loops or a suitable sustained sample. Avoid stretching one recording over the entire range.

**Asset workflow.** Use supplied or explicitly cleared isolated sounds with permission for web distribution. Do not scrape sample packs, songs or backing music. Inventory every required articulation before declaring success. For the first tabla pack prioritize Ge, Ke, Na, Tin, Tun, Te, Re and the chosen Ta variant. Derive compounds from component hits. Aim for three dynamics and two alternate takes per single stroke where available, giving 48 recordings for eight independent articulations. This is a quality target. Verify attacks, decay, noise floor, pitch consistency, duplicate files and clipping. Keep lossless masters separate from browser assets. Test decode support on target devices.

For each asset record its source, performer or owner, permission, allowed distribution, attribution, instrument, tuning, articulation, dynamic layer, alternate take, gain and any loop points. Create a validation command that flags missing files, invalid loops, duplicate shortcuts and absent anchors. If assets are missing, implement local sample assignment, report exact missing slots and keep a clearly labeled visual test mode. Never claim an instrument sounds authentic or is complete without audible verification. Continue all independent work.

**Performance.** Load only the current instrument's minimum pack, then extra layers. Cancel stale loads on rapid switching. Cache decoded data with a bounded memory budget and evict inactive packs. Estimate decoded bytes as frames × channels × 4. Profile on a mid-range phone. Target under 10 ms at p95 from a warm input handler to audio dispatch, with visual feedback on the next frame. Report separately measured end-to-end audible latency when hardware testing is available. Bluetooth, drivers and device buffers can add delay.

## 07 / Maintainable implementation

Use a typed instrument registry. Each entry provides an ID, family, route, artwork and viewBox, zones, anchors, keyboard bindings, gestures, voice policy, sample manifest and optional tuning or fingering data. Share loading, diagnostics, transport, accessibility, user settings and feedback. Give each instrument its own renderer and behavior module. Avoid one giant component with twelve branches.

Suggested boundaries for a fresh repository:

- src/app/play/[instrument]/page.tsx — route validation, page content and client stage boundary
- src/features/studio — stage, switcher, key legend, sound drawer and Duo routing
- src/instruments/tabla — definition, vector masks, renderer, expression handling and tests
- src/instruments/registry.ts — lazy entry points for all twelve instruments
- src/engine/audio — sample cache, scheduling, voice lifecycle, mixer and stop handling
- src/engine/input — pointer, keyboard, focus ownership and remapping
- src/engine/feedback — coordinate conversion, ripple pool and held indicators
- src/features/practice — count cycles, timing assessment and progress
- public/instruments — approved art, compact samples, manifests and attribution
- tests — geometry fixtures, input integration, device flows and accessibility checks

Store volume, favorites, mappings, preferred hand and motion settings locally with a version and reset option. No personal information is needed. Provide visible mute, retry and stop actions. Expose accessible zone buttons with the instrument, articulation and shortcut in their names. Aim for 44 CSS px targets on standalone controls. Supply larger pads for thin rings and strings. Avoid announcing every rapid strike to screen readers by default. Provide an optional last-action readout.

## 08 / Build sequence and release checks

1. Audit assets and create a coverage matrix. Build one complete tabla path from input through sound and feedback. Validate real coordinates before polishing.
2. Finish tabla articulations, compound detection, bending, practice and keyboard controls. Implement piano and guitar next to test sustained voices and swipes against the shared architecture.
3. Add the remaining nine scenes, then Duo mode. Verify each individually. Keep incomplete scenes clearly identified in development and out of the ready catalog.
4. Run repository lint, type checks, unit tests, browser tests and production build. Fix failures, document actual results and distinguish emulation from physical-device tests.

| Test | Required result |
|---|---|
| Tap three different points on the same ring | Same bol, three distinct contact origins. No bleed onto the shell. |
| Press K, then tap Tin | Same articulation and pad. Keyboard ripple at ring anchor, touch ripple under finger. |
| Press D once | One Dha event, two synchronized components and two visible impact points. No duplicate audio. |
| Touch Ge and Tin 30 ms apart, then 100 ms apart | Both sound immediately. Only the first pair groups as Dhin under the default window. |
| Hold a compound pad and drag | Only the bass pitch changes. Release restores neutral bend for the next stroke. |
| Strike the same zone 12 times in a second | Twelve accepted onsets and separate visual attacks. No debounce losses. |
| Hold three piano keys, release one, switch tabs | Two remain before switching. No stuck voices after switching. |
| Swipe all six guitar strings in either direction | Each crossed string triggers once in crossing order. |
| Close an open hi-hat while another cymbal rings | Only the open hat is choked. |
| Change octave, mirror, resize or rotate | No stuck notes. Hit coordinates and keyboard anchors still match the artwork. |
| Play two stages simultaneously | Correct voice, ripple, label and volume per instrument. |
| Deny audio start or remove a sample | Honest status, retry or assignment action, no crash or false success. |
| Navigate with Tab and type into search | No accidental notes, scrolling hijack or focus trap. |
| Enable reduced motion | Every action remains visible without expanding rings. |

Check 360, 390, 768, 1024 and 1440 CSS px, both phone orientations, high pixel density and browser zoom. Test desktop Chrome, Edge, Firefox and Safari, plus iOS Safari and Android Chrome where available. Capture evidence for the first gesture, two-hand play, quick switching, interrupted audio and sustained use. Run a five-minute session and inspect memory, active voices and listener counts. Never claim tests on devices you did not use.

**Handoff.** Supply working source, setup and run instructions, an illustrated control guide, sample manifest with rights and missing entries, instructions for registering another instrument, test results, screenshots at mobile and desktop sizes, remaining limitations and a per-instrument readiness table. A rendered card is insufficient for completion. Require playable input, audible differentiation, correct visual response and tested release behavior for every ready instrument.

## 09 / Research notes and sources

These sources support the reference behavior, instrument mechanics and browser implementation. The color choices, additional keyboard maps, hit radii, response timings, pack sizes and rollout are proposed design decisions.

- [iPlayMusic virtual tabla](https://iplaymusic.com/percussion/online-virtual-tabla/) documents head zones, shortcuts, bend gestures, rhythm controls and a 3D view. Treat its instructions as an interaction benchmark.
- [BAPS beginner stroke notes](https://londonmandir.baps.org/images/2021/04/BAPS-Tabla-for-Beginners-Course-Notes-Class-1.pdf) and [combined strokes](https://londonmandir.baps.org/images/2021/05/BAPS-Tabla-for-Beginners-Course-Notes-Class-2.pdf) explain hand technique and combinations. [Roots of Rhythm](https://rootsofrhythm.net/wp-content/uploads/2022/07/14RoR-Tabla.pdf) provides another teaching perspective.
- [Smithsonian Folkways notes, p. 19](https://folkways-media.si.edu/docs/folkways/artwork/SFW40528.pdf#page=19) describe pressure on the bass head. [NCERT](https://ncert.nic.in/textbook/pdf/iemr108.pdf) and [Introduction to Taals](https://en.prabhatsamgiita.org/wp-content/uploads/sites/2/2016/11/INTRODUCTION-TO-TAALS-2.pdf) cover rhythmic vocabulary and divisions.
- [The Met on South Asian instruments](https://www.metmuseum.org/es/essays/musical-instruments-of-the-indian-subcontinent) and [Smithsonian on harmonium](https://folkways.si.edu/indian-harmonium/music/playlist/smithsonian) provide instrument context.
- Yamaha's guides describe [piano action](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html), [guitar string length and pitch](https://www.yamaha.com/en/musical_instrument_guide/acoustic_guitar/mechanism/mechanism003.html), [violin vibration](https://www.yamaha.com/en/musical_instrument_guide/violin/mechanism/mechanism004.html) and [flute airflow](https://www.yamaha.com/en/musical_instrument_guide/flute/mechanism/mechanism002.html). Verify model-specific ranges and bansuri fingerings separately.
- MDN covers [Web Audio practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices), [source scheduling](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start), [multitouch](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction) and [physical keys](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code).
