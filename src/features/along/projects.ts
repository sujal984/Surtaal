import {soundSchema} from "../../engine/parameters"
import { z } from "zod";
import { catalog } from "../../instruments/registry";
export const spec = (id: string) => catalog.find((s) => s.id === id)!;
const text = z.string().trim().min(1).max(300);
const time = z.number().min(0).max(7200);
const action = z.number().int().min(0).max(64);
const instrument = z.string().refine((id) => !!spec(id));
const target = z
  .object({ id: instrument, i: action })
  .refine((v) => !!spec(v.id)?.zones[v.i]);
export const chapter = z.object({
  name: text,
  caption: text,
  reaction: text,
  scene: z.enum(["station", "river", "forest"]),
  targets: z.array(target).min(1).max(32),
  narration: z.string().max(120).optional(),
});
const marker = z
  .object({ at: time, id: instrument, i: action })
  .refine((v) => !!spec(v.id)?.zones[v.i]);
const event = z
  .object({
    at: time,
    id: instrument,
    i: action,
    phase: z.enum(["start", "end", "bend"]),
    owner: text,
    point: z
      .tuple([z.number().min(0).max(1), z.number().min(0).max(1)])
      .optional(),
    strength: z.number().min(0).max(2).optional(),
    oct: z.number().int().min(0).max(7).optional(),
pitches:z.array(z.number().int().min(21).max(108)).min(1).max(4).optional(),sound:soundSchema.optional(),
    pizz: z.boolean().optional(),
    fret: z.number().int().min(0).max(13).optional(),
    cents: z.number().min(-500).max(500).optional(),
  })
  .refine((v) => !!spec(v.id)?.zones[v.i]);
const track = z.object({
  name: text,
  mute: z.boolean(),
  solo: z.boolean(),
  level: z.number().min(0).max(1),
  events: z.array(event).max(50000),
});
export const schema = z
  .object({
    version: z.literal(1),
    key: text,
    title: text,
    duration: time,
    source: z.string().max(400),
    chapters: z.array(chapter).max(60),
    choices: z.tuple([text, text]),
    choice: z.number().int().min(0).max(1),
    step: z.number().int().nonnegative(),
    ending: text,
    guide: z.array(marker).max(10000),
    tracks: z.array(track).max(40),
    progress: z
      .array(
        z.object({
          at: time,
          step: z.number().int().nonnegative(),
          choice: z.number().int().min(0).max(1),
        }),
      )
      .max(2000),
    favorite: z.boolean(),
    difficulty: z.enum(["Easy", "Medium", "Advanced"]),
    tolerance: z.number().min(40).max(500),
  })
  .refine(
    (p) =>
      p.step <= p.chapters.length &&
      (p.source
        ? p.duration > 0 && !p.chapters.length
        : p.chapters.length > 0) &&
      p.guide.every((m) => m.at <= p.duration) &&
      p.progress.every(
        (m) => m.step <= p.chapters.length && m.at <= p.duration,
      ) &&
      p.tracks.reduce((sum, t) => sum + t.events.length, 0) <= 100000 &&
      p.tracks.every((t) =>
        t.events.every(
          (e, i) => e.at <= p.duration && (!i || e.at >= t.events[i - 1].at),
        ),
      ),
  );
