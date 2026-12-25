# Music Theory & Audio Engineering Reference Guide for Software Development

This document is a comprehensive technical reference combining **Indian Classical Music (Hindustani & Carnatic basics)** and **Western Music Theory**, structured specifically for building music software (DAWs, synthesizers, learning apps, or rhythm machines).

---

## 1. Sound, Pitch & Frequency Math

To generate sound programmatically (using Web Audio API, C++, Python, etc.), you need to map musical notes to frequencies in Hertz ($Hz$).

### The 12-Tone Equal Temperament (12-TET) Formula
In modern Western music (and electronic keyboards/harmoniums), an octave is divided into 12 equal logarithmic steps (semitones).
* **Standard Reference Pitch:** $A_4 = 440\text{ Hz}$ (MIDI note number `69`).
* **Frequency from MIDI note ($n$):**
  $$f(n) = 440 \times 2^{\frac{n - 69}{12}}$$
* **MIDI note from Frequency ($f$):**
  $$n = 69 + 12 \times \log_2\left(\frac{f}{440}\right)$$

---

## 2. Sur, Swara & Sargam (Indian Classical Notes)

In Indian music, **Sur** (or **Swara**) refers to the musical notes relative to a tonic (**Sa**). Unlike Western absolute pitch (where C is always ~261.63 Hz), **Sa** is movable depending on the singer's or instrument's scale.

### The 12 Swaras in a Saptak (Octave)
There are 7 basic notes (**Shuddha**), 4 flattened notes (**Komal**), and 1 sharpened note (**Tivra**).

| Semitone Offset | Swara Name | Full Name | Type | Western Equivalent (if Sa = C) | Symbol |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0** | **Sa** | Shadja | Achala (Fixed) | C | `S` |
| **1** | **Re** (komal) | Rishabh | Komal (Flat) | D♭ / C♯ | `r` |
| **2** | **Re** (shuddha) | Rishabh | Shuddha (Natural) | D | `R` |
| **3** | **Ga** (komal) | Gandhar | Komal (Flat) | E♭ / D♯ | `g` |
| **4** | **Ga** (shuddha) | Gandhar | Shuddha (Natural) | E | `G` |
| **5** | **Ma** (shuddha) | Madhyam | Shuddha (Natural) | F | `M` |
| **6** | **Ma** (tivra) | Madhyam | Tivra (Sharp) | F♯ / G♭ | `m` (or `M'`) |
| **7** | **Pa** | Pancham | Achala (Fixed) | G | `P` |
| **8** | **Dha** (komal) | Dhaivat | Komal (Flat) | A♭ / G♯ | `d` |
| **9** | **Dha** (shuddha) | Dhaivat | Shuddha (Natural) | A | `D` |
| **10** | **Ni** (komal) | Nishad | Komal (Flat) | B♭ / A♯ | `n` |
| **11** | **Ni** (shuddha) | Nishad | Shuddha (Natural) | B | `N` |
| **12** | **Sa'** | Taar Shadja | Next Octave | C' | `S'` |

* **Achala Swaras:** **Sa** and **Pa** never change (they have no flat or sharp variations).
* **Chala Swaras:** **Re, Ga, Dha, Ni** can be Komal (lowered by 1 semitone); **Ma** can be Tivra (raised by 1 semitone).

### Just Intonation vs. Equal Temperament (Advanced)
For authentic Indian classical instruments (Sitar, Tanpura, Sarangi), software often uses **Just Intonation** ratios relative to a chosen base frequency $f_{Sa}$:
* `S`: $1/1$
* `r`: $16/15$ (or $256/243$)
* `R`: $9/8$
* `g`: $6/5$
* `G`: $5/4$
* `M`: $4/3$
* `m`: $45/32$ (or $64/45$)
* `P`: $3/2$
* `d`: $8/5$
* `D`: $5/3$
* `n`: $9/5$ (or $16/9$)
* `N`: $15/8$

### The 3 Saptaks (Octaves)
1. **Mandra Saptak (Lower Octave):** Deep, bass notes. Notation: dot below the note (e.g., `.S`, `.P`).
2. **Madhya Saptak (Middle Octave):** Standard singing/playing range. Notation: no dot (`S`, `R`, `G`).
3. **Taar Saptak (Higher Octave):** High-pitched notes. Notation: dot above the note (e.g., `S'`, `R'`).

### Shrutis (Microtones)
An octave is theoretically divided into **22 Shrutis**—the smallest audible pitch differences used for ornamentation (**Meend** / pitch bend, **Gamak** / oscillation, **Kan Swara** / grace notes).

---

