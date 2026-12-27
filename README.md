# Surtaal

**Surtaal** is a browser-based virtual instrument studio and interactive music trainer built with Next.js, React, Three.js, and Web Audio. It lets you play **31 Indian and Western instruments** directly on your computer keyboard, mouse, or touchscreen, learn famous melodies and Bollywood songs step-by-step with a guided finger tutor, play along with interactive stories, jam in Duo mode, and record or mix multi-track takes—all locally in the browser with no login, microphone, database, or external audio server required.

### What this system includes
- **31 playable instruments** — Tabla, Damru, Dholak, Piano, Harmonium, Guitar, Bass, Sitar, Violin, Bansuri, Acoustic Drum Kit, Bongos, Manjira, Marimba, Xylophone, and more, in both **2D illustrated** and **3D WebGL** views.
- **Practice & Learn Tunes** — A simplified, typing-tutor–style learning mode (`#tunes`) with predefined melodies (Happy Birthday, Happy New Year, Twinkle Twinkle, Jana Gana Mana, and Bollywood classics like Kal Ho Naa Ho, Tum Hi Ho, Tujhe Dekha To, and Lag Ja Gale), plus **Guided exercises** (`#guided`), **Timing / Taal** practice (`#timing`), and saved **Progress** (`#progress`) with stars and accuracy.
- **Play Along** — Story-based play-along tracks with visual cues and isolated stems.
- **Duo Mode** — Play two instruments side by side on one screen (including split-keyboard mode with Tabla).
- **Record & Mix** — Capture studio audio locally to IndexedDB via `MediaRecorder`, review waveforms, align up to four takes in the Mixer, and export stereo WAV files.

### Tech stack
- **Framework**: Next.js 16 (App Router), React 19, TypeScript, SCSS
- **Audio**: Web Audio API & Tone.js (real-time synthesis + optional local sample slots)
- **3D & Icons**: Three.js, Lucide icons, DM Sans via Fontsource
- **Storage**: Browser `localStorage` (settings & progress) and `IndexedDB` (recorded takes)

## Quick start

Run with Node 24 and npm:

```sh
npm ci
npm run dev
```

Both `npm run dev` and `npm start` use [run-next.mjs](scripts/run-next.mjs) to automatically pick the next available port starting at `3000` if port `3000` is already busy (pass `--port` / `-p` or set `PORT` to force a specific port).

For deployment on Vercel, [vercel.json](vercel.json) is configured for Next.js using `npm install` and `npm run build`.