export type Project = z.infer<typeof schema>;
export type NoteEvent = z.infer<typeof event>;
export type Track = z.infer<typeof track>;
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
export function blank(title: string): Project {
  return {
    version: 1,
    key: uid(),
    title,
    source: "",
    duration: 0,
    choices: ["Sunrise", "Twilight"],
    choice: 0,
    step: 0,
    ending: "The light carries all the way home.",
    chapters: [],
    guide: [],
    tracks: [],
    progress: [],
    favorite: false,
    difficulty: "Easy",
    tolerance: 140,
  };
}
function story(
  key: string,
  title: string,
  scene: "station" | "forest" | "river",
  choices: [string, string],
  ending: string,
  scenes: [string, string, string, number][],
) {
  const p = blank(title);
  p.key = key;
  p.choices = choices;
  p.ending = ending;
  p.chapters = scenes.map(([name, caption, reaction, i]) => ({
    name,
    caption,
    reaction,
    scene,
    targets: catalog.map((s) => ({
      id: s.id,
      i:
        s.id === "tabla"
          ? i
          : i === 0
            ? 0
            : i === 6
              ? Math.min(2, s.zones.length - 1)
              : s.zones.length - 1,
    })),
  }));
  return p;
}
export const stories = [
  story(
    "train",
    "The Monsoon Train",
    "station",
    ["Hill window", "Valley window"],
    "A green signal glows. The village children wave you home.",
    [
      [
        "A dry platform",
        "A raindrop lands on the carriage roof.",
        "A bead of rain rolls down the glass.",
        6,
      ],
      [
        "Inside the tunnel",
        "The last carriage vanishes into the hill. Send an echo through the dark.",
        "Daylight spills through the tunnel.",
        0,
      ],
      [
        "The hillside stop",
        "The stationmaster lifts his flag. Answer the signal.",
        "The train draws up beneath the mango trees.",
        2,
      ],
    ],
  ),
  story(
    "lights",
    "The Lantern Festival",
    "river",
    ["Saffron", "Rose"],
    "The far bank shines back. Every boat finds its way.",
    [
      [
        "The workshop",
        "A paper lantern waits on the bench. Wake its tiny flame.",
        "The paper warms around your light.",
        8,
      ],
      [
        "At the steps",
        "The river laps at your ankles. Give the lantern a gentle push.",
        "The current catches the lantern.",
        6,
      ],
      [
        "A hundred reflections",
        "The far bank is dark. Call the other lanterns out.",
        "Lights ripple all the way across.",
        3,
      ],
    ],
  ),
  story(
    "bell",
    "The Lost Jungle Bell",
    "forest",
    ["Fern trail", "Bamboo trail"],
    "A little brass bell swings from the banyan. Your search is over.",
    [
      [
        "Fresh tracks",
        "Brush the leaves aside to find the tracks.",
        "A line of small hoofprints curves ahead.",
        4,
      ],
      [
        "The hidden bridge",
        "Test the first plank before you cross the ravine.",
        "The bridge holds. Something glints ahead.",
        0,
      ],
      [
        "The clearing",
        "A thread of gold peeks through the leaves. Give the branch a tap.",
        "A bell slips into the sunlight.",
        7,
      ],
    ],
  ),
];
let database: Promise<IDBDatabase> | undefined;
function db() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("surtaal-projects", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("projects");
      req.result.createObjectStore("files");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
export async function storage<T>(key: string, value?: T, table = "projects") {
  const database = await db();
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(
      table,
      value === undefined ? "readonly" : "readwrite",
    );
    const tableRef = transaction.objectStore(table);
    const req =
      value !== undefined
        ? tableRef.put(value, key)
        : key
          ? tableRef.get(key)
          : tableRef.getAll();
    transaction.oncomplete = () => resolve(req.result);
    transaction.onabort = () => reject(transaction.error);
  });
}
export async function inspect(file: File) {
  if (!file.size || file.size > 96e6 || !file.type.startsWith("audio/"))
    throw Error("Choose a browser-supported audio file under 96 MB.");
  const el = new Audio(),
    url = URL.createObjectURL(file);
  try {
    return await new Promise<number>((resolve, reject) => {
      const fail = () =>
        reject(
          Error(
            "Cannot read this audio. Choose another file up to two hours long.",
          ),
        );
      const timer = setTimeout(fail, 12000);
      el.oncanplay = () => {
        clearTimeout(timer);
        if (el.duration > 0 && el.duration <= 7200) resolve(el.duration);
        else fail();
      };
      el.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      el.src = url;
    });
  } finally {
    el.removeAttribute("src");
    el.load();
    URL.revokeObjectURL(url);
  }
}
export function download(p: Project) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(schema.parse(p))], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "surtaal-project.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
