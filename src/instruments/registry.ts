export const notes = "C C♯ D D♯ E F F♯ G G♯ A A♯ B C".split(" ");
const swaras = "Sa re Re ga Ga Ma Ma′ Pa dha Dha ni Ni".split(" ");
export function label(i: number, oct: number, sa: number) {
  return (
    notes[i] +
    (oct + Math.floor(i / 12)) +
    (sa < 0 ? "" : " · " + swaras[(i + 12 - sa) % 12])
  );
}
export type Point = [number, number];
export type Zone = {
  name: string;
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  round: boolean;
};
function instrument(
  id: string,
  name: string,
  family: string,
  hint: string,
  keys: string,
  names: string,
  coords: number[][],
  kind = "drum",
) {
  const zones: Zone[] = names.split(" ").map((n, i) => {
    const [x, y, w, h, r = 1] = coords[i];
    return {
      name: n.replaceAll("_", " "),
      key: keys[i],
      x,
      y,
      w,
      h,
      round: !!r,
    };
  });
  return { id, name, family, hint, zones, kind };
}
export type Spec = ReturnType<typeof instrument>;
const perc = "Percussion",
  strings = "Strings";
const pitched = (
  id: string,
  name: string,
  family: string,
  hint: string,
  kind: string,
) => {
  let white = 0;
  const coords = notes.map((n, i) => {
    if (kind === "keys")
      return n.includes("♯")
        ? [100 + white * 100, 180, 58, 186, 0]
        : [150 + 100 * white++, 248, 98, 322, 0];
    if (kind === "bars") return [98 + 67 * i, 250, 60, 350 - i * 15, 0];
    return [225 + 52 * i, 250, 50, 142, 0];
  });
  if (id === "sitar")
    coords.push([311, 355, 184, 28, 0], [311, 392, 184, 28, 0]);
  return instrument(
    id,
    name,
    family,
    hint,
    "AWSEDFTGYHUJK12",
    notes.map((_, i) => label(i, 4, -1)).join(" ") +
      (id === "sitar" ? " Chikari_1 Chikari_2" : ""),
    coords,
    kind,
  );
};
const fret = (bass: boolean) =>
  instrument(
    bass ? "bass" : "guitar",
    bass ? "Bass guitar" : "Acoustic guitar",
    strings,
    "Tap a fret or sweep across the strings",
    "123456",
    bass ? "E1 A1 D2 G2" : "E2 A2 D3 G3 B3 E4",
    Array.from({ length: bass ? 4 : 6 }, (_, i) => [
      500,
      350 - i * (bass ? 66 : 40),
      840,
      bass ? 66 : 40,
      0,
    ]),
    "frets",
  );
