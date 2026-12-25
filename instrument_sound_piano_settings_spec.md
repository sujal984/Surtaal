# Virtual Instruments — Sound Engine & Library Specification

> **Purpose:** Blueprint to upgrade the **13 current synth-preview instruments** into realistic, expressive instruments, expand the library with additional instruments, and support **multiple Piano modes, views, and sound presets**.

---

## 1. Current 13 Instruments (Audit & Exact Sound Blueprint)

Why synth previews often sound "off": pure sine/triangle oscillators lack **transient attack noise** (strikes, plucks, breath), **inharmonic overtones** (drum heads, sitar jawari buzz, metallic bars), and **dynamic velocity response**.

| # | Instrument | Category | Recommended Sound Engine | Key Articulations / Zones Needed | Acoustic / Synth Recipe (Why It Sounds Real) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Tabla** | Indian Percussion | **Multi-Sampled (Priority)** | *Dayan:* Na, Ta, Tin, Tun, Te<br>*Bayan:* Ge, Ke, Ghiss (pitch bend) | Pitch-modulated membrane envelope on Bayan + harmonic-rich resonant ringing (tuned pitch) on Dayan. |
| 2 | **Damru** | Indian Percussion | **Multi-Sampled** | Left/Right bead strike, Shake roll (tremolo) | Double-headed hourglass drum: fast pitch-drop wood-cavity thump + rapid alternating stereo hits. |
| 3 | **Dholak** | Indian Percussion | **Multi-Sampled** | *Bayan (bass):* Ge, Dha<br>*Dayan (treble):* Ta, Na, Tin, Slap | Warm low-end thump (`80–120Hz` pitch drop) paired with crisp skin slap (`1.5–4kHz` bandpass burst). |
| 4 | **Acoustic Drum Kit** | Percussion | **Multi-Sampled (Velocity Layers)** | Kick, Snare, Rimshot, Hi-Hat (Closed/Open/Pedal), Low/Mid/Floor Toms, Crash, Ride | Use 3–4 velocity layers per piece + hi-hat choke group (closed hat stops open hat). |
| 5 | **Cajón** | Percussion | **Multi-Sampled** | Bass (center), Slap (top corners), Tone (mid), Ghost tap | Box resonance (`70–110Hz`) for bass + crisp snare-wire noise burst (`2–6kHz`) for corner slap. |
| 6 | **Piano** | Keys | **Sampled + Multi-Preset** (See Section 3) | Full 88-key range, Sustain Pedal, Velocity layers | Real sampled hammers/strings + sympathetic resonance & release tail. |
| 7 | **Harmonium** | Indian Keys | **Sampled + Bellows Control** | Left/Right reed banks, Octave coupler, Drone | Free-reed buzz with slight detuned dual-reed chorus + continuous **bellows pressure (expression)** envelope. |
| 8 | **Acoustic Guitar** | Plucked Strings | **Sampled / Karplus-Strong** | Open strings, Strums (Up/Down), Mute, Fret buzz | Filtered noise burst pluck → resonant comb/delay line with warm body IR (impulse response). |
| 9 | **Bass Guitar** | Plucked Strings | **Sampled / FM-Subtractive** | Finger, Pick, Slap, Mute, Hammer-on | Deep fundamental (`41–165Hz`) + subtle 2nd/3rd harmonic grit and quick finger-pluck transient. |
| 10 | **Sitar** | Indian Strings | **Multi-Sampled (Priority)** | Main melody string, *Chikari* (drone), *Taraf* (sympathetic strings), *Meend* (pitch bend) | Essential **Jawari buzz** (curved bridge harmonic shimmer) + long sympathetic string tail. |
| 11 | **Violin** | Bowed Strings | **Sampled / Physical Model** | Sustain (Legato), Pizzicato (plucked), Staccato, Vibrato | Slow bowed attack, continuous vibrato LFO (`5–6Hz`), and warm wooden body formant filters. |
| 12 | **Bansuri** | Indian Wind | **Sampled (Priority)** | Blow, *Meend* (glide/portamento), *Gamak* (ornament), Breath accent | Bamboo breath noise transient + warm sine-dominant flute tone + smooth pitch glide between notes. |
| 13 | **Xylophone** | Mallet / Tuned | **Sampled / FM Synth** | Soft/Hard mallet hits across bars | Rosewood bar strike: bright harmonic click transient (`2–5kHz`) + short decaying tuned fundamental (3rd harmonic tuning). |

---

## 2. Recommended Additional Instruments to Add

