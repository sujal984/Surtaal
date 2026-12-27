import type { Spec } from "../instruments/registry";

export type TuneCategory = "Classics" | "Festive" | "Bollywood" | "Rhythm";
export type TuneDifficulty = "Easy" | "Medium";

export type TunePhrase = {
  label?: string;
  notes: number[];
};

export type Tune = {
  id: string;
  name: string;
  subtitle: string;
  category: TuneCategory;
  difficulty: TuneDifficulty;
  bpm: number;
  tonic?: number;
  scale?: "Major" | "Minor" | "Pentatonic" | "Bhairav" | "Yaman";
  useFlats?: boolean;
  recommendedOctave?: number;
  recommendedSpan?: number;
  phrases: TunePhrase[];
};

const FLAT_NOTES = [
  "C",
  "D♭",
  "D",
  "E♭",
  "E",
  "F",
  "G♭",
  "G",
  "A♭",
  "A",
  "B♭",
  "B",
  "High C",
];
const SHARP_NOTES = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
  "High C",
];
const SWARAS = [
  "Sa",
  "re",
  "Re",
  "ga",
  "Ga",
  "Ma",
  "Ma′",
  "Pa",
  "dha",
  "Dha",
  "ni",
  "Ni",
];

export function formatTuneNote(
  noteIndex: number,
  tune: Tune,
  sargam: boolean,
): string {
  if (sargam) {
    const tonic = tune.tonic ?? 0;
    const swara = SWARAS[(noteIndex + 12 - tonic) % 12];
    return noteIndex === 12 && tonic === 0 ? "Sȧ" : swara;
  }
  const table = tune.useFlats ? FLAT_NOTES : SHARP_NOTES;
  return table[noteIndex] ?? "";
}

export type FingerId =
  | "LP"
  | "LR"
  | "LM"
  | "LI"
  | "LT"
  | "RT"
  | "RI"
  | "RM"
  | "RR"
  | "RP";

export type FingerInfo = {
  id: FingerId;
  hand: "Left" | "Right";
  name: string;
  label: string;
};

const FINGERS: Record<FingerId, FingerInfo> = {
  LP: { id: "LP", hand: "Left", name: "Pinky", label: "Left Pinky" },
  LR: { id: "LR", hand: "Left", name: "Ring", label: "Left Ring" },
  LM: { id: "LM", hand: "Left", name: "Middle", label: "Left Middle" },
  LI: { id: "LI", hand: "Left", name: "Index", label: "Left Index" },
  LT: { id: "LT", hand: "Left", name: "Thumb", label: "Left Thumb" },
  RT: { id: "RT", hand: "Right", name: "Thumb", label: "Right Thumb" },
  RI: { id: "RI", hand: "Right", name: "Index", label: "Right Index" },
  RM: { id: "RM", hand: "Right", name: "Middle", label: "Right Middle" },
  RR: { id: "RR", hand: "Right", name: "Ring", label: "Right Ring" },
  RP: { id: "RP", hand: "Right", name: "Pinky", label: "Right Pinky" },
};

const KEY_TO_FINGER: Record<string, FingerId> = {
  // Number row
  "1": "LP",
  "2": "LR",
  "3": "LM",
  "4": "LI",
  "5": "LI",
  "6": "RI",
  "7": "RI",
  "8": "RM",
  "9": "RR",
  "0": "RP",
  // Top letter row
  Q: "LP",
  W: "LR",
  E: "LM",
  R: "LI",
  T: "LI",
  Y: "RI",
  U: "RI",
  I: "RM",
  O: "RR",
  P: "RP",
  // Home row
  A: "LP",
  S: "LR",
  D: "LM",
  F: "LI",
  G: "LI",
  H: "RI",
  J: "RI",
  K: "RM",
  L: "RR",
  ";": "RP",
  // Bottom row
  Z: "LP",
  X: "LR",
  C: "LM",
  V: "LI",
  B: "LI",
  N: "RI",
  M: "RI",
  ",": "RM",
  ".": "RR",
  "/": "RP",
  " ": "RT",
};

export function fingerForKey(key: string): FingerInfo {
  const normalized = key.trim().toUpperCase();
  const id = KEY_TO_FINGER[normalized] ?? (key === " " ? "RT" : "RI");
  return FINGERS[id];
}

