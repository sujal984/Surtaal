import { Context, GrainPlayer, Player } from "tone";
import * as audio from "../../engine/audio";
import { noteName } from "../Keybed";
import { values, type Sound } from "../../engine/parameters";
import type { Spec } from "../../instruments/registry";

type Note = {
  at: number;
  midi: number;
  sargam: string;
  duration: number;
  velocity: number;
};
type Hit = { at: number; stroke: "low" | "bright" | "skin"; velocity: number };
export type Section = {
  verseNumber: number;
  title: string;
  start: number;
  end: number;
  bpm: number;
  lines: { text: string; latin: string }[];
  melodyNotes: Note[];
  percussionPattern: Hit[];
};
type Cue = { time: number; note?: Note; hit?: Hit };
export type Mode = "mix" | "solo" | "both";
export type Session = { stop: () => void; position: () => number };
type Options = {
  sections: Section[];
  offset: number;
  end: number;
  speed: number;
  root: number;
  mode: Mode;
  visual: boolean;
  track?: AudioBuffer;
  current: () => { s: Spec; sound?: Sound };
  highlight: (i: number, label: string, midi?: number) => void;
};

let shared: Context | undefined;
function instrumentPad(s: Spec, hit: Hit) {
  const pads: Record<string, number[]> = {
    tabla: [0, 6, 7],
    kit: [0, 5, 1],
    cajon: [1, 0, 2],
    damru: [0, 2, 1],
    manjira: [0, 1, 1],
    tambourine: [0, 2, 1],
    shaker: [0, 1, 2],
  };
  return (pads[s.id] ?? [0, 3, 2])[
    hit.stroke === "low" ? 0 : hit.stroke === "bright" ? 1 : 2
  ];
}
function stringIndex(s: Spec, n: number) {
  const strings = s.id === "bass" ? [28, 33, 38, 43] : [40, 45, 50, 55, 59, 64];
  return Math.max(
    0,
    strings.findLastIndex((m) => m <= n),
  );
}

// Only events extracted from the recording enter this transport. All offsets are in source seconds.
export function startSession({
  sections,
  offset,
  end,
  speed,
  root,
  mode,
  visual,
  track,
  current,
  highlight,
}: Options): Session {
  const ac = audio.context();
  const context = (shared ??= new Context({
    context: ac,
    lookAhead: 0.055,
    updateInterval: 0.018,
  }));
  let alive = true,
    serial = 0;
  const events: Cue[] = [];
  for (const v of sections) {
    for (const note of v.melodyNotes) {
      const at = v.start + note.at;
      if (at >= offset && at < end)
        events.push({ time: (at - offset) / speed, note });
    }
    for (const hit of v.percussionPattern) {
      const at = v.start + hit.at;
      if (at >= offset && at < end)
        events.push({ time: (at - offset) / speed, hit });
    }
  }
  const shift = root - 2;
  events.sort((a, b) => a.time - b.time);
  function trigger(time: number, event: Cue) {
    if (!alive) return;
    const { s, sound } = current();
    const { note, hit } = event;
    if (s.kind === "drum" ? !hit : !note) return;
    const midi = note ? note.midi + shift - (s.id === "bass" ? 24 : 0) : 0;
    const i = hit
      ? instrumentPad(s, hit)
      : s.kind === "frets"
        ? stringIndex(s, midi)
        : midi % 12;
    const label = note ? note.sargam + " · " + noteName(midi) : s.zones[i].name;
    context.draw.schedule(() => {
      if (alive && current().s.id === s.id)
        highlight(i, label, s.kind === "keys" ? midi : undefined);
    }, time);
    if (visual || mode === "mix") return;
    const strength =
      Math.sqrt((note ?? hit)!.velocity) * (mode === "both" ? 0.6 : 1);
    const owner = "layer-tandav-" + ++serial;
    audio.play(
      s,
      i,
      owner,
      time,
      4,
      0,
      strength,
      false,
      strength,
      values(s.id, sound),
      note ? midi : undefined,
    );
    if (note) audio.releaseAt(owner, time + note.duration / speed);
  }
  const when = context.now() + 0.04;
  const backing =
    track && !visual && mode !== "solo"
      ? speed === 1 && !shift
        ? new Player({ context, url: track })
        : new GrainPlayer({
            context,
            url: track,
            grainSize: 0.105,
            overlap: 0.045,
            playbackRate: speed,
            detune: shift * 100,
          })
      : undefined;
  if (backing) {
    backing.volume.value = mode === "both" ? -6 : -2;
    backing.connect(audio.output());
    backing.start(
      when,
      offset * (backing instanceof GrainPlayer ? 1 / speed : 1),
      (end - offset) / speed,
    );
  }
  // Schedule a short window so seeking never needs to rebuild a Tone transport.
  let cursor = 0;
  function schedule() {
    const now = ac.currentTime;
    while (cursor < events.length && when + events[cursor].time <= now + 0.1) {
      const event = events[cursor++];
      const at = when + event.time;
      if (at >= now - 0.06) trigger(Math.max(now, at), event);
    }
  }
  schedule();
  const timer = window.setInterval(schedule, 25);
  return {
    position: () =>
      Math.min(end, offset + Math.max(0, ac.currentTime - when) * speed),
    stop: () => {
      if (!alive) return;
      alive = false;
      clearInterval(timer);
      backing?.dispose();
      audio.stopLayers();
    },
  };
}
