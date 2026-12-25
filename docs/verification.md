# Verification • 24 December 2026

Use Node 24, npm and Python Playwright with installed browser engines. For browser tests start the studio on port 3000. The soak script uses a production server started with `npm start -- -p 3111`. These scripts replace the screenshots in docs.

| Check | Result |
|---|---|
| npm test | 16 maps, anchors, compound timing boundaries, ring coordinates, gap, swara and manifest checks passed. 485 recording slots are missing by design in the supplied workspace. |
| npm run typecheck and npm run lint | Passed |
| npm run build | Production compilation and static generation passed |
| python tests/browser.py 3000 | Chromium smoke checks exercise the tabla, instrument search, Damru, every other route and guitar sweep. Checked page width at 360, 390, 768, 844 landscape, 1024 and 1440 CSS px. |
| python tests/browser.py 3111 firefox and python tests/browser.py 3111 webkit | Passed on the first production build. Firefox used mouse input outside the restricted sandbox. These engines do not establish compatibility with physical Safari or mobile devices. |
| python tests/interactions.py 3000 | Passed on Chromium. Covered shared compound start, twelve rapid inputs, fast and separated pairing, practice clock, split Duo, Escape, held piano chord, blur, octave, remap and simulated resume rejection. |
| python tests/soak.py | Five minutes on the first Chromium production build with a Ge strike each second. Peak 11 active source nodes, zero after stop. After forced collection at minutes one and five the JS heap was 3.21 and 3.25 MB, listeners 353 and 354, DOM nodes 441 and 449. |

Warm input entry to oscillator dispatch took 0.3–0.8 ms in one 12-event Chromium burst. This small synthetic test excludes OS input, audio device buffers and acoustic delay. No hardware latency claim.

## Remaining verification

All instruments are playable previews. The added Damru hit is a generated sound effect. There are no rights-cleared sample recordings or verified traditional fingering charts. The generated Damru sample was reviewed. No musician, acoustic authenticity, full mix clipping or external device verification was performed. Manual follow-up includes physical multitouch, mobile-browser interruption recovery, screen reader navigation, high-DPI zoom, Safari, Edge, sustained device performance and acoustic latency. The local sample path needs testing against real authorized assets. The silent count grid uses a browser clock and is intended for practice cues only. See the [Play Along guide](play-along.md) for additional verification of stories, layered performance and LAN playback.
