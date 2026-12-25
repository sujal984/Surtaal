import {
  catalog,
  anchor,
  components,
  hit,
  pair,
  label,
} from "../src/instruments/registry.ts";
import { existsSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
assert.equal(catalog.length, 31);
assert.equal(new Set(catalog.map((s) => s.id)).size, 31);
const [tabla, damru] = catalog;
assert.equal(hit(tabla, 520, 150), -1);
assert.equal(hit(tabla, 220, 135), 0);
assert.equal(hit(tabla, 740, 129), 8);
assert.equal(hit(tabla, 817, 130), 7);
assert.equal(hit(tabla, 300, 290), -1);
assert.equal(hit(damru, 500, 200), 1);
for (const point of [
  [849, 133],
  [739, 42],
  [739, 226],
])
  assert.equal(hit(tabla, ...point), 6);
assert.deepEqual(components("tabla", 2), [0, 6]);
assert.equal(pair(0, 7, 30, 45), 3);
assert.equal(pair(6, 0, 45, 45), 2);
assert.equal(pair(0, 7, 100, 45), -1);
assert.equal(label(2, 4, 2), "D4 · Sa");
assert.equal(label(12, 4, 0), "C5 · Sa");
const slots = [];
for (const s of catalog) {
  assert.equal(s.zones.length, new Set(s.zones.map((z) => z.key)).size);
  for (const [i, z] of s.zones.entries()) {
    assert.ok(z.key);
    for (const j of components(s.id, i)) {
      const point = anchor(s, j);
      assert.ok(point.length === 2 && point.every(Number.isFinite));
      assert.ok(hit(s, ...point) >= 0, s.name + " " + z.name);
    }
    if (components(s.id, i).length !== 1) continue;
    const base =
      s.kind === "frets"
        ? (s.id === "bass" ? [28, 33, 38, 43] : [40, 45, 50, 55, 59, 64])[i]
        : 0;
    const pitches =
      s.kind === "drum"
        ? [null]
        : base
          ? Array.from({ length: 14 }, (_, n) => base + n)
          : s.kind==="keys"?Array.from({length:8},(_,n)=>(n+1)*12+i).filter(n=>n>=21&&n<=108): [48, 60, 72].map((n) => n + (i > 12 ? (i === 13 ? 19 : 24) : i));
    for (const midi of pitches)
      for (const dynamic of s.id === "tabla"
        ? ["soft", "normal", "accent"]
        : ["normal"])
        for (const take of s.id === "tabla" ? [1, 2] : [1]) {
          slots.push({
            instrument: s.id,
            action: i,
            articulation:
              s.kind === "drum" || i > 12
                ? z.name
                : base
                  ? "string " + (i + 1)
                  : "note " + i,
            midi,
            dynamic,
            take,
          });
        }
  }
}
const path = "docs/samples.json";
if (process.argv.includes("--write"))
  writeFileSync(
    path,
    JSON.stringify(
      {
        defaults: {
          status: "missing",
          file: null,
          source: null,
          owner: null,
          performer: null,
          permission: null,
          distribution: false,
          attribution: null,
          gain: 1,
          loop: null,
          tuning: "12-TET A4=440 for pitched sounds",
        },
        slots,
        previews: [
          {
            instrument: "damru",
            file: "public/damru-hit.wav",
            source: "Sound · isolated generated pellet impact",
            actions: ["Left", "Shake", "Right"],
            status: "generated preview, not a field recording",
            trimFrames: 1951,
          },
        ],
      },
      null,
      2,
    ),
  );
const manifest = JSON.parse(readFileSync(path));
assert.ok(existsSync(manifest.previews[0].file));
assert.equal(manifest.slots.length, slots.length);
let missing = 0;
for (const [i, entry] of manifest.slots.entries()) {
  for (const [key, value] of Object.entries(slots[i]))
    assert.equal(entry[key], value);
  const asset = { ...manifest.defaults, ...entry };
  if (!asset.file) {
    missing++;
    continue;
  }
  assert.ok(existsSync(asset.file));
  assert.ok(
    asset.source && asset.owner && asset.permission && asset.distribution,
  );
  if (asset.loop)
    assert.ok(
      asset.loop.start >= 0 &&
        asset.loop.end > asset.loop.start &&
        asset.loop.end <= asset.duration,
    );
}
console.log(
  "31 instrument maps passed. Unassigned custom recording slots:",
  missing,
  "of",
  slots.length,
  "See docs/samples.json",
);
if (process.argv.includes("--require-samples")) assert.equal(missing, 0);
