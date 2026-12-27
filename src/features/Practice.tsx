import { useState, useEffect, useRef } from "react";
import { noteName } from "./Keybed";
import * as audio from "../engine/audio";
import Guided, { Progress, type PracticeProps } from "./Guided";
import TuneTutor from "./TuneTutor";
const cycles = [
  ["Dadra", 6, 3],
  ["Keharwa", 8, 4],
  ["Teentaal", 16, 4],
] as const;
export const practiceModes = {
  "#tunes": "Learn tunes",
  "#guided": "Guided exercises",
  "#timing": "Timing",
  "#progress": "Progress",
} as const;
export type PracticeHash = keyof typeof practiceModes;
export default function Practice({
  tab,
  onTab,
  ...props
}: PracticeProps & { tab: PracticeHash; onTab: (tab: PracticeHash) => void }) {
  const mode = practiceModes[tab];
  const [level, setLevel] = useState(0);
  const [tuneId, setTuneId] = useState<string | undefined>(undefined);
  return (
    <aside>
      <div className="practice-switch">
        {(Object.keys(practiceModes) as PracticeHash[]).map((n) => (
          <button key={n} aria-pressed={tab === n} onClick={() => onTab(n)}>
            {practiceModes[n]}
          </button>
        ))}
      </div>
      {mode === "Timing" ? (
        <Timing {...props} />
      ) : mode === "Learn tunes" ? (
        <TuneTutor {...props} tuneId={tuneId} setTuneId={setTuneId} />
      ) : mode === "Progress" ? (
        <Progress
          {...props}
          start={(n) => {
            setLevel(n);
            onTab("#guided");
          }}
          startTune={(id) => {
            setTuneId(id);
            onTab("#tunes");
          }}
        />
      ) : (
        <Guided {...props} level={level} setLevel={setLevel} />
      )}
    </aside>
  );
}
function readTiming() {
  const fallback = { cycle: 0, bpm: 90, tol: 120, intro: false };
  try {
    const v = JSON.parse(localStorage.getItem("surtaal-timing-v1") || "null");
    if (
      v &&
      Number.isInteger(v.cycle) &&
      cycles[v.cycle] &&
      Number.isInteger(v.bpm) &&
      v.bpm >= 40 &&
      v.bpm <= 200 &&
      [60, 120, 180].includes(v.tol) &&
      typeof v.intro === "boolean"
    )
      return {
        cycle: Number(v.cycle),
        bpm: Number(v.bpm),
        tol: Number(v.tol),
        intro: Boolean(v.intro),
      };
  } catch {}
  return fallback;
}
function Timing({ s, p, hint }: PracticeProps) {
  const [initial] = useState(readTiming);
  const taps = useRef<number[]>([]);
  const visual = p.visual;
  const [cycle, setCycle] = useState(initial.cycle),
    [bpm, setBpm] = useState(initial.bpm),
    [running, setRunning] = useState(false),
    [beat, setBeat] = useState(0),
    [target, setTarget] = useState(-1),
    [tol, setTol] = useState(initial.tol),
    [intro, setIntro] = useState(initial.intro),
    [result, setResult] = useState(""),
    [hits, setHits] = useState(0),
    [miss, setMiss] = useState(0);
  const [, size, group] = cycles[cycle],
    checked = useRef(-1),
    scored = useRef(-1),
    start = useRef(0);
  useEffect(() => {
    try {
      localStorage.setItem(
        "surtaal-timing-v1",
        JSON.stringify({ cycle, bpm, tol, intro }),
      );
    } catch {}
  }, [cycle, bpm, tol, intro]);
  function tapTempo() {
    const now = performance.now();
    const last = taps.current.at(-1);
    if (last === undefined || now - last > 1650) {
      taps.current = [now];
      setResult("Tap again to set tempo");
      return;
    }
    if (now - last < 180) return;
    const times = [...taps.current.slice(-4), now];
    taps.current = times;
    const pace = Math.max(
      40,
      Math.min(
        200,
        Math.round((60000 * (times.length - 1)) / (now - times[0])),
      ),
    );
    setBpm(pace);
    setResult("Tempo set · " + pace + " BPM");
  }
  function reset() {
    taps.current = [];
    setRunning(false);
    setBeat(0);
    setMiss(0);
    setHits(0);
    checked.current = -1;
    setResult("");
    start.current = 0;
    scored.current = -1;
  }
  useEffect(() => {
    hint(target < 0 ? undefined : target);
    return () => hint();
  }, [target, hint]);
  useEffect(() => {
    const period = 60 / bpm;
    const ctx = running ? audio.context() : null;
    const origin = (ctx?.currentTime ?? 0) - start.current * period;
    let next = Math.ceil(start.current);
    const sources = new Set<OscillatorNode>();
    function tick() {
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const pos = (now - origin) / period;
      start.current = pos;
      setBeat(Math.floor(pos + 1e-7));
      const due = Math.floor(pos - Math.min(0.5, tol / 1000 / period));
      if (due > checked.current) {
        const count =
          due -
          checked.current -
          Number(scored.current > checked.current && scored.current <= due);
        if (count) setMiss((v) => v + count);
        checked.current = due;
      }
      next = Math.max(next, Math.ceil(pos - 0.05 / period));
      while (origin + next * period <= now + 0.09) {
        const beat = next++;
        if (visual) continue;
        const t = Math.max(now, origin + beat * period);
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.frequency.value =
          beat % size === 0 ? 1320 : beat % group === 0 ? 990 : 720;
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        osc.connect(gain).connect(audio.output());
        sources.add(osc);
        osc.onended = () => sources.delete(osc);
        osc.start(t);
        osc.stop(t + 0.06);
      }
    }
    tick();
    const timer = ctx ? window.setInterval(tick, 16) : undefined;
    function strike(e: Event) {
      const { i, time, pitch, oct } = (e as CustomEvent).detail;
      const expected = (oct + 1) * 12 + target;
      if (
        target !== -1 &&
        (pitch === undefined ? target !== i : expected !== pitch)
      ) {
        setResult(
          s.id === "tabla" && (target === 2 || target === 3) && i === 0
            ? "Add " + s.zones[target + 4].name
            : "Try " +
                (pitch === undefined
                  ? s.zones[target].name
                  : noteName(expected)),
        );
        return;
      }
      if (!running) {
        setResult(
          "Correct · " +
            (pitch === undefined ? s.zones[i].name : noteName(pitch)),
        );
        return;
      }
      if (!ctx) return;
      tick();
      const elapsed =
        ctx.currentTime - origin - (performance.now() - time) / 1000;
      const n = Math.round(elapsed / period);
      if (n < 0) return;
      const d = Math.round((elapsed - n * period) * 1000);
      const ok = Math.abs(d) <= tol && n > checked.current;
      if (ok) {
        if (scored.current === n) return;
        scored.current = n;
        setHits((v) => v + 1);
      }
      setResult(
        (ok ? "✓ " : "") +
          (d === 0
            ? "On beat"
            : Math.abs(d) + " ms " + (d < 0 ? "early" : "late")),
      );
    }
    function pause() {
      setRunning(false);
    }
    window.addEventListener("stroke", strike);
    window.addEventListener("halt", pause);
    return () => {
      clearInterval(timer);
      for (const source of sources) source.stop();
      window.removeEventListener("stroke", strike);
      window.removeEventListener("halt", pause);
    };
  }, [running, bpm, s, target, tol, visual, size, group]);
  return (
    <>
      <div>
        <select
          aria-label="Taal"
          value={cycle}
          onChange={(e) => {
            reset();
            setCycle(+e.target.value);
          }}
        >
          {cycles.map(([n], i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <label>
          {bpm} BPM{" "}
          <input
            type="range"
            aria-label="Practice tempo"
            min="40"
            max="200"
            value={bpm}
            onChange={(e) => {
              taps.current = [];
              setResult("");
              setBpm(+e.target.value);
            }}
          />
        </label>
        <button type="button" onClick={tapTempo}>
          Tap tempo
        </button>
        <select
          aria-label="Practice stroke"
          value={target}
          onChange={(e) => {
            reset();
            setTarget(+e.target.value);
          }}
        >
          <option value="-1">
            {s.kind === "keys" ? "Any note" : "Any stroke"}
          </option>
          {s.zones.map((z, i) => (
            <option key={i} value={i}>
              Target ·{" "}
              {s.kind === "keys"
                ? i === 12
                  ? "Upper C"
                  : z.name.slice(0, -1)
                : z.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            if (!running) {
              void audio
                .context()
                .resume()
                .catch(() => {
                  setRunning(false);
                  setResult("Tap Start to enable audio");
                });
              if (!start.current) start.current = -(intro ? group : 0) - 0.1;
            }
            setRunning(!running);
          }}
        >
          {running ? "Pause" : "Start"}
        </button>
        <button onClick={reset}>Reset</button>
        <label>
          <input
            type="checkbox"
            disabled={running}
            checked={intro}
            onChange={() => {
              reset();
              setIntro(!intro);
            }}
          />{" "}
          Count-in
        </label>
        <select
          aria-label="Timing tolerance"
          value={tol}
          onChange={(e) => setTol(+e.target.value)}
        >
          {[60, 120, 180].map((n) => (
            <option key={n} value={n}>
              ±{n}
            </option>
          ))}
        </select>
        ms
      </div>
      <div>
        {Array.from({ length: size }, (_, i) => (
          <b
            key={i}
            style={{ marginLeft: i % group === 0 ? 7 : 0 }}
            data-on={running && beat >= 0 && beat % size === i}
          >
            {i + 1}
            {i === 0 ? " ×" : i === size / 2 ? " ○" : ""}
          </b>
        ))}
      </div>
      <small>
        × Sam · return　○ Khali · wave　
        {beat < 0 && intro
          ? "Count in " + Math.min(group, -beat)
          : result || "Play at your own pace or start counting"}
        　{hits} on beat · {miss} missed
      </small>
    </>
  );
}
