# Play Along

The LAN links below use the current studio host. Start the server with npm run dev before opening them. Use the same network address each time to see the same on-device library.

## Stories

| Story | Your choice | Guided tabla shortcuts |
|---|---|---|
| [The Monsoon Train](http://192.168.1.14:3000/play/tabla#train) | Hill or valley window | J, A, D |
| [The Lantern Festival](http://192.168.1.14:3000/play/tabla#lights) | Saffron or rose lantern | L, J, F |
| [The Lost Jungle Bell](http://192.168.1.14:3000/play/tabla#bell) | Fern or bamboo trail | G, A, K |

<img src="story-phone.png" alt="The station, a guided rim cue and both drums" width="360">

Tap the highlighted part or use its displayed key. The on-screen label follows your remaps. The table shows the defaults. Wrong strokes still sound. Try again, use Skip, or switch to Open for improvisation. Change instruments with the name above the stage. For a story with no matching arrangement choose Open or switch back. Back and Restart move the checkpoint. Press Record before starting to save a performance along with chapter changes. Replay plays your saved parts. The live input path and replay path are separate.

New story and Edit copy open the local chapter editor. Enter a title, two choices, captions, outcomes and an ending. Select one of the three illustrations and a target for each supported instrument. The selected chapter becomes the preview starting point. Local narration is optional. No voice tracks are bundled. The editor uses a linear sequence with two visual variants, not arbitrary branching. Narration plays per chapter. There is no mid-sentence cue editor.

## Music

1. Import Audio or drop a browser-supported local file. Use only audio you are authorized to play. File limit is 96 MB and two hours. File selection enables playback in this session. Check Keep audio on device before import to save the file in IndexedDB too. Browser storage quotas apply.
2. Listen plays the source and existing takes. Free Jam accepts new strokes. Use the timeline, speed menu, backing volume and A/B controls. The playback speed requests pitch preservation where supported. A and B mark the current positions. Clear loop resumes regular playback. A recording ends at the loop boundary.
3. Pause and seek, open Guide editor, select Mark with next stroke, then play the desired part. Repeat and choose Save Guide. The beginner mode waits at each target. Timed mode reports offsets and misses. Imported audio without a guide has no automatic scoring or inferred fingering.
4. Play the Part accepts up to six separate session-only audio stems aligned with the backing. Lower Backing to zero when supplying the complete set. Mute the part you want to perform. This does not isolate an instrument inside a mixed recording.
5. Record captures strokes on the primary stage. Finish take saves events. Select another instrument and use Layer to overdub from the start. Use Tracks to rename, mute, solo, adjust levels, undo the newest take or export. Event replay uses the current preview voices and any matching local assignments.
6. Use + Queue on cards, open the queue to reorder or remove items and optionally enable auto-advance. Playback may need a new gesture on browsers with autoplay restrictions.

## Storage and recovery

Projects, progress, choices and event layers use browser-local IndexedDB. Export JSON to back up the project. Reimporting creates a separate copy. JSON excludes audio. It contains source metadata including the local filename, so review before sharing. Reattach the same source file when prompted. The browser checks the filename, file size and duration. Audio, project names and filenames never enter share URLs.

Download last take audio exports the live instrument bus from the latest take if MediaRecorder is available. The backing, isolated stems and replay voices are excluded. Save this recording before leaving the player. Isolated events can also be exported for use without backing. Clearing site data removes local saves.

## Checks and limits

- Chromium loaded 16 WebGL models and exercised a touch strike with tests/models.py. A WebGL 2 device is required for the 3D viewer. 2D artwork remains available. Models are simplified procedural representations.
- tests/mobile.py used a 360 px emulated phone, two simultaneous contacts, simulated inactive states, rotation and a Damru sample timing probe. It passed on localhost, 192.168.1.14 and 100.77.100.124 from the host. Network reachability from another device depends on routing, Wi-Fi isolation and the host firewall.
- tests/along.py covers keyboard and pad completion for all stories, incorrect input, story replay, piano substitution, import and reopening saved takes. tests/transport.py exercises queue switching, ten loop cycles, speed, overdubs, audio download and JSON validation. The audio fixture is the bundled isolated hit imported under two names. No commercial music was used.
- Playback uses the media clock and polls for due events. This is not sample-accurate multitrack synchronization. Dedicated phone hardware, long backing tracks, stem drift, external speakers, musician review and real-world browser interruptions need further verification.