| Category | Instrument | Priority | Notes |
| :--- | :--- | :--- | :--- |
| **Indian Classical & Folk** | **Tanpura** | High | Continuous drone (Sa-Pa-Sa / Sa-Ma-Sa) — pairs with Tabla, Sitar, Bansuri, Harmonium. |
| | **Mridangam** | High | Essential Carnatic percussion companion to Tabla. |
| | **Santoor** | Medium | Hammered dulcimer with shimmering metallic double-string decays. |
| | **Shehnai** | Medium | Expressive double-reed Indian wind instrument. |
| | **Manjira / Ghungroo** | Medium | Brass hand cymbals & ankle bells for rhythmic backing. |
| | **Dhol** | Low | Heavy Punjabi double-headed bass drum. |
| **Keys & Synths** | **Electric Piano (Rhodes / Wurlitzer)** | High | Classic bell-like tines with subtle tremolo. |
| | **Church / Jazz Organ** | Medium | Drawbar additive synthesis with rotary (Leslie) speaker. |
| | **Analog Synth Pad** | Medium | Warm detuned sawtooth pad for ambient layers. |
| **Strings & Guitar** | **Electric Guitar (Clean & Drive)** | High | Amp simulation + subtle chorus/overdrive. |
| | **Ukulele** | Medium | Bright nylon re-entrant tuning. |
| | **Harp / Harp Glissando** | Low | Ethereal plucked orchestral strings. |
| **Wind & Brass** | **Saxophone** | Medium | Expressive jazz/pop lead. |
| | **Trumpet** | Low | Bright brass articulation. |
| | **Pan Flute / Western Flute** | Low | Lighter alternative to Bansuri. |
| **Global Percussion** | **Congas & Bongos** | Medium | Afro-Cuban hand drums. |
| | **Shaker / Tambourine** | High | Essential groove layer for almost any track. |
| | **Kalimba / Marimba** | Medium | Warm African thumb piano & resonant wooden mallet bars. |

---

## 3. Piano — Multiple Sounds, Views & Playing Methods

To make the **Piano** feel like a studio-grade virtual instrument, expose a **Settings Drawer / Toolbar** with three separate configuration groups:

### A. Sound Presets (Timbre & Voice)
Users can switch the sound engine while keeping the same keys:
* **Grand Piano (Concert)** — Wide stereo, rich bass, long natural sustain.
* **Upright Piano (Intimate)** — Slightly warmer, softer felt hammer sound.
* **Felt / Lo-Fi Piano** — Muted soft attack, subtle room noise/warmth.
* **Electric Piano (Rhodes)** — Bell-like tines, mellow warmth, optional tremolo.
* **Bright Pop / Honky-Tonk** — Slightly detuned unison strings for punch.
* **Synthesizer Piano** — Crisp FM/digital attack for modern tracks.
* **Dual / Layered Mode** — Blend Piano + Warm String Pad (with a mix slider).

### B. Playing Methods (Interaction Modes)
* **Single Note (Standard)** — Play individual notes via mouse, touch, or computer keyboard (`A–L`, `W/E/T/Y/U` for sharps).
* **Chord Mode (Smart)** — Pressing one key triggers a full chord (Major, Minor, 7th, Sus4) in the selected scale.
* **Arpeggiator Mode** — Hold a chord to automatically play notes Up, Down, Up-Down, or Random synced to BPM.
* **Scale Lock / Guide Mode** — Highlight or restrict keys to a chosen **Scale / Raga** (e.g., *C Major, A Minor, Pentatonic, Bhairav, Yaman*).
* **Split Keyboard Mode** — Left hand plays **Bass / Pad**, right hand plays **Piano**.
* **Sustain Controls** — Toggle **Sustain Pedal (Hold)** via `Spacebar`, auto-sustain button, or damper length slider.

### C. Keyboard Views (UI Layouts)
* **Classic Piano View (Horizontal)** — 1, 2, 3, or 4 scrollable octaves with Octave Shift (`C1–C7`).
* **Compact Dual-Row View** — Stacked lower/upper octaves for narrow mobile screens.
* **Chord Pad Grid View** — Large touch-friendly pads showing chord names (`C`, `Am`, `F`, `G7`) instead of piano keys.
* **Swara / Sargam Label Toggle** — Switch key labels between:
  * *Western:* `C, D, E, F, G, A, B`
  * *Indian Sargam:* `Sa, Re, Ga, Ma, Pa, Dha, Ni`
  * *Keyboard Shortcuts:* `A, S, D, F, G, H, J`
  * *Off (Clean)*

### D. Audio & Expression Settings
* **Velocity Sensitivity** — Fixed (constant volume), Touch/Y-axis (clicking lower on a key hits harder), or MIDI velocity.
* **Transpose** — Shift pitch from `-12` to `+12` semitones.
* **Fine Tuning** — `440Hz` (Standard) or `432Hz` (Calm/Alternative).
* **FX Controls** — Reverb (Room / Hall / Plate), Delay, Chorus, Soft Pedal (Una Corda), Brightness / Tone EQ.
* **Metronome & MIDI Input** — Built-in click track (BPM + Time Signature) and Web MIDI API support for connecting physical keyboards.

---

## 4. Technical Recommendation for Real Sounds
1. **Replace pure Web Audio oscillator previews with Sampled Instruments (Soundfonts / SFZ / MP3/OGG sprites)** for acoustic & Indian instruments (especially **Tabla, Sitar, Dholak, Bansuri, Harmonium, Piano, Violin**).
2. **Use `Tone.js` (`Tone.Sampler`) or `smplr` / `soundfont-player`** for fast lazy-loading of velocity-layered audio samples with automatic pitch shifting across octaves.
3. **Keep Synth Fallbacks** only as instant previews while the real sample bank downloads in the background.