export function flattenTune(tune: Tune): number[] {
  return tune.phrases.flatMap((phrase) => phrase.notes);
}

/**
 * Index of the phrase start in the flattened step array,
 * so the UI can show clean musical line breaks.
 */
export function phraseStarts(tune: Tune): Map<number, string> {
  const map = new Map<number, string>();
  let idx = 0;
  for (const phrase of tune.phrases) {
    if (phrase.label) map.set(idx, phrase.label);
    idx += phrase.notes.length;
  }
  return map;
}

const MELODY_TUNES: Tune[] = [
  {
    id: "happy-birthday",
    name: "Happy Birthday",
    subtitle: "Classic celebration tune · F major",
    category: "Festive",
    difficulty: "Easy",
    bpm: 112,
    tonic: 5,
    scale: "Major",
    useFlats: true,
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      { label: "Happy birthday to you", notes: [0, 0, 2, 0, 5, 4] },
      { label: "Happy birthday to you", notes: [0, 0, 2, 0, 7, 5] },
      { label: "Happy birthday dear friend", notes: [0, 0, 12, 9, 5, 4, 2] },
      { label: "Happy birthday to you", notes: [10, 10, 9, 5, 7, 5] },
    ],
  },
  {
    id: "happy-new-year",
    name: "Happy New Year",
    subtitle: "Festive holiday tune · F major",
    category: "Festive",
    difficulty: "Easy",
    bpm: 120,
    tonic: 5,
    scale: "Major",
    useFlats: true,
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      { label: "Line 1", notes: [0, 5, 5, 7, 5, 4, 2, 2] },
      { label: "Line 2", notes: [2, 7, 7, 9, 7, 5, 4, 0] },
      { label: "Line 3", notes: [0, 9, 9, 10, 9, 7, 5, 2] },
      { label: "And a Happy New Year", notes: [0, 0, 2, 7, 4, 5] },
    ],
  },
  {
    id: "twinkle",
    name: "Twinkle Twinkle",
    subtitle: "Best first melody · C major",
    category: "Classics",
    difficulty: "Easy",
    bpm: 108,
    tonic: 0,
    scale: "Major",
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      { label: "Twinkle twinkle little star", notes: [0, 0, 7, 7, 9, 9, 7] },
      { label: "How I wonder what you are", notes: [5, 5, 4, 4, 2, 2, 0] },
      { label: "Up above the world so high", notes: [7, 7, 5, 5, 4, 4, 2] },
      { label: "Like a diamond in the sky", notes: [7, 7, 5, 5, 4, 4, 2] },
      { label: "Twinkle twinkle little star", notes: [0, 0, 7, 7, 9, 9, 7] },
      { label: "How I wonder what you are", notes: [5, 5, 4, 4, 2, 2, 0] },
    ],
  },
  {
    id: "kal-ho-naa-ho",
    name: "Kal Ho Naa Ho",
    subtitle: "Bollywood · C major theme",
    category: "Bollywood",
    difficulty: "Easy",
    bpm: 96,
    tonic: 0,
    scale: "Major",
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      {
        label: "Har ghadi badal rahi hai",
        notes: [4, 5, 7, 7, 7, 7, 5, 4, 2, 4, 5, 4],
      },
      {
        label: "Chhaanv hai kabhi, kabhi hai dhoop",
        notes: [4, 5, 7, 7, 7, 9, 7, 5, 4, 5, 7, 5],
      },
      { label: "Kal ho naa ho", notes: [7, 9, 11, 12, 11, 9, 7] },
      { label: "Ending phrase", notes: [5, 7, 9, 7, 5, 4, 2, 0] },
    ],
  },
  {
    id: "tum-hi-ho",
    name: "Tum Hi Ho",
    subtitle: "Bollywood · C minor motif",
    category: "Bollywood",
    difficulty: "Medium",
    bpm: 92,
    tonic: 0,
    scale: "Minor",
    useFlats: true,
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      { label: "Hum tere bin ab reh nahi sakte", notes: [0, 3, 5, 3, 2, 0] },
      { label: "Tere bina kya wajood mera", notes: [0, 3, 5, 3, 2, 3, 5, 7] },
      { label: "Kyunki tum hi ho", notes: [7, 8, 7, 5, 3, 5, 3, 2, 0] },
      { label: "Ab tum hi ho", notes: [3, 3, 2, 0] },
      { label: "Zindagi ab tum hi ho", notes: [0, 3, 5, 3, 2, 0] },
    ],
  },
  {
    id: "tujhe-dekha-to",
    name: "Tujhe Dekha To",
    subtitle: "Bollywood · C major classic",
    category: "Bollywood",
    difficulty: "Medium",
    bpm: 106,
    tonic: 0,
    scale: "Major",
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      {
        label: "Tujhe dekha to yeh jaana sanam",
        notes: [0, 4, 7, 7, 9, 7, 5, 4, 2, 4],
      },
      {
        label: "Pyaar hota hai deewana sanam",
        notes: [0, 4, 7, 7, 9, 7, 5, 4, 2, 0],
      },
      {
        label: "Ab yahaan se kahaan jaayein hum",
        notes: [4, 5, 7, 9, 7, 5, 4, 5, 7],
      },
      {
        label: "Teri baahon mein mar jaayein hum",
        notes: [7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0],
      },
    ],
  },
  {
    id: "lag-ja-gale",
    name: "Lag Ja Gale",
    subtitle: "Bollywood · C major classic",
    category: "Bollywood",
    difficulty: "Easy",
    bpm: 88,
    tonic: 0,
    scale: "Major",
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      { label: "Lag ja gale ke phir yeh", notes: [0, 2, 4, 7, 5, 4, 2, 0] },
      { label: "Haseen raat ho na ho", notes: [4, 5, 7, 9, 7, 5, 4, 2] },
      { label: "Shaayad phir is janam mein", notes: [2, 4, 5, 9, 7, 5, 4, 2] },
      { label: "Mulaaqaat ho na ho", notes: [0, 2, 4, 7, 5, 4, 2, 0] },
    ],
  },
  {
    id: "jana-gana-mana",
    name: "Jana Gana Mana",
    subtitle: "Opening lines · F major",
    category: "Classics",
    difficulty: "Easy",
    bpm: 96,
    tonic: 5,
    scale: "Major",
    useFlats: true,
    recommendedOctave: 4,
    recommendedSpan: 2,
    phrases: [
      {
        label: "Jana gana mana adhinaayaka",
        notes: [5, 7, 9, 9, 9, 9, 9, 9, 9, 7, 9, 10],
      },
      {
        label: "Bhaarata bhaagya vidhaataa",
        notes: [9, 9, 9, 7, 7, 7, 4, 7, 5],
      },
    ],
  },
];

