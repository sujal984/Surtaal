import "./guided.scss";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Headphones,
  RotateCcw,
  Square,
  ChevronRight,
  Star,
} from "lucide-react";
import { components, notes, type Spec } from "../instruments/registry";
import { values, inScale } from "../engine/parameters";
import * as audio from "../engine/audio";
import type { Settings } from "./settings";
import {
  readTuneScore,
  tunesForInstrument,
  tuneScoreKey,
} from "./tunes";

export type PracticeProps = {
  s: Spec;
  p: Settings;
  hint: (i?: number, next?: number) => void;
};
type Drill = { name: string; steps: number[] };

function exercises(s: Spec, p: Settings): Drill[] {
  const sound = values(s.id, p.sounds[s.id]);
  if (s.kind === "frets") {
    const strings = s.zones.map((_, i) => i);
    return [
      { name: "String order", steps: strings },
      { name: "Reverse picking", steps: strings.slice().reverse() },
      { name: "String crossings", steps: [0, 2, 1, 3, 1, 2, 0] },
    ];
  }
  if (s.kind === "drum") {
    const [a, b, c] =
      s.id === "tabla"
        ? [0, 7, 6]
        : s.id === "kit"
          ? [0, 5, 1]
          : s.id === "damru"
            ? [0, 2, 1]
            : [0, Math.min(2, s.zones.length - 1), 1];
    return [
      { name: "Alternate strokes", steps: [a, b, a, b, a, b] },
      { name: "Double strokes", steps: [a, a, b, b, a, a, b, b] },
      { name: "Three sounds", steps: [a, b, c, b, a, c, b, c] },
    ];
  }
  const scale =
    s.kind === "keys" && sound.mode === "Scale lock"
      ? notes.map((_, i) => i).filter((n) => inScale(n, sound))
      : [0, 2, 4, 5, 7, 9, 11, 12];
  const [a, b, c, d, e] = scale;
  return [
    { name: "Five notes", steps: [a, b, c, d, e] },
    { name: "Up and down", steps: [a, b, c, d, e, d, c, b, a] },
    { name: "Skip a note", steps: [a, c, e, c, b, d, c, a] },
    { name: "Full scale", steps: scale },
  ];
}
type Stats = { rounds: number; best: number };
function readScore(key: string): Stats {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (Number.isSafeInteger(saved?.rounds) && Number.isFinite(saved.best))
      return saved;
  } catch {}
  return { rounds: 0, best: 0 };
}

