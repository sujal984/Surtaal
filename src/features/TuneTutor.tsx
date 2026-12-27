import "./guided.scss";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Flame,
  Hand,
  Play,
  RotateCcw,
  Square,
  Star,
  ChevronRight,
} from "lucide-react";
import { components, notes } from "../instruments/registry";
import { values } from "../engine/parameters";
import * as audio from "../engine/audio";
import type { PracticeProps } from "./Guided";
import {
  fingerForKey,
  flattenTune,
  formatTuneNote,
  phraseStarts,
  readTuneScore,
  saveTuneScore,
  starsForAccuracy,
  tunesForInstrument,
  tuneScoreKey,
  type FingerId,
  type Tune,
  type TuneCategory,
} from "./tunes";

type Speed = "slow" | "normal" | "fast";
const SPEED_MULT: Record<Speed, number> = {
  slow: 1.4,
  normal: 1,
  fast: 0.72,
};

function FingerHand({
  side,
  active,
}: {
  side: "Left" | "Right";
  active: FingerId;
}) {
  const isLeft = side === "Left";
  // Order from left-to-right on screen
  const order: {
    id: FingerId;
    name: string;
    x: number;
    y: number;
    h: number;
    w: number;
    rot?: number;
  }[] = isLeft
    ? [
        { id: "LP", name: "P", x: 18, y: 36, w: 14, h: 42 },
        { id: "LR", name: "R", x: 35, y: 20, w: 15, h: 56 },
        { id: "LM", name: "M", x: 53, y: 12, w: 15, h: 64 },
        { id: "LI", name: "I", x: 71, y: 22, w: 15, h: 54 },
        { id: "LT", name: "T", x: 92, y: 54, w: 16, h: 36, rot: 30 },
      ]
    : [
        { id: "RT", name: "T", x: 12, y: 54, w: 16, h: 36, rot: -30 },
        { id: "RI", name: "I", x: 34, y: 22, w: 15, h: 54 },
        { id: "RM", name: "M", x: 52, y: 12, w: 15, h: 64 },
        { id: "RR", name: "R", x: 70, y: 20, w: 15, h: 56 },
        { id: "RP", name: "P", x: 88, y: 36, w: 14, h: 42 },
      ];

  const handActive = order.some((f) => f.id === active);
  return (
    <div className="tutor-hand" data-active={handActive} aria-hidden="true">
      <svg viewBox="0 0 120 112" width="110" height="96">
        {/* Palm */}
        <rect
          x={isLeft ? 18 : 34}
          y={66}
          width={68}
          height={38}
          rx={16}
          className="palm"
        />
        {order.map((f) => {
          const on = f.id === active;
          const cx = f.x + f.w / 2;
          const cy = f.y + f.h / 2;
          return (
            <g
              key={f.id}
              className="finger"
              data-on={on}
              transform={f.rot ? `rotate(${f.rot} ${cx} ${cy})` : undefined}
            >
              <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={f.w / 2} />
              {on && (
                <circle
                  cx={cx}
                  cy={f.y + f.w / 2 + 2}
                  r={f.w / 2 + 2.5}
                  className="tip-ring"
                />
              )}
              <text x={cx} y={f.y + f.h - 9} textAnchor="middle">
                {f.name}
              </text>
            </g>
          );
        })}
      </svg>
      <span className="hand-label">{side} hand</span>
    </div>
  );
}

export default function TuneTutor({
  s,
  p,
  hint,
  tuneId,
  setTuneId,
}: PracticeProps & {
  tuneId?: string;
  setTuneId: (id: string) => void;
}) {
  const allTunes = useMemo(() => tunesForInstrument(s), [s]);
  const categories = useMemo(() => {
    const unique = Array.from(new Set(allTunes.map((t) => t.category)));
    return ["All", ...unique] as ("All" | TuneCategory)[];
  }, [allTunes]);

  const [category, setCategory] = useState<"All" | TuneCategory>("All");
  const visibleTunes = useMemo(
    () =>
      category === "All"
        ? allTunes
        : allTunes.filter((t) => t.category === category),
    [allTunes, category],
  );

  const selected =
    allTunes.find((t) => t.id === tuneId) ?? visibleTunes[0] ?? allTunes[0];

  function goNext() {
    const list = visibleTunes.length ? visibleTunes : allTunes;
    const idx = list.findIndex((t) => t.id === selected.id);
    const next = list[(idx + 1) % list.length];
    setTuneId(next.id);
  }

  return (
    <TuneSession
      key={s.id + "-" + selected.id}
      s={s}
      p={p}
      hint={hint}
      tune={selected}
      categories={categories}
      category={category}
      onCategory={(next) => {
        setCategory(next);
        const list =
          next === "All"
            ? allTunes
            : allTunes.filter((t) => t.category === next);
        if (list.length && !list.some((t) => t.id === selected.id)) {
          setTuneId(list[0].id);
        }
      }}
      tunes={visibleTunes}
      onSelectTune={setTuneId}
      onNextTune={goNext}
    />
  );
}