export const catalog = [
  instrument(
    "tabla",
    "Tabla",
    perc,
    "Tap a drum or press A or J",
    "ASDFGHJKL;",
    "Ge Ke Dha Dhin Ta Re Na Tin Tun Te",
    [
      [292, 139, 181, 126],
      [292, 139, 146, 107],
      [290, 140, 0, 0],
      [290, 140, 0, 0],
      [644, 137, 0, 0],
      [716, 117, 0, 0],
      [739, 133, 124, 102],
      [739, 129, 95, 80],
      [740, 129, 61, 53],
      [760, 145, 0, 0],
    ],
  ),
  instrument(
    "damru",
    "Damru",
    perc,
    "Tap either side or swipe across the waist",
    "ASJ",
    "Left Shake Right",
    [
      [230, 225, 354, 430, 0],
      [500, 220, 186, 200, 0],
      [770, 225, 354, 430, 0],
    ],
  ),
  instrument(
    "dholak",
    "Dholak",
    perc,
    "Play the centers and rims with both hands",
    "ASJKL",
    "Bass Closed Treble Slap Mute",
    [
      [242, 230, 133, 130],
      [242, 230, 178, 174],
      [758, 230, 115, 112],
      [758, 230, 152, 150],
      [500, 250, 70, 74, 0],
    ],
  ),
  instrument(
    "kit",
    "Acoustic drum kit",
    perc,
    "Tap a drum, cymbal or pedal",
    "ASDFGHJKL",
    "Kick Snare Rim Tom_1 Tom_2 Closed Open Crash Ride",
    [
      [500, 410, 92, 65],
      [285, 315, 95, 66],
      [285, 315, 114, 84],
      [401, 167, 100, 76],
      [616, 184, 108, 81],
      [123, 203, 86, 40],
      [123, 141, 86, 40],
      [225, 60, 110, 49],
      [833, 119, 134, 68],
    ],
  ),
  instrument(
    "cajon",
    "Cajón",
    perc,
    "Tap the upper corners or bass panel",
    "ASJK",
    "Left Bass Right Muted",
    [
      [398, 100, 200, 140, 0],
      [500, 320, 404, 300, 0],
      [601, 100, 202, 140, 0],
      [500, 209, 126, 64, 0],
    ],
  ),
  pitched(
    "piano",
    "Piano",
    "Keys",
    "Hold several keys or slide across them",
    "keys",
  ),
  pitched(
    "harmonium",
    "Harmonium",
    "Keys",
    "Hold a key to play with automatic bellows",
    "keys",
  ),
  fret(false),
  fret(true),
  pitched(
    "sitar",
    "Sitar",
    strings,
    "Pluck a position and drag to bend",
    "neck",
  ),
  pitched(
    "violin",
    "Violin",
    strings,
    "Hold a position for assisted bowing",
    "neck",
  ),
  pitched(
    "bansuri",
    "Bansuri",
    "Wind",
    "Slide along the assisted pitch strip",
    "neck",
  ),
  pitched(
    "xylophone",
    "Xylophone",
    perc,
    "Tap a bar or sweep across the row",
    "bars",
  ),
  instrument(
    "bongos",
    "Bongos",
    perc,
    "Tap either skin or play its rim",
    "ASJK",
    "Low Low_rim High High_rim",
    [
      [277, 202, 155, 112],
      [277, 202, 187, 143],
      [716, 202, 130, 99],
      [716, 202, 164, 128],
    ],
  ),
  instrument(
    "manjira",
    "Manjira",
    perc,
    "Strike either cymbal or pinch the center to damp",
    "AJK",
    "Left Right Damp",
    [
      [275, 240, 182, 163],
      [725, 240, 182, 163],
      [500, 240, 68, 90, 0],
    ],
  ),
  pitched(
    "marimba",
    "Marimba",
    perc,
    "Sweep the rosewood bars or tap individual notes",
    "bars",
  ),
{...fret(false),id:'electric',name:'Electric guitar'},
 ...[['tanpura','Tanpura'],['shehnai','Shehnai'],['flute','Concert flute']].map(([id,name])=>pitched(id,name,id==='tanpura'?strings:"Wind","Play the pitch strip or hold a note","neck")),
 ...[['electricpiano','Electric piano'],['organ','Pipe organ'],['pad','Synth pad']].map(([id,name])=>pitched(id,name,"Keys","Press multiple keys to layer notes","keys")),
 ...[['santoor','Santoor'],['kalimba','Kalimba'],['harp','Harp']].map(([id,name])=>pitched(id,name,id==="kalimba"?perc:strings,"Sweep across the notes or tap to play","bars")),
 ...[['mridangam','Mridangam'],['dhol','Dhol'],['congas','Congas']].map(([id,name])=>instrument(id,name,perc,"Play either head or rim","ASJK","Bass Closed Treble Slap",[[277,202,155,112],[277,202,187,143],[716,202,130,99],[716,202,164,128]])),
 ...[['shaker','Shaker'],['tambourine','Tambourine']].map(([id,name])=>instrument(id,name,perc,"Hold a pad or the instrument to repeat","ASJ",id==="shaker"?"Down Up Slap":"Tap Shake Lift",[[300,250,130,130],[500,250,130,130],[700,250,130,130]]))
];
export function components(id: string, i: number) {
  return id === "tabla" && [2, 3].includes(i) ? [0, i + 4] : [i];
}
export function anchor(s: Spec, i: number): Point {
  const { x, y } = s.zones[i];
  if (s.id === "tabla")
    return [
      [220, 136],
      [132, 140],
      [],
      [],
      [652, 180],
      [710, 109],
      [849, 129],
      [817, 125],
      [740, 129],
      [760, 145],
    ][i] as Point;
  if (
    (["dholak","bongos","congas","mridangam","dhol"].includes(s.id) && [1, 3].includes(i)) ||
    (s.id === "kit" && i === 2)
  )
    return [x + s.zones[i].w * 0.9, y];
  return [x, s.kind === "keys" && y === 248 ? 333 : y];
}
export function hit(s: Spec, x: number, y: number) {
  if (
    s.id === "damru" &&
    Math.abs(x - 500) > 93 &&
    Math.abs(y - 225) > 88 + (Math.abs(x - 500) - 93) * 0.44
  )
    return -1;
  if (s.id === "kit" && Math.abs(x - 500) < 35 && y > 440 && y <= 493) return 0;
  const matches = s.zones
    .map((z, i) => ({ ...z, i }))
    .filter(
      (z) =>
        z.w &&
        (z.round
          ? ((x - z.x) / z.w) ** 2 + ((y - z.y) / z.h) ** 2 <= 1
          : Math.abs(x - z.x) <= z.w / 2 && Math.abs(y - z.y) <= z.h / 2),
    );
  if (s.id === "tabla") {
    const indices = matches.map((z) => z.i);
    return indices.includes(8)
      ? 8
      : indices.includes(7)
        ? 7
        : indices.includes(6)
          ? 6
          : indices.includes(1)
            ? 0
            : indices.includes(0)
              ? 1
              : -1;
  }
  return matches.sort((a, b) => a.w * a.h - b.w * b.h)[0]?.i ?? -1;
}
export function pair(a: number, b: number, elapsed: number, limit: number) {
  return elapsed >= 0 &&
    elapsed <= limit &&
    (a === 0 || b === 0) &&
    [6, 7].includes(a + b)
    ? a + b - 4
    : -1;
}