function drumTunes(s: Spec): Tune[] {
  const max = s.zones.length - 1;
  const pick = (i: number) => Math.min(max, i);
  if (s.id === "tabla") {
    return [
      {
        id: "dadra",
        name: "Dadra Taal",
        subtitle: "6-beat waltz · Happy Birthday groove",
        category: "Rhythm",
        difficulty: "Easy",
        bpm: 96,
        phrases: [
          { label: "Dha Dhin Na", notes: [2, 3, 6] },
          { label: "Dha Tin Na", notes: [2, 7, 6] },
        ],
      },
      {
        id: "keharwa",
        name: "Keharwa Taal",
        subtitle: "8-beat Bollywood groove",
        category: "Bollywood",
        difficulty: "Easy",
        bpm: 108,
        phrases: [
          { label: "Dha Ge Na Tin", notes: [2, 0, 6, 7] },
          { label: "Na Ke Dhin Na", notes: [6, 1, 3, 6] },
        ],
      },
      {
        id: "teentaal",
        name: "Teentaal",
        subtitle: "16-beat classical cycle",
        category: "Classics",
        difficulty: "Medium",
        bpm: 112,
        phrases: [
          { label: "Dha Dhin Dhin Dha", notes: [2, 3, 3, 2] },
          { label: "Dha Dhin Dhin Dha", notes: [2, 3, 3, 2] },
          { label: "Dha Tin Tin Ta", notes: [2, 7, 7, 4] },
          { label: "Ta Dhin Dhin Dha", notes: [4, 3, 3, 2] },
        ],
      },
    ];
  }
  const a = pick(0),
    b = pick(1),
    c = pick(2),
    d = pick(5);
  return [
    {
      id: "bollywood-groove",
      name: "Bollywood 4/4",
      subtitle: "Simple upbeat song groove",
      category: "Bollywood",
      difficulty: "Easy",
      bpm: 108,
      phrases: [
        { label: "Bar 1", notes: [a, d, b, d, a, d, b, d] },
        { label: "Bar 2", notes: [a, a, b, c, a, d, b, d] },
      ],
    },
    {
      id: "birthday-waltz",
      name: "Happy Birthday Beat",
      subtitle: "3/4 waltz pulse",
      category: "Festive",
      difficulty: "Easy",
      bpm: 112,
      phrases: [
        { label: "1-2-3 · 1-2-3", notes: [a, b, c, a, b, c] },
        { label: "Turnaround", notes: [a, c, b, a, b, c] },
      ],
    },
    {
      id: "party-groove",
      name: "Happy New Year Beat",
      subtitle: "Festive steady beat",
      category: "Festive",
      difficulty: "Medium",
      bpm: 120,
      phrases: [
        { label: "Verse", notes: [a, b, a, b, a, b, c, b] },
        { label: "Chorus", notes: [a, a, b, c, a, a, b, c] },
      ],
    },
  ];
}

