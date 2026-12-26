import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowLeft, Pause, Play, Repeat, Square, Download } from "lucide-react";
import * as audio from "../../engine/audio";
import { pitchNames } from "../../engine/parameters";
import type { Spec } from "../../instruments/registry";
import type { Settings } from "../settings";
import { useDrone } from "../usePerformance";
import { startSession, type Section, type Session, type Mode } from "./session";
import "./along.scss";
import "./tandav.scss";

type Props = {
  root: number;
  tune: (n: number) => void;
  s: Spec;
  p: Settings;
  hint: (i?: number, next?: number, midi?: number) => void;
  exit: () => void;
  choose: () => void;
};
function clock(n: number) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}
function sectionAt(list: Section[], time: number) {
  return list.find((v) => v.end > time) ?? list[list.length - 1];
}
export default function Tandav({
  s,
  p,
  hint,
  exit,
  choose,
  root,
  tune,
}: Props) {
  const [sections, setSections] = useState<Section[]>([]),
    [error, fail] = useState(""),
    [time, seek] = useState(0);
  const [speed, rate] = useState(1),
    [loop, repeat] = useState(false),
    [drone, sustain] = useState(false),
    [mode, mix] = useState<Mode>("mix");
  const [cue, label] = useState(""),
    [start, run] = useState<{ at: number } | null>(null),
    [busy, loading] = useState(false);
  const session = useRef<Session | null>(null),
    recording = useRef<AudioBuffer | null>(null);
  const duration = sections.at(-1)?.end ?? 0;
  const v = sectionAt(sections, time);
  const current = useEffectEvent(() => ({ s, sound: p.sounds[s.id] }));
  const clearCue = useRef<number | undefined>(undefined);
  const highlight = useEffectEvent((i: number, text: string, midi?: number) => {
    clearTimeout(clearCue.current);
    hint(i, undefined, midi);
    label(text);
    clearCue.current = window.setTimeout(
      () => {
        hint();
        label("");
      },
      Math.min(650, 340 / speed),
    );
  });
  useDrone(
    !!start && !busy && drone && !p.visual,
    root,
    false,
    p.sounds.tanpura,
  );
  useEffect(() => {
    const cancel = new AbortController();
    fetch("/tandav.json", { signal: cancel.signal })
      .then((r) => r.json())
      .then((sheet) => setSections(sheet.sections))
      .catch(() => {
        if (!cancel.signal.aborted) fail("Could not load the verse guide.");
      });
    function halt() {
      const now = session.current?.position();
      if (now !== undefined) seek(now);
      session.current?.stop();
      run(null);
      hint();
      label("");
      loading(false);
    }
    window.addEventListener("halt", halt);
    return () => {
      window.removeEventListener("halt", halt);
      cancel.abort();
      hint();
    };
  }, [hint]);
  useEffect(() => {
    if (!start) return;
    let active = true,
      frame = 0;
    const controller = new AbortController();
    const verse = sectionAt(sections, start.at),
      end = loop ? verse.end : duration;
    async function prepare() {
      const ctx = audio.context();
      if (!p.visual && mode !== "solo" && !recording.current) {
        const response = await fetch("/tandav.mp3", {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (!active) return;
        recording.current = buffer;
      }
      if (!active || !start) return;
      const play = startSession({
        sections,
        speed,
        offset: start.at,
        end,
        root,
        mode,
        visual: p.visual,
        track: recording.current ?? undefined,
        current: () => current(),
        highlight: (i, l, midi) => highlight(i, l, midi),
      });
      session.current = play;
      loading(false);
      let last = 0;
      function animate(t: number) {
        if (!active) return;
        const now = play.position();
        if (now >= end) {
          play.stop();
          session.current = null;
          seek(loop ? verse.start : 0);
          label("");
          hint();
          run(loop ? { at: verse.start } : null);
          return;
        }
        if (t - last > 45) {
          seek(now);
          last = t;
        }
        frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }
    void Promise.resolve()
      .then(prepare)
      .catch(() => {
        if (active) {
          session.current?.stop();
          loading(false);
          run(null);
          fail("Playback failed. Retry or select Instrument only.");
        }
      });
    return () => {
      active = false;
      clearTimeout(clearCue.current);
      controller.abort();
      cancelAnimationFrame(frame);
      session.current?.stop();
      session.current = null;
    };
  }, [start, sections, mode, root, speed, loop, duration, p.visual, hint]);
  function reposition(at: number, play = !!start) {
    const point = at >= duration ? 0 : at;
    seek(point);
    hint();
    label("");
    fail("");
    loading(play && mode !== "solo" && !recording.current && !p.visual);
    if (play) {
      const ctx = audio.context();
      void ctx.resume().catch(() => {
        fail("Tap play to enable sound.");
        run(null);
      });
      audio.volume(p.mute ? 0 : p.volume / 100);
    }
    run(play ? { at: point } : null);
  }
  if (!v)
    return (
      <div className="along">
        <button onClick={exit}>Library</button>{" "}
        {error || "Opening verse guide…"}
      </div>
    );
  const index = Math.min(
    v.lines.length - 1,
    Math.floor(((time - v.start) / (v.end - v.start)) * v.lines.length),
  );
  const line = v.lines[index];
  return (
    <div className="along tandav">
      <div className="tandav-head">
        <button onClick={exit}>
          <ArrowLeft size={15} /> Library
        </button>
        <h2>Shiv Tandav Stotram</h2>
        <a href="/tandav.json" download>
          <Download size={15} /> Verse JSON
        </a>
      </div>
      <div className="reading">
        <span lang="sa">{line?.text ?? "शिवताण्डवस्तोत्रम्"}</span>
        <em>{line?.latin ?? "Invocation"}</em>
      </div>
      <div className="row">
        <button
          className="primary"
          aria-label={start ? "Pause Tandav" : "Play Tandav"}
          onClick={() =>
            reposition(session.current?.position() ?? time, !start)
          }
        >
          {start ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
          {start ? (busy ? "Loading…" : "Pause") : "Play"}
        </button>
        <button aria-label="Stop Tandav" onClick={() => reposition(0, false)}>
          <Square size={13} fill="currentColor" />
        </button>
        <select
          aria-label="Verse"
          value={v.verseNumber}
          onChange={(e) =>
            reposition(
              sections.find((x) => x.verseNumber === +e.target.value)!.start,
            )
          }
        >
          {sections.map((x) => (
            <option value={x.verseNumber} key={x.verseNumber}>
              {x.title}
            </option>
          ))}
        </select>
        <button
          data-on={loop}
          aria-pressed={loop}
          aria-label="Loop verse"
          onClick={() => {
            repeat(!loop);
            reposition(time);
          }}
        >
          <Repeat size={16} />
          Loop
        </button>
        <span>{clock(time)}</span>
        <input
          aria-label="Tandav timeline"
          type="range"
          value={time}
          max={duration}
          step=".05"
          onChange={(e) => reposition(+e.target.value)}
        />
        <span>{clock(duration)}</span>
        <b>{cue || "—"}</b>
      </div>
      <div className="row">
        <select
          aria-label="Tandav audio"
          value={mode}
          onChange={(e) => {
            mix(e.target.value as Mode);
            reposition(time);
          }}
        >
          <option value="mix">Backing track</option>
          <option value="solo">Instrument only</option>
          <option value="both">Recording + instrument</option>
        </select>
        <button onClick={choose}>{s.name} ▾</button>
        <select
          aria-label="Speed"
          value={speed}
          onChange={(e) => {
            rate(+e.target.value);
            reposition(time);
          }}
        >
          {[0.5, 0.75, 1, 1.25, 1.5].map((x) => (
            <option value={x} key={x}>
              {x}×
            </option>
          ))}
        </select>
        <label>
          Sa{" "}
          <select
            aria-label="Tandav tonic"
            value={root}
            onChange={(e) => {
              tune(+e.target.value);
              reposition(time);
            }}
          >
            {pitchNames.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          data-on={drone}
          aria-pressed={drone}
          onClick={() => sustain(!drone)}
        >
          Tanpura
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <small>
        Instrumental · Approximate reading cues and note estimates ·{" "}
        <a
          href="https://sa.wikisource.org/w/index.php?oldid=418608"
          target="_blank"
          rel="noreferrer"
        >
          Sanskrit text
        </a>
      </small>
    </div>
  );
}