## 3. Ragas & Thaats (Scales & Melodic Frameworks)

### The 10 Thaats (Parent Scales in Hindustani Music)
In your software, a **Thaat** or **Scale** can be stored as an array of semitone offsets from `Sa` (0 to 11).

| Thaat Name | Swaras Used | Semitone Array | Western Mode Equivalent |
| :--- | :--- | :--- | :--- |
| **Bilawal** | `S R G M P D N` | `[0, 2, 4, 5, 7, 9, 11]` | Major (Ionian) |
| **Kalyan** | `S R G m P D N` | `[0, 2, 4, 6, 7, 9, 11]` | Lydian |
| **Khamaj** | `S R G M P D n` | `[0, 2, 4, 5, 7, 9, 10]` | Mixolydian |
| **Bhairav** | `S r G M P d N` | `[0, 1, 4, 5, 7, 8, 11]` | Double Harmonic Major |
| **Purvi** | `S r G m P d N` | `[0, 1, 4, 6, 7, 8, 11]` | — |
| **Marwa** | `S r G m P D N` | `[0, 1, 4, 6, 7, 9, 11]` | — |
| **Kafi** | `S R g M P D n` | `[0, 2, 3, 5, 7, 9, 10]` | Dorian |
| **Asavari** | `S R g M P d n` | `[0, 2, 3, 5, 7, 8, 10]` | Natural Minor (Aeolian) |
| **Bhairavi** | `S r g M P d n` | `[0, 1, 3, 5, 7, 8, 10]` | Phrygian |
| **Todi** | `S r g m P d N` | `[0, 1, 3, 6, 7, 8, 11]` | — |

### Data Structure for a Raga
Unlike a simple scale, a **Raga** requires extra metadata:
* **Arohana (Ascending):** Notes played going up (e.g., Yaman: `.N R G m D N S'`).
* **Avarohana (Descending):** Notes played going down (e.g., Yaman: `S' N D P m G R S`).
* **Vadi:** The most prominent/emphasized note (King note).
* **Samvadi:** The second most prominent note (Queen note).
* **Jati:** Number of notes used:
  * *Audav:* 5 notes (Pentatonic)
  * *Shadav:* 6 notes (Hexatonic)
  * *Sampurna:* 7 notes (Heptatonic)
* **Prahar (Time of Day):** Morning, Afternoon, Evening, Night.

---

## 4. Taal, Rhythm & Laya (Time Cycles)

In rhythm programming, you convert musical time into milliseconds using **BPM** (Beats Per Minute):
$$\text{Beat Duration (ms)} = \frac{60,000}{\text{BPM}}$$

### Key Taal Terminology
* **Matra:** A single beat.
* **Avartan:** One complete cycle of the taal.
* **Theka:** The standard drum pattern (played with **Bols** like *Dha, Dhin, Na, Tin, Ta*) that defines the taal.
* **Vibhag:** Sub-divisions or bars within a taal.
* **Sam (`X`):** The first beat of the cycle (highest emphasis).
* **Tali (`2`, `3`, etc.):** Clapped beats marking the start of accented vibhags.
* **Khali (`0`):** Unaccented "empty" beat (marked by a wave of the hand).

### Common Taals for Software Presets

| Taal Name | Total Matras (Beats) | Vibhag Structure | Sam / Tali / Khali Markers | Basic Theka (Bols) |
| :--- | :--- | :--- | :--- | :--- |
| **Teentaal** | 16 | `4 + 4 + 4 + 4` | `X` (1), `2` (5), `0` (9), `3` (13) | Dha Dhin Dhin Dha \| Dha Dhin Dhin Dha \| Dha Tin Tin Ta \| Ta Dhin Dhin Dha |
| **Dadra** | 6 | `3 + 3` | `X` (1), `0` (4) | Dha Dhi Na \| Dha Ti Na |
| **Keherwa** | 8 | `4 + 4` | `X` (1), `0` (5) | Dha Ge Na Ti \| Na Ka Dhi Na |
| **Rupak** | 7 | `3 + 2 + 2` | `0` (1), `2` (4), `3` (6) | Tin Tin Na \| Dhin Na \| Dhin Na |
| **Jhaptal** | 10 | `2 + 3 + 2 + 3` | `X` (1), `2` (3), `0` (6), `3` (8) | Dhi Na \| Dhi Dhi Na \| Ti Na \| Dhi Dhi Na |
| **Ektaal** | 12 | `2+2+2+2+2+2` | `X`(1), `0`(3), `2`(5), `0`(7), `3`(9), `4`(11) | Dhin Dhin \| DhaGe Tirkit \| Tu Na \| Kat Ta \| DhaGe Tirkit \| Dhi Na |