function TuneSession({
  s,
  p,
  hint,
  tune,
  categories,
  category,
  onCategory,
  tunes,
  onSelectTune,
  onNextTune,
}: PracticeProps & {
  tune: Tune;
  categories: ("All" | TuneCategory)[];
  category: "All" | TuneCategory;
  onCategory: (c: "All" | TuneCategory) => void;
  tunes: Tune[];
  onSelectTune: (id: string) => void;
  onNextTune: () => void;
}) {
  const steps = useMemo(() => flattenTune(tune), [tune]);
  const phrases = useMemo(() => phraseStarts(tune), [tune]);
  const scoreId = tuneScoreKey(s.id, tune.id);

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missKey, setMissKey] = useState<string | null>(null);
  const [preview, setPreview] = useState(-1);
  const [speed, setSpeed] = useState<Speed>("normal");
  const [sargam, setSargam] = useState(false);
  const [stats, setStats] = useState(() => readTuneScore(scoreId));

  const cursorRef = useRef(0);
  const wrongRef = useRef(0);
  const streakRef = useRef(0);
  const missTimer = useRef<number | undefined>(undefined);

  const playing = preview >= 0;
  const activeIndex = playing ? preview : step;
  const done = !playing && step >= steps.length;
  const currentTarget = done ? undefined : steps[activeIndex];
  const isPitched = s.kind !== "drum" && s.kind !== "frets";

  const noteLabel = useMemo(
    () => (i: number) =>
      isPitched ? formatTuneNote(i, tune, sargam) : (s.zones[i]?.name ?? ""),
    [s, tune, sargam, isPitched],
  );

  // Auto-configure the piano / stage window to match the selected tune
  useEffect(() => {
    if (!isPitched) return;
    window.dispatchEvent(
      new CustomEvent("tune-config", {
        detail: {
          octave: tune.recommendedOctave ?? 4,
          span: tune.recommendedSpan ?? 2,
          tonic: tune.tonic ?? 0,
          scale: tune.scale ?? "Major",
          labels: sargam ? "Sargam" : "Western",
        },
      }),
    );
  }, [tune, isPitched, sargam]);

  const keyFor = useMemo(
    () => (i: number) => p.maps[s.id]?.[i] || s.zones[i]?.key || "",
    [p.maps, s],
  );

  // Determine the active musical phrase label
  const currentPhrase = useMemo(() => {
    let label = tune.phrases[0]?.label ?? tune.subtitle;
    for (const [start, text] of phrases.entries()) {
      if (activeIndex >= start) label = text;
    }
    return label;
  }, [phrases, activeIndex, tune]);

  function reset() {
    cursorRef.current = 0;
    wrongRef.current = 0;
    streakRef.current = 0;
    setStep(0);
    setErrors(0);
    setStreak(0);
    setBestStreak(0);
    setMissKey(null);
    setPreview(-1);
  }

  // Highlight target + next note on the actual instrument stage/keybed
  useEffect(() => {
    if (done) {
      hint(undefined, undefined);
      return;
    }
    hint(steps[activeIndex], steps[activeIndex + 1]);
    return () => hint();
  }, [hint, activeIndex, steps, done]);

  // Listen for user strokes (keyboard, click, or touch)
  useEffect(() => {
    if (playing || done) return;
    function strike(e: Event) {
      const { i, pitch, oct, repeat } = (e as CustomEvent).detail;
      const target = steps[cursorRef.current];
      if (target === undefined || repeat) return;
      const matches =
        pitch === undefined ? i === target : pitch === (oct + 1) * 12 + target;
      if (!matches) {
        wrongRef.current += 1;
        streakRef.current = 0;
        setErrors(wrongRef.current);
        setStreak(0);
        const pressedLabel =
          pitch === undefined ? s.zones[i]?.name ?? "key" : notes[pitch % 12];
        setMissKey(pressedLabel || "key");
        window.dispatchEvent(
          new CustomEvent("practice-feedback", {
            detail: { type: "wrong", i, pitch },
          }),
        );
        window.clearTimeout(missTimer.current);
        missTimer.current = window.setTimeout(() => setMissKey(null), 700);
        return;
      }
      setMissKey(null);
      window.dispatchEvent(
        new CustomEvent("practice-feedback", {
          detail: { type: "correct", i, pitch },
        }),
      );
      streakRef.current += 1;
      setStreak(streakRef.current);
      setBestStreak((prev) => Math.max(prev, streakRef.current));
      cursorRef.current += 1;
      setStep(cursorRef.current);
      if (cursorRef.current === steps.length) {
        const accuracy = Math.round(
          (100 * steps.length) / (steps.length + wrongRef.current),
        );
        setStats(saveTuneScore(scoreId, accuracy));
      }
    }
    window.addEventListener("stroke", strike);
    return () => {
      window.removeEventListener("stroke", strike);
      window.clearTimeout(missTimer.current);
    };
  }, [playing, done, steps, scoreId, s]);

  // Test play: plays the whole tune while highlighting keys, ribbon & finger guide
  useEffect(() => {
    if (!playing) return;
    const ctx = audio.context();
    const oct = Number(
      document.querySelector<HTMLElement>("section[data-focus=true]")?.dataset
        .oct ?? 4,
    );
    const voice = values(s.id, p.sounds[s.id]);
    const stepMs = Math.round((60000 / tune.bpm) * SPEED_MULT[speed]);
    const timers = steps.map((zoneIdx, n) =>
      window.setTimeout(() => {
        setPreview(n);
        window.dispatchEvent(
          new CustomEvent("practice-feedback", {
            detail: {
              type: "correct",
              i: zoneIdx,
              pitch: isPitched ? (oct + 1) * 12 + zoneIdx : undefined,
            },
          }),
        );
        if (p.visual) return;
        const owner = "layer-tune-" + n;
        for (const zone of components(s.id, zoneIdx)) {
          audio.play(
            s,
            zone,
            owner,
            ctx.currentTime,
            oct,
            0,
            0.85,
            false,
            1,
            voice,
          );
        }
        audio.releaseAt(owner, ctx.currentTime + (stepMs * 0.72) / 1000);
      }, n * stepMs),
    );
    function stop() {
      setPreview(-1);
    }
    timers.push(window.setTimeout(stop, steps.length * stepMs + 80));
    window.addEventListener("halt", stop);
    return () => {
      timers.forEach(clearTimeout);
      audio.stopLayers();
      window.removeEventListener("halt", stop);
    };
  }, [playing, s, steps, tune.bpm, speed, p.visual, p.sounds, isPitched]);

  const accuracy =
    step + errors === 0
      ? 100
      : Math.round((100 * step) / (step + errors));
  const finalAccuracy = Math.round(
    (100 * steps.length) / (steps.length + errors),
  );
  const stars = starsForAccuracy(finalAccuracy);
  const progressPct = Math.round((activeIndex / steps.length) * 100);

  const targetKey = currentTarget !== undefined ? keyFor(currentTarget) : "";
  const targetNote =
    currentTarget !== undefined ? noteLabel(currentTarget) : "";
  const finger = targetKey ? fingerForKey(targetKey) : fingerForKey("F");

  // Windowed ribbon: 2 completed notes on the left, current in center, 6 upcoming on the right
  const windowStart = Math.max(0, activeIndex - 2);
  const windowEnd = Math.min(steps.length, activeIndex + 7);
  const ribbon = steps.slice(windowStart, windowEnd);

  return (
    <div className="tune-tutor" data-wrong={Boolean(missKey)}>
      {/* Category & tune picker */}
      <div className="tutor-top">
        {categories.length > 2 && (
          <div className="tutor-cats" role="tablist" aria-label="Tune category">
            {categories.map((cat) => (
              <button
                key={cat}
                role="tab"
                aria-selected={category === cat}
                onClick={() => onCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
        <div className="tutor-controls">
          <select
            aria-label="Choose a tune"
            value={tune.id}
            onChange={(e) => onSelectTune(e.target.value)}
          >
            {tunes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.difficulty}
              </option>
            ))}
          </select>
          <select
            aria-label="Preview speed"
            value={speed}
            onChange={(e) => setSpeed(e.target.value as Speed)}
          >
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
          </select>
          {isPitched && (
            <button
              className="sargam-toggle"
              aria-pressed={sargam}
              onClick={() => setSargam((v) => !v)}
              title="Switch between Western notes and Indian Sargam"
            >
              {sargam ? "Sargam" : "Notes"}
            </button>
          )}
          <button
            className="test-play-btn"
            aria-pressed={playing}
            onClick={() => {
              if (playing) {
                setPreview(-1);
                return;
              }
              const ctx = audio.context();
              void ctx.resume().catch(() => {
                setPreview(-1);
              });
              audio.volume(p.mute ? 0 : p.volume / 100);
              setPreview(0);
            }}
          >
            {playing ? (
              <Square size={14} fill="currentColor" />
            ) : (
              <Play size={14} fill="currentColor" />
            )}
            {playing ? "Stop" : p.visual ? "Show me" : "Test play"}
          </button>
          <button onClick={reset}>
            <RotateCcw size={14} />
            {done ? "Again" : "Restart"}
          </button>
        </div>
      </div>

      {/* Progress & live stats bar */}
      <div className="tutor-meta">
        <div
          className="tutor-bar"
          role="progressbar"
          aria-valuenow={done ? 100 : progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tune progress"
        >
          <span style={{ width: (done ? 100 : progressPct) + "%" }} />
        </div>
        <div className="tutor-stats">
          <span>
            {done ? steps.length : activeIndex}/{steps.length}
          </span>
          <span>{done ? finalAccuracy : accuracy}% acc</span>
          <span className="streak" data-hot={streak >= 5}>
            <Flame size={13} />
            {streak}
          </span>
          {stats.stars > 0 && (
            <span className="best-stars" aria-label={`Best ${stats.stars} stars`}>
              {Array.from({ length: 3 }, (_, i) => (
                <Star
                  key={i}
                  size={12}
                  fill={i < stats.stars ? "currentColor" : "none"}
                />
              ))}
            </span>
          )}
        </div>
      </div>

      {done ? (
        <div className="tutor-complete" role="status">
          <div className="tutor-stars" aria-label={`${stars} out of 3 stars`}>
            {Array.from({ length: 3 }, (_, i) => (
              <Star
                key={i}
                size={26}
                data-on={i < stars}
                fill={i < stars ? "currentColor" : "none"}
              />
            ))}
          </div>
          <strong>{tune.name} complete!</strong>
          <span>
            {finalAccuracy}% accuracy · {errors}{" "}
            {errors === 1 ? "miss" : "misses"} · Best streak {bestStreak} · Best{" "}
            {stats.best}%
          </span>
          <div className="tutor-complete-actions">
            <button onClick={reset}>
              <RotateCcw size={14} />
              Play again
            </button>
            <button className="primary" onClick={onNextTune}>
              Next tune
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div className="tutor-stage">
          {/* Phrase label + TypingClub-style note ribbon */}
          <div className="tutor-ribbon-wrap">
            <div className="tutor-phrase">
              <span>{currentPhrase}</span>
              <span className="tutor-prompt" role="status">
                {playing
                  ? `Test play · ${activeIndex + 1}/${steps.length} · ${targetNote} (${targetKey})`
                  : missKey
                    ? `Try ${targetKey} (${targetNote}) with ${finger.label}`
                    : `Press ${targetKey} · ${targetNote}`}
              </span>
            </div>
            <ol className="tutor-ribbon" aria-label="Upcoming notes">
              {ribbon.map((zoneIdx, offset) => {
                const abs = windowStart + offset;
                const isDone = !playing && abs < step;
                const isCurrent = abs === activeIndex;
                const phraseBreak =
                  offset > 0 && phrases.has(abs);
                return (
                  <li
                    key={abs}
                    data-complete={isDone}
                    data-current={isCurrent}
                    data-wrong={isCurrent && Boolean(missKey)}
                    data-break={phraseBreak}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    <kbd>
                      {isDone ? <Check size={14} /> : keyFor(zoneIdx)}
                    </kbd>
                    <small>{noteLabel(zoneIdx)}</small>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* EdClub / TypingClub-style finger & hand guide */}
          <div className="tutor-hands-card" aria-label={`Use ${finger.label}`}>
            <div className="finger-badge">
              <Hand size={14} />
              <strong>{finger.label}</strong>
              <kbd>{targetKey}</kbd>
            </div>
            <div className="tutor-hands">
              <FingerHand side="Left" active={finger.id} />
              <FingerHand side="Right" active={finger.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