function fretTunes(s: Spec): Tune[] {
  const max = s.zones.length - 1;
  const pick = (i: number) => Math.min(max, i);
  return [
    {
      id: "string-birthday",
      name: "Happy Birthday",
      subtitle: "Easy open-string waltz arpeggio",
      category: "Festive",
      difficulty: "Easy",
      bpm: 104,
      phrases: [
        { label: "Pattern 1", notes: [pick(0), pick(2), pick(3), pick(2)] },
        { label: "Pattern 2", notes: [pick(1), pick(2), pick(3), pick(4)] },
      ],
    },
    {
      id: "bollywood-strum",
      name: "Bollywood Arpeggio",
      subtitle: "Flowing romantic ballad pattern",
      category: "Bollywood",
      difficulty: "Easy",
      bpm: 92,
      phrases: [
        { label: "Ascending", notes: [pick(0), pick(2), pick(3), pick(4)] },
        { label: "Descending", notes: [pick(5), pick(4), pick(3), pick(2)] },
      ],
    },
    {
      id: "new-year-groove",
      name: "Happy New Year",
      subtitle: "Upbeat festival picking",
      category: "Festive",
      difficulty: "Medium",
      bpm: 116,
      phrases: [
        { label: "Part 1", notes: [pick(0), pick(1), pick(2), pick(1)] },
        { label: "Part 2", notes: [pick(3), pick(2), pick(4), pick(3)] },
      ],
    },
  ];
}

export function tunesForInstrument(s: Spec): Tune[] {
  if (s.kind === "drum") return drumTunes(s);
  if (s.kind === "frets") return fretTunes(s);
  return MELODY_TUNES;
}

export type TuneStats = { rounds: number; best: number; stars: number };

export function tuneScoreKey(instrumentId: string, tuneId: string) {
  return `surtaal-tune-v1-${instrumentId}-${tuneId}`;
}

export function starsForAccuracy(accuracy: number): number {
  if (accuracy >= 95) return 3;
  if (accuracy >= 80) return 2;
  return 1;
}

export function readTuneScore(key: string): TuneStats {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (
      saved &&
      Number.isSafeInteger(saved.rounds) &&
      Number.isFinite(saved.best)
    ) {
      return {
        rounds: saved.rounds,
        best: saved.best,
        stars: Number.isSafeInteger(saved.stars)
          ? saved.stars
          : saved.rounds > 0
            ? starsForAccuracy(saved.best)
            : 0,
      };
    }
  } catch {}
  return { rounds: 0, best: 0, stars: 0 };
}

export function saveTuneScore(key: string, accuracy: number): TuneStats {
  const prior = readTuneScore(key);
  const best = Math.max(prior.best, accuracy);
  const next: TuneStats = {
    rounds: prior.rounds + 1,
    best,
    stars: Math.max(prior.stars, starsForAccuracy(accuracy)),
  };
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {}
  return next;
}