On this network open [Surtaal](http://192.168.1.14:3000/) or [The Monsoon Train](http://192.168.1.14:3000/play/tabla#train). The dev server binds to all interfaces. Only use it on a trusted network. Next.js reads the machine’s IPv4 addresses when it starts, so restart after a network change. Devices need a route to the host and permission through the firewall. Each browser and origin has separate local projects and settings.

For the same computer open [the tabla](http://localhost:3000/play/tabla) or [Damru](http://localhost:3000/play/damru). For production use `npm run build` and `npm start`. No microphone, login, remote sound service or database is required. Use a current browser with Web Audio and Pointer Events. Development LAN origins should be hostnames without the scheme or port.

![Tabla and its hand groups](docs/1440.png)

## Play

The home page opens your most recent instrument in this browser. First-time visitors start on tabla. Press `/` to open instrument search. Try a family, instrument or voice, move through matches with the up and down arrows and press Enter to choose. The play button on each result previews its selected voice. Focus mode gives more space to the instrument until you exit with the X button or Escape. Escape also stops playback.

Select the instrument name or grid to browse. The 3D switch next to the title opens a real-time WebGL view. Touch a playing part, drag empty space to rotate, or select Reset view. Return to 2D for the illustrated surface. The preference follows instrument changes. WebGL 2 is required only for 3D. Use the heart to favorite an instrument. Strike the artwork or the larger pads. Turn on Zones for playing boundaries. Drag a bass stroke sideways or hold it and use the arrow keys. Shift accents a stroke. Escape or the square stops all sound. Use Settings to mirror, remap, change dynamics or enable visual test mode. Versioned local settings live in `surtaal-v1`.

| Instrument and route suffix | Controls | Readiness and limitations |
|---|---|---|
| Tabla · tabla | A Ge, S Ke, J Na, K Tin, L Tun, semicolon Te, H Re, G Ta. D or Space Dha, F Dhin | Synth preview. Interior bayan maps to Ge, outer band to Ke. Dayan uses rim, skin and patch. Te, Re and Ta are pad variants. Compound strokes share a start time. |
| Damru · damru | A left, S shake, J right. Swipe across the waist | Generated pellet sample with two impacts per shake and animated cords |
| Dholak · dholak | A/S bass, J/K treble, L mute last head | Synth preview |
| Acoustic drum kit · kit | A S D F G H J K L from kick to ride | Synth preview with hat choke |
| Cajón · cajon | A/J slaps, S bass, K muted | Synth preview |
| Piano · piano | Pitched keys and Space sustain | Synth preview with decay |
| Harmonium · harmonium | Pitched keys, Space pumps in manual mode | Synth preview with simulated air reserve |
| Acoustic guitar · guitar | 1–6 low to high, arrows change frets, Enter strums, M damps | Synth preview in standard tuning. Tap to play or set frets and pluck on the left |
| Bass guitar · bass | 1–4 low to high, arrows, M | Synth preview, discrete fret slides |
| Sitar · sitar | Pitched strip, drag or arrows to bend, 1/2 chikari | Simplified synth. Chikari offsets 19 and 24 semitones above window root. No sympathetic string bank |
| Violin · violin | Pitched strip, V pizzicato, Space bows in manual mode | Synth preview, assisted positions without independent string choice |
| Bansuri · bansuri | Pitched strip and breath control | Monophonic synth, no unverified hole chart |
| Bongos · bongos | A/S low skin and rim, J/K high skin and rim | Synth preview |
| Manjira · manjira | A/J cymbals, K damp | Synth preview |
| Marimba · marimba | Sweep the rosewood bars | Synth preview |
| Xylophone · xylophone | Sweep the bars or play pitched keys | Synth preview with ringing tails |

The chromatic window uses A W S E D F T G Y H U J K from C to upper C. Z and X shift the window from C3 through C6. Pitch follows 12-tone equal temperament with A4 at 440 Hz. Movable Sa changes labels only. The layouts are software shortcuts. They have not had a musician's review.

![Damru](docs/damru.png)

## Practice and Duo

Clicking **Practice** opens a simplified learning view centered on the **Learn tunes** tutor (`#tunes`), hiding secondary stage controls and the recording bar so you can focus on the notes. Use the tabs to switch between:
- **Learn tunes** (`#tunes`) — Step-by-step guided songs inspired by typing tutors: shows the upcoming note ribbon, a **two-hand finger guide** highlighting which hand and finger to use, live progress bar, accuracy, streak, and `Slow` / `Normal` / `Fast` Listen previews. Includes Festive (*Happy Birthday*, *Happy New Year*), Classics (*Twinkle Twinkle*, *Jana Gana Mana*), and Bollywood (*Kal Ho Naa Ho*, *Tum Hi Ho*, *Tujhe Dekha To*, *Lag Ja Gale*) melodies, plus rhythm grooves for drums and string arpeggios for guitar/bass.
- **Guided exercises** (`#guided`) — Short warm-up drills with Listen previews and accuracy tracking.
- **Timing** (`#timing`) — Taal and metronome practice (Dadra 6-beat, Keharwa 8-beat, Teentaal 16-beat) with Tap tempo, count-in, and millisecond tolerance.
- **Progress** (`#progress`) — Completed rounds, best accuracy, and star ratings stored locally in this browser.

Switch instruments without leaving the current practice tab. Existing `#practice` links automatically open **Learn tunes** (`#tunes`).

Choose a target in Timing and play without starting for untimed recognition. Start plays an accented click with a matching visual beat. Dadra groups six into threes, Keharwa groups eight into fours and Teentaal groups sixteen into fours. Sam marks the return, khali marks the wave. Change the BPM, count-in or tolerance as needed. In **Guided exercises**, press Listen to preview a sequence. Play the highlighted positions in order. A missed step waits for another attempt. Accuracy is the number of steps divided by the number of attempts. **Progress** shows completed rounds and personal bests for the current instrument and exercise patterns. Selecting a row starts that exercise.

On the 2D piano, electric piano, harmonium, organ or pad, select the keyboard range to switch between one to four octaves or all 88 keys. Use Z and X to move the computer keyboard mapping. Drag the slider below the keys to explore the full range on narrow screens.

Duo adds a second instrument. Select a stage for keyboard focus. Touch works on both. Start with tabla to use Split and select four partner notes. Each side has its own level. Switching the primary route starts a new single-instrument session.

<img src="docs/360.png" width="360" alt="Mobile tabla with both heads and two rows of pads">

## Record and review

In Play, Practice or Duo, choose **Record** to capture the studio mix, including any metronome or preview you play. Finish the take before navigating away. Each take lasts up to five minutes. Escape and switching away from the tab end the recording. The recorder uses MediaRecorder and never asks for microphone access.

Open **My takes** to select, play, loop, rename, download or delete a recording. The waveform lets you seek. Changing playback speed also changes pitch. Downloads use the browser’s recording format. Takes use IndexedDB and progress uses local storage. Clearing site data removes both, so download anything you want to keep.

### Mix your takes

After recording, open **Mixer** and add up to four different takes. Use **M** to mute a track or **S** to hear only soloed tracks. **Align starts** estimates the first audible attack of each take. You can undo alignment or adjust offsets manually while paused. A negative offset trims the beginning and a positive offset delays playback by up to 30 seconds.

The browser saves one mix draft automatically. Removing a track leaves the recording in My takes. **Export WAV** downloads the audible tracks as stereo 16-bit PCM at 44.1 kHz. The studio volume controls monitoring independently of the export.

## Audio and assets

No field recordings were supplied. A generated one-shot from Sound is bundled as `public/damru-hit.wav`. The original attack was trimmed by 1,951 frames. Left and right strikes use different playback rates and Shake schedules both 100 ms apart. This is a preview without acoustic validation. [The coverage manifest](docs/samples.json) lists required slots with shared rights defaults. All are missing. The two tabla compounds use their component samples. In Settings open Local samples and choose an authorized isolated audio file for a slot. Tabla supports three dynamics and two takes per stroke. Unassigned layers fall back to a normal take, the bundled Damru preview or a synthesized sound. Assignments stay in memory until reload. Local playback grants no distribution rights. Files are limited to 6 MB, 15 seconds and two channels, with a 64 MB decoded budget. Recordings play as one-shots. Sustained synthesis has a 30-second safety limit.

Tabla and Damru artwork was generated for this project. Other illustrations and the decorative rosette use original SVG geometry. DM Sans is distributed via Fontsource, icons via Lucide. See installed packages for their license texts. No benchmark assets were copied.

## Development

With the app running and Python Playwright and Chromium installed, run `python tests/studio.py http://localhost:3000` to exercise recording, playback, persistence and guided practice.

Add a unique route ID and zone definitions to `src/instruments/registry.ts`. Coordinates use a 1000 by 500 drawing space. Round dimensions are radii, rectangular dimensions are full widths and heights. Add artwork to Art.tsx, hit and anchor overrides as necessary, gestures to Stage.tsx and voice behavior to engine/audio.ts. Add tests, review the coverage changes and populate rights before adding any distributed samples. The test command with `-- --write` regenerates the **empty** manifest and should only be used before recording metadata is entered. Use `npm test -- --require-samples` as the recording release gate.
 
## Play Along
 
![Play Along library](docs/library.png)

Open [the story guide](docs/play-along.md) for the three stories, making cues, adding isolated stems, recording layers and backing up projects.

See [verification](docs/verification.md) for checks and remaining work.
