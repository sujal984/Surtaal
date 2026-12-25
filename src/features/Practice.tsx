import { useState, useEffect, useRef } from "react";
import type { Spec } from "../instruments/registry";
const cycles = [
  ["Dadra", 6, 3],
  ["Keharwa", 8, 4],
  ["Teentaal", 16, 4],
] as const;
export default function Practice({ s }: { s: Spec }) {
  const [cycle, setCycle] = useState(0),
    [bpm, setBpm] = useState(90),
    [running, setRunning] = useState(false),
    [beat, setBeat] = useState(0),
    [target, setTarget] = useState(-1),
    [tol, setTol] = useState(120),
    [intro, setIntro] = useState(false),
    [result, setResult] = useState(""),
    [miss, setMiss] = useState(0);
  const [, size, group] = cycles[cycle],
    clock = useRef(0),
    scored = useRef(-1),
    start = useRef(0);
  function reset() {
    setRunning(false);
    setBeat(0);
    setMiss(0);
    setResult("");
    start.current = 0;
    scored.current = -1;
  }
  useEffect(() => {
    const period = 60000 / bpm;
    if (running) clock.current = performance.now() - start.current * period;
    let checked = start.current - 1;
    const tick = setInterval(() => {
      if (!running) return;
      const time = performance.now() - clock.current;
      const n = Math.floor(time / period);
      start.current = n;
      setBeat(n);
      if (n >= 0 && time - n * period > tol && checked < n) {
        if (scored.current < n) setMiss((v) => v + 1);
        checked = n;
      }
    }, 20);
    function strike(e: Event) {
      const { i, time } = (e as CustomEvent).detail;
      if (target !== -1 && target !== i) {
        setResult(
          s.id === "tabla" && (target === 2 || target === 3) && i === 0
            ? "Add " + s.zones[target + 4].name
            : "Try " + s.zones[target].name,
        );
        return;
      }
      if (!running) {
        setResult("Correct · " + s.zones[i].name);
        return;
      }
      const n = Math.round((time - clock.current) / period);
      if (n < 0) return;
      const d = Math.round(time - clock.current - n * period);
      if (Math.abs(d) <= tol) scored.current = n;
      setResult(
        (Math.abs(d) <= tol ? "✓ " : "") +
          Math.abs(d) +
          " ms " +
          (d < 0 ? "early" : "late"),
      );
    }
    function pause() {
      setRunning(false);
    }
    window.addEventListener("stroke", strike);
    window.addEventListener("halt", pause);
    return () => {
      clearInterval(tick);
      window.removeEventListener("stroke", strike);
      window.removeEventListener("halt", pause);
    };
  }, [running, bpm, s, target, tol]);
  return (
    <aside>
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
            min="40"
            max="200"
            value={bpm}
            onChange={(e) => setBpm(+e.target.value)}
          />
        </label>
        <select
          aria-label="Practice stroke"
          value={target}
          onChange={(e) => {
            reset();
            setTarget(+e.target.value);
          }}
        >
          <option value="-1">Any stroke</option>
          {s.zones.map((z, i) => (
            <option key={i} value={i}>
              Target · {z.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            if (!running && intro && !start.current) start.current = -group;
            setRunning(!running);
          }}
        >
          {running ? "Pause" : "Start"}
        </button>
        <button onClick={reset}>Reset</button>
        <label>
          <input
            type="checkbox"
            checked={intro}
            onChange={() => setIntro(!intro)}
          />{" "}
          Count-in
        </label>
        <select
          aria-label="Timing tolerance"
          value={tol}
          onChange={(e) => setTol(+e.target.value)}
        >
          {[60, 120, 180].map((n) => (
            <option key={n}> {n}</option>
          ))}
        </select>
        ms
      </div>
      <div>
        {Array.from({ length: size }, (_, i) => (
          <b
            key={i}
            style={{ marginLeft: i % group === 0 ? 7 : 0 }}
            data-on={beat % size === i}
          >
            {i + 1}
            {i === 0 ? " ×" : i === size / 2 ? " ○" : ""}
          </b>
        ))}
      </div>
      <small>
        × Sam · return　○ Khali · wave　
        {beat < 0
          ? "Count in " + -beat
          : result || "Play at your own pace or start counting"}
        　{miss} missed
      </small>
    </aside>
  );
}
