# Surtaal Music Theory, Sargam & Instrument Audit

This document records the musical rules, tuning assumptions, Taal structures, and intentional software-shortcut compromises used across Surtaal's 31 instruments.

---

## 1. Western 12-TET Pitch & Tuning Rules

- **Tuning system**: 12-tone equal temperament (12-TET).
- **Reference pitch**: `A4 = 440 Hz` by default (switchable to `432 Hz` in Settings).
- **Formula**: `freq = reference * 2^((midi - 69) / 12)`, with optional global `transpose` (`-12..+12` semitones) and fine `tuning` (`-50..+50` cents).
- **MIDI range**: Full 88-key piano covers `A0` (MIDI `21`) through `C8` (MIDI `108`).
- **Enharmonic spellings**:
  - Neutral / sharp keys use sharps: `C C♯ D D♯ E F F♯ G G♯ A A♯ B`.
  - Flat keys (e.g. **F major** for *Happy Birthday*, *Happy New Year*, *Jana Gana Mana*; **C minor** for *Tum Hi Ho*) display flat spellings (`B♭`, `E♭`, `A♭`) inside the **Learn tunes** tutor for clearer reading.

---

## 2. Indian Sargam & Movable-Sa Mapping

Surtaal maps all 12 chromatic pitch classes relative to a configurable tonic (`Sa`, stored as `tonic: 0..11` in `surtaal-v1`):

| Semitones above `Sa` | Swara symbol | Quality |
|---|---|---|
| 0 | `Sa` | Shadja (tonic) |
| 1 | `re` | Komal Rishabh |
| 2 | `Re` | Shuddha Rishabh |
| 3 | `ga` | Komal Gandhar |
| 4 | `Ga` | Shuddha Gandhar |
| 5 | `Ma` | Shuddha Madhyam |
| 6 | `Ma′` | Tivra Madhyam |
| 7 | `Pa` | Pancham (perfect 5th) |
| 8 | `dha` | Komal Dhaivat |
| 9 | `Dha` | Shuddha Dhaivat |
| 10 | `ni` | Komal Nishad |
| 11 | `Ni` | Shuddha Nishad |

**Implemented scales (`src/engine/parameters.ts`)**:
- **Major (Bilawal thaat)**: `[0, 2, 4, 5, 7, 9, 11]`
- **Minor (Asavari-like)**: `[0, 2, 3, 5, 7, 8, 10]`
- **Pentatonic (Bhupali-like)**: `[0, 2, 4, 7, 9]`
- **Bhairav**: `[0, 1, 4, 5, 7, 8, 11]`
- **Yaman**: `[0, 2, 4, 6, 7, 9, 11]`

> **Software compromise**: Movable `Sa` changes note labels and scale-guide highlights only. Intonation remains 12-TET rather than microtonal shruti tuning.

---

## 3. Taal Structure (Timing Mode)

| Taal | Beats (Matras) | Vibhag (Grouping) | Sam (`×`) | Khali (`○`) | Common feel |
|---|---:|---|---:|---:|---|
| **Dadra** | 6 | `3 + 3` | Beat 1 | Beat 4 | Light classical, waltz, celebration tunes |
| **Keharwa** | 8 | `4 + 4` | Beat 1 | Beat 5 | Folk, Bollywood, upbeat 4/4 |
| **Teentaal** | 16 | `4 + 4 + 4 + 4` | Beat 1 | Beat 9 | Hindustani classical foundation |

- **Sam (`×`)** marks the strongest accented beat (return of the cycle).
- **Khali (`○`)** marks the unaccented "wave" beat at the midpoint.
- **Timing tolerance**: Configurable `±60 ms`, `±120 ms`, or `±180 ms`.

---

## 4. Instrument Ergonomics & Software Compromises (31 Instruments)

All chromatic pitched instruments share the 1-octave home-row keyboard window (`A W S E D F T G Y H U J K` = `C` to `High C`), shifted by `Z` / `X`.

| Family | Instruments | Controls & Behavior | Known Software Compromises |
|---|---|---|---|
| **Keys (5)** | Piano, Electric piano, Harmonium, Organ, Synth pad | 1–4 octaves or 88 keys, `Space` sustain pedal (or bellows pump in manual Harmonium), `Shift` accent, velocity via touch height or MIDI. | Synthesized/procedural voices unless user loads local samples. Harmonium bellows air reserve is simulated. |
| **Indian & World Percussion (12)** | Tabla, Damru, Dholak, Mridangam, Dhol, Cajón, Acoustic drum kit, Bongos, Congas, Manjira, Shaker, Tambourine | Multi-zone heads/rims mapped to `A S D F G H J K L ;`. Tabla supports compound strokes (`Dha = Ge + Ta`, `Dhin = Ge + Tin`) within the pair window. | Tabla bays/dayan synthesis is a preview; no musician-recorded acoustic multi-dynamic bank is bundled. Damru uses a generated pellet one-shot (`public/damru-hit.wav`). |
| **Mallet / Bars (5)** | Xylophone, Marimba, Santoor, Kalimba, Harp | Horizontal bar/string sweep and tap zones mapped to the chromatic window. | Simplified physical decay tails; no sympathetic resonance bank for Santoor. |
| **Fretted Strings (3)** | Acoustic guitar, Electric guitar, Bass guitar | `1–6` (guitar) / `1–4` (bass) open strings in standard tuning (`E2 A2 D3 G3 B3 E4` / `E1 A1 D2 G2`), arrow keys change frets, `Enter` strums, `M` damps. | Preset open-chord shapes for common chords; movable barre offsets elsewhere. |
| **Melodic Strings & Wind (6)** | Sitar, Tanpura, Violin, Bansuri, Shehnai, Concert flute | Assisted chromatic pitch strip (`A–K`), pitch bend on drag/arrows, `V` pizzicato / `Space` bow on manual Violin, chikari strings (`1`/`2`) on Sitar. | **Not** musician-verified fingering charts: Bansuri has no hole chart; Sitar has no sympathetic string bank; Violin has no independent string selection. |

---

## 5. Tune Tutor Finger Mapping (`src/features/tunes.ts`)

Because learners play on a computer keyboard, the **Learn tunes** two-hand guide uses standard touch-typing ergonomics:

- **Left hand**: `Pinky` (`A`), `Ring` (`W`, `S`), `Middle` (`E`, `D`), `Index` (`F`, `T`, `G`)
- **Right hand**: `Index` (`Y`, `H`, `U`), `Middle` (`J`), `Ring` (`K`), `Pinky` (`;`)
- **Thumbs**: `Space` (sustain / compound stroke)

> These are **computer keyboard** fingerings designed to reduce hand strain during browser practice, not acoustic piano 1–5 fingerings.