### Laya (Tempo / Speed)
* **Vilambit Laya:** Slow tempo (~30–60 BPM).
* **Madhya Laya:** Medium tempo (~80–120 BPM).
* **Drut Laya:** Fast tempo (~140–220+ BPM).

### Layakari (Rhythmic Subdivisions)
* **Thah (1x):** 1 note per beat (Quarter notes).
* **Dugun (2x):** 2 notes per beat (Eighth notes).
* **Tigun (3x):** 3 notes per beat (Triplets).
* **Chaugun (4x):** 4 notes per beat (Sixteenth notes).

---

## 5. Western Music Theory Essentials

### Chords (Triads & Seventh Chords)
Defined by semitone intervals from a **Root Note** (`0`):
* **Major Triad:** `[0, 4, 7]` (Root, Major 3rd, Perfect 5th)
* **Minor Triad:** `[0, 3, 7]` (Root, Minor 3rd, Perfect 5th)
* **Diminished Triad:** `[0, 3, 6]`
* **Augmented Triad:** `[0, 4, 8]`
* **Major 7th:** `[0, 4, 7, 11]`
* **Dominant 7th:** `[0, 4, 7, 10]`
* **Minor 7th:** `[0, 3, 7, 10]`
* **Sus2:** `[0, 2, 7]` | **Sus4:** `[0, 5, 7]`

### Time Signatures (Western Rhythm)
Written as $\frac{\text{Numerator}}{\text{Denominator}}$:
* **Numerator:** Beats per bar/measure.
* **Denominator:** Note value that gets 1 beat (`4` = quarter note, `8` = eighth note).
* **Common Signatures:** `4/4` (Standard pop/rock), `3/4` (Waltz), `6/8` (Compound duple), `5/4` or `7/8` (Odd meters).

### Note Durations (Relative to 1 Beat in 4/4)
* **Whole Note:** 4 beats
* **Half Note:** 2 beats
* **Quarter Note:** 1 beat
* **Eighth Note:** $1/2$ beat
* **Sixteenth Note:** $1/4$ beat

---

## 6. Recommended JSON Data Structure (For Your App)

Here is a clean JSON blueprint you can copy directly into your codebase to power scales, ragas, and rhythm sequencers:

```json
{
  "appConfig": {
    "referenceA4": 440.0,
    "baseSaNote": "C4",
    "baseSaMidi": 60
  },
  "swaras": [
    { "offset": 0, "short": "S", "name": "Sa", "type": "achala", "ratio": 1.0 },
    { "offset": 1, "short": "r", "name": "Komal Re", "type": "komal", "ratio": 1.0667 },
    { "offset": 2, "short": "R", "name": "Shuddha Re", "type": "shuddha", "ratio": 1.125 },
    { "offset": 3, "short": "g", "name": "Komal Ga", "type": "komal", "ratio": 1.2 },
    { "offset": 4, "short": "G", "name": "Shuddha Ga", "type": "shuddha", "ratio": 1.25 },
    { "offset": 5, "short": "M", "name": "Shuddha Ma", "type": "shuddha", "ratio": 1.3333 },
    { "offset": 6, "short": "m", "name": "Tivra Ma", "type": "tivra", "ratio": 1.4063 },
    { "offset": 7, "short": "P", "name": "Pa", "type": "achala", "ratio": 1.5 },
    { "offset": 8, "short": "d", "name": "Komal Dha", "type": "komal", "ratio": 1.6 },
    { "offset": 9, "short": "D", "name": "Shuddha Dha", "type": "shuddha", "ratio": 1.6667 },
    { "offset": 10, "short": "n", "name": "Komal Ni", "type": "komal", "ratio": 1.8 },
    { "offset": 11, "short": "N", "name": "Shuddha Ni", "type": "shuddha", "ratio": 1.875 }
  ],
  "taals": [
    {
      "name": "Teentaal",
      "beats": 16,
      "vibhags": [4, 4, 4, 4],
      "markers": { "1": "X", "5": "2", "9": "0", "13": "3" },
      "bols": [
        "Dha", "Dhin", "Dhin", "Dha",
        "Dha", "Dhin", "Dhin", "Dha",
        "Dha", "Tin", "Tin", "Ta",
        "Ta", "Dhin", "Dhin", "Dha"
      ]
    },
    {
      "name": "Keherwa",
      "beats": 8,
      "vibhags": [4, 4],
      "markers": { "1": "X", "5": "0" },
      "bols": ["Dha", "Ge", "Na", "Ti", "Na", "Ka", "Dhi", "Na"]
    }
  ]
}
```