function scoreKey(instrument: string, drill: Drill) {
  return "surtaal-drill-v1-" + instrument + "-" + drill.steps.join("-");
}
export function Progress({
  s,
  p,
  start,
  startTune,
}: PracticeProps & {
  start: (level: number) => void;
  startTune: (tuneId: string) => void;
}) {
  const rows = exercises(s, p).map((drill) => ({
    ...drill,
    ...readScore(scoreKey(s.id, drill)),
  }));
  const tuneRows = tunesForInstrument(s).map((tune) => ({
    ...tune,
    ...readTuneScore(tuneScoreKey(s.id, tune.id)),
  }));
  const completed = rows.filter((row) => row.rounds > 0).length;
  const tunesDone = tuneRows.filter((row) => row.rounds > 0).length;
  const rounds =
    rows.reduce((sum, row) => sum + row.rounds, 0) +
    tuneRows.reduce((sum, row) => sum + row.rounds, 0);
  return (
    <div className="practice-progress">
      <strong>
        {s.name} · {tunesDone} of {tuneRows.length} tunes · {completed} of{" "}
        {rows.length} exercises
      </strong>
      <div className="progress-grid">
        {tuneRows.map((row) => (
          <button
            key={row.id}
            aria-label={
              row.name + (row.rounds ? " Best " + row.best + "%" : " Learn")
            }
            onClick={() => startTune(row.id)}
          >
            <span>{row.name}</span>
            <span className="accuracy" aria-hidden="true">
              <span style={{ width: row.best + "%" }} />
            </span>
            <span className="progress-right">
              {row.stars > 0 && (
                <span className="mini-stars" aria-hidden="true">
                  {Array.from({ length: row.stars }, (_, i) => (
                    <Star key={i} size={11} fill="currentColor" />
                  ))}
                </span>
              )}
              {row.rounds ? row.best + "%" : "Learn"}
            </span>
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
      <strong className="section-sub">Guided exercises</strong>
      <div className="progress-grid">
        {rows.map((row, i) => (
          <button
            key={row.name}
            aria-label={
              row.name + (row.rounds ? " Best " + row.best + "%" : " Try it")
            }
            onClick={() => start(i)}
          >
            <span>{row.name}</span>
            <span className="accuracy" aria-hidden="true">
              <span style={{ width: row.best + "%" }} />
            </span>
            <span>{row.rounds ? "Best " + row.best + "%" : "Try it"}</span>
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
      <small>
        {rounds} {rounds === 1 ? "round" : "rounds"} · Progress stays in this
        browser
      </small>
    </div>
  );
}
export default function Guided({
  level,
  setLevel,
  ...props
}: PracticeProps & { level: number; setLevel: (level: number) => void }) {
  const drills = useMemo(() => exercises(props.s, props.p), [props.s, props.p]);
  const drill = drills[level];
  const id = scoreKey(props.s.id, drill);
  return <Round key={id} {...props} {...{ drills, level, setLevel, id }} />;
}

function Round({
  s,
  p,
  hint,
  level,
  setLevel,
  drills,
  id,
}: PracticeProps & {
  level: number;
  setLevel: (n: number) => void;
  drills: Drill[];
  id: string;
}) {
  const { steps } = drills[level];
  const [step, advance] = useState(0),
    [errors, mistakes] = useState(0),
    [preview, listen] = useState(-1);
  const [stats, score] = useState(() => readScore(id)),
    [saved, persisted] = useState(true);
  const [feedback, say] = useState("");
  const [wrongFlash, setWrongFlash] = useState(false);
  const wrongTimer = useRef<number | undefined>(undefined);
  const cursor = useRef(0),
    wrong = useRef(0);
  const playing = preview >= 0,
    active = playing ? preview : step,
    done = step === steps.length;
  const name = useMemo(
    () => (i: number) =>
      s.kind === "drum" || s.kind === "frets"
        ? s.zones[i].name
        : i === 12
          ? "High C"
          : notes[i],
    [s],
  );
  const key = (i: number) => p.maps[s.id]?.[i] || s.zones[i].key;
  function reset() {
    cursor.current = 0;
    wrong.current = 0;
    advance(0);
    mistakes(0);
    listen(-1);
    say("");
  }
  useEffect(() => {
    hint(steps[active], steps[active + 1]);
    return () => hint();
  }, [hint, active, steps]);
  useEffect(() => {
    if (playing || done) return;
    function strike(e: Event) {
      const { i, pitch, oct, repeat } = (e as CustomEvent).detail;
      const target = steps[cursor.current];
      if (target === undefined || repeat) return;
      if (
        pitch === undefined ? i !== target : pitch !== (oct + 1) * 12 + target
      ) {
        mistakes(++wrong.current);
        say("Try " + name(target) + " again");
        setWrongFlash(true);
        window.clearTimeout(wrongTimer.current);
        wrongTimer.current = window.setTimeout(() => setWrongFlash(false), 560);
        window.dispatchEvent(
          new CustomEvent("practice-feedback", {
            detail: { type: "wrong", i, pitch },
          }),
        );
        return;
      }
      setWrongFlash(false);
      window.dispatchEvent(
        new CustomEvent("practice-feedback", {
          detail: { type: "correct", i, pitch },
        }),
      );
      say("");
      advance(++cursor.current);
      if (cursor.current === steps.length) {
        const accuracy = Math.round(
          (100 * steps.length) / (steps.length + wrong.current),
        );
        const prior = readScore(id);
        const next = {
          rounds: Math.max(prior.rounds, stats.rounds) + 1,
          best: Math.max(prior.best, stats.best, accuracy),
        };
        score(next);
        try {
          localStorage.setItem(id, JSON.stringify(next));
        } catch {
          persisted(false);
        }
      }
    }
    window.addEventListener("stroke", strike);
    return () => {
      window.removeEventListener("stroke", strike);
      window.clearTimeout(wrongTimer.current);
    };
  }, [playing, done, id, name, steps, stats]);
  useEffect(() => {
    if (!playing) return;
    const ctx = audio.context();
    const oct = Number(
      document.querySelector<HTMLElement>("section[data-focus=true]")?.dataset
        .oct ?? 4,
    );
    const voice = values(s.id, p.sounds[s.id]);
    const timers = steps.map((i, n) =>
      window.setTimeout(() => {
        listen(n);
        if (p.visual) return;
        const owner = "layer-drill-" + n;
        for (const zone of components(s.id, i))
          audio.play(
            s,
            zone,
            owner,
            ctx.currentTime,
            oct,
            0,
            0.8,
            false,
            1,
            voice,
          );
        audio.releaseAt(owner, ctx.currentTime + 0.35);
      }, n * 580),
    );
    function stop() {
      listen(-1);
    }
    timers.push(window.setTimeout(stop, steps.length * 580));
    window.addEventListener("halt", stop);
    return () => {
      timers.forEach(clearTimeout);
      audio.stopLayers();
      window.removeEventListener("halt", stop);
    };
  }, [playing, s, steps, p.visual, p.sounds]);
  return (
    <div className="guided">
      <div className="drill-controls">
        <select
          aria-label="Exercise"
          value={level}
          onChange={(e) => setLevel(+e.target.value)}
        >
          {drills.map((d, i) => (
            <option key={d.name} value={i}>
              {d.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            if (playing) {
              listen(-1);
              return;
            }
            const ctx = audio.context();
            void ctx.resume().catch(() => {
              listen(-1);
              say("Audio couldn’t start");
            });
            audio.volume(p.mute ? 0 : p.volume / 100);
            listen(0);
          }}
        >
          {playing ? <Square size={14} /> : <Headphones size={16} />}
          {playing ? "Stop preview" : p.visual ? "Show me" : "Listen"}
        </button>
        <button onClick={reset}>
          <RotateCcw size={14} />
          {done ? "Again" : "Restart"}
        </button>
        {done && (
          <button onClick={() => setLevel((level + 1) % drills.length)}>
            Next exercise
          </button>
        )}
      </div>
      <ol aria-label="Exercise steps">
        {steps.map((i, n) => (
          <li
            key={n}
            aria-current={active === n ? "step" : undefined}
            data-complete={!playing && n < step}
            data-wrong={!playing && active === n && wrongFlash}
          >
            {!playing && n < step ? <Check size={13} /> : <span>{key(i)}</span>}
            {name(i)}
          </li>
        ))}
      </ol>
      <div className="drill-summary">
        <span role="status">
          {playing
            ? "Watch the highlighted steps"
            : done
              ? "Complete · " +
                Math.round((100 * steps.length) / (steps.length + errors)) +
                "% accuracy"
              : (feedback ||
                  "Play " + name(steps[step]) + " · " + key(steps[step])) +
                " · " +
                step +
                "/" +
                steps.length}
        </span>
        <span>
          {stats.rounds
            ? stats.rounds + " completed · Best " + stats.best + "%"
            : "Play at your own pace"}
          {!saved ? " · Not saved" : ""}
        </span>
      </div>
    </div>
  );
